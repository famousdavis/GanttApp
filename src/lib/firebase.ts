// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Firebase initialization — conditional on environment variables
// When env vars are missing, exports null values and the app operates in local-only mode.

import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { initializeFirestore, getFirestore, memoryLocalCache, terminate, type Firestore } from 'firebase/firestore';
import { getAuth, type Auth } from 'firebase/auth';
import { getFunctions, httpsCallable, type Functions } from 'firebase/functions';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

/** True when all required Firebase env vars are present. */
const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

const app: FirebaseApp | null = isFirebaseConfigured
  ? (getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0])
  : null;

// Use initializeFirestore (not getFirestore) for cache config.
// memoryLocalCache avoids IndexedDB persistence issues (stale security rule
// decisions cached across rule deployments). Offline support is not needed —
// GanttApp's local mode handles offline use cases.
// On HMR re-evaluation, initializeFirestore throws if already called — fall back to getFirestore.
function getOrInitFirestore(firebaseApp: FirebaseApp): Firestore {
  try {
    return initializeFirestore(firebaseApp, { localCache: memoryLocalCache() });
  } catch {
    return getFirestore(firebaseApp);
  }
}

/**
 * The current Firestore instance (v0.40.0). A live binding: every importer reads the instance in use when it reads
 * `db`, and `replaceFirestore` swaps it at the end of each account session. Never keep a copy across a session's end:
 * an ended instance refuses every call, and its writes never settle.
 */
export let db: Firestore | null = app ? getOrInitFirestore(app) : null;

/**
 * End the current Firestore instance and install a fresh one (ACCOUNT-CONTRACT §8 step 2). The SDK keeps a signed-out
 * person's unsent writes in the instance and would send them if that person signed in again in this page; an ended
 * instance never does. The swap is synchronous: `terminate()` unregisters the old instance before its first await, so
 * the `initializeFirestore` after it builds a new one. Nothing may await a write of the ended instance.
 */
export async function replaceFirestore(): Promise<void> {
  const old = db;
  if (!app || !old) return;
  const ending = terminate(old);
  db = getOrInitFirestore(app);
  try {
    await ending;
  } catch (e) {
    console.error('[account] ending the Firestore instance failed:', e instanceof Error ? e.message : 'unknown');
  }
}

export const auth: Auth | null = app ? getAuth(app) : null;

/** True when Firebase SDK is initialized and available. */
export const isFirebaseAvailable: boolean = isFirebaseConfigured && app !== null;

// Cloud Functions instance for invitation callables. Module-scoped so it
// shares lifetime with `app` and `db`. Region matches the deployment in
// spert-landing-page (us-central1). When isFirebaseAvailable is false,
// stays null and the getXxx() helpers below return null.
const functionsInstance: Functions | null = isFirebaseAvailable && app
  ? getFunctions(app, 'us-central1')
  : null;

export interface SendInvitationEmailInput {
  /** Hardcoded string literal per LESSONS-LEARNED §15 — do NOT reference APP_ID. */
  appId: 'ganttapp';
  modelId: string;
  emails: string[];
  role: 'editor' | 'viewer';
  /** GanttApp has no voting model — always false. */
  isVoting: false;
}

export interface SendInvitationEmailOutput {
  /** Emails of existing suite members who were auto-added immediately. */
  added: string[];
  /** Emails of new users who received an invitation email. */
  invited: string[];
  failed: { email: string; reason: string }[];
}

export interface ClaimPendingInvitationsOutput {
  claimed: { appId: string; modelId: string; modelName: string }[];
}

/** One claimed row: every SPERT app's rows come back, so `appId` says whose it is. */
export type ClaimedInvitation = ClaimPendingInvitationsOutput['claimed'][number];

/**
 * The detail of `spert:invite-claim-settled` (v0.36.2, WI-3): the claim answered with no rows, or was refused. The
 * event's NAME is in src/lib/invite-claim-event.ts, never here: this module is mocked by 46 test suites, and a type is
 * erased at runtime while a constant is not.
 */
export type InviteClaimSettledDetail =
  | { outcome: 'none'; email: string | null }
  | { outcome: 'error'; code: string };

export function getSendInvitationEmail() {
  if (!functionsInstance) return null;
  return httpsCallable<SendInvitationEmailInput, SendInvitationEmailOutput>(
    functionsInstance,
    'sendInvitationEmail',
  );
}

export function getClaimPendingInvitations() {
  if (!functionsInstance) return null;
  return httpsCallable<Record<string, never>, ClaimPendingInvitationsOutput>(
    functionsInstance,
    'claimPendingInvitations',
  );
}

export function getRevokeInvite() {
  if (!functionsInstance) return null;
  return httpsCallable<{ tokenId: string }, { revoked: true }>(
    functionsInstance,
    'revokeInvite',
  );
}

export function getResendInvite() {
  if (!functionsInstance) return null;
  return httpsCallable<{ tokenId: string }, { resent: true; emailSendCount: number }>(
    functionsInstance,
    'resendInvite',
  );
}
// No getUpdateInvite — AHP-specific, not applicable to GanttApp.
