// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Signing in and out (v0.40.0; ACCOUNT-CONTRACT §6, §8, §9): the one owner of the account session. AuthProvider feeds it
// every auth report; the dialogs call its actions. It runs outside React so that each step's order is the code's order.
//
// What no step does: change or remove this browser's projects, snapshots or settings. A sign-in or a sign-out only
// chooses which place the page shows. Until v0.39.2 a sign-out could delete them.
//
// ⚠️ Firebase calls the auth listener with `null` BEFORE `signOut` resolves, so `signOut` is the last step of each
// sign-out, after memory has been reset and the storage swapped.

import { GoogleAuthProvider, OAuthProvider, signInWithPopup, signOut as firebaseSignOut, type User } from 'firebase/auth';
import { auth, db, replaceFirestore } from '../../../lib/firebase';
import { claimPendingInvitationsAndNotify } from '../../../lib/claimPendingInvitations';
import { signedOutAnnouncement, type Provider } from '../../../lib/spert-account';
import {
  FirestoreGanttStorageServiceImpl, type CloudGanttStorageService,
} from '../../../shared/storage/firestore-gantt-storage-service';
import { LocalGanttStorageService } from '../../../shared/storage/local-gantt-storage-service';
import { reportSave } from '../../../shared/storage/save-notice';
import { INVITE_TOKEN_KEY, KEYS, inviteWaiting, removeKey, writeKey } from './keys';
import { hold } from './holds';
import { goToProjects, pageData } from './pageBridge';
import { currentSessionEnd, endSession, sessionGeneration } from './sessionEnd';
import { getSession, patchSession, type SessionUser } from './sessionStore';
import { accountService, setStorage, WaitingStorageService } from './storageHolder';
import {
  acceptanceCurrent, noteOwedRecord, removeAcceptance, removeOwedRecord, storeAcceptance, termsCheck, writeOwedRecord,
  writeProfiles,
} from './terms';
import { forgetTouched, takeTouched } from './touched';
import { GA_WORDS } from './words';

/** §8.1: how long a sign-out by choice waits for unsaved changes to reach the account before it asks. */
const FLUSH_BOUND_MS = 5_000;

export type UnsentChoice = 'stay' | 'keep' | 'anyway';

export interface SignInFailure {
  code: string;
  provider: Provider;
}

/** How the person now signed in got here: what decides whether the move offer opens by itself (phase.ts). */
export interface Settle {
  uid: string;
  /** A sign-in window in this page, not a session restored. */
  interactive: boolean;
  /** Restored, with the hint: the only kind the first visit after the release may be. */
  restored: boolean;
  /** With an invitation waiting. Its answer can come before the account's list does, so it is noted here. */
  invited: boolean;
  touched: Set<string>;
}

/** An unfinished "Keep them in this browser", waiting on the question. */
interface Asking {
  uid: string;
  service: CloudGanttStorageService;
  holds: { key: string; sourceId: string }[];
  stopWatching: () => void;
}

let settled: User | null = null;
let settle: Settle | null = null;
let endingByUs = false;
let continuedSignedOut = false;
let popupOpen = false;
let interactiveUid: string | null = null;
/** The person who opened the sign-in window had agreed to the current Terms. Another tab can remove the stored record. */
let agreedForWindow = false;
let asking: Asking | null = null;
let chain: Promise<void> = Promise.resolve();

const codeOf = (e: unknown): string => {
  const code = (e as { code?: unknown } | null)?.code;
  return typeof code === 'string' ? code : 'unknown';
};

const userOf = (u: User): SessionUser => ({ uid: u.uid, email: u.email, displayName: u.displayName });

const nextTask = (): Promise<void> => new Promise((resolve) => { setTimeout(resolve, 0); });

/** Read once, by the account phase. */
export function takeSettle(uid: string): Settle | null {
  const s = settle?.uid === uid ? settle : null;
  settle = null;
  return s;
}

function clearInviteToken(): void {
  try {
    sessionStorage.removeItem(INVITE_TOKEN_KEY);
  } catch {
    // no storage: no token
  }
}

// ── Settling ───────────────────────────────────────────────────────────────

/** The page shows this browser's projects. Nothing is read again when it already does. */
function showBrowser(): void {
  settled = null;
  if (getSession().status !== 'signedOut') setStorage(new LocalGanttStorageService());
  patchSession({ status: 'signedOut', user: null, restoreTimedOut: false, signingOut: false, unsent: null });
}

async function settleSignedIn(u: User, interactive: boolean, generation: number): Promise<void> {
  const from = getSession().status;
  if (from === 'signedOut') {
    // This browser's projects are on screen. A focused field's draft goes to them first, while they are still where
    // the page saves; then nothing is saved anywhere until the account's load is applied.
    pageData()?.commitFocusedField();
    await nextTask();
    if (sessionGeneration() !== generation) return;
    pageData()?.reset();
    goToProjects();
  }
  writeKey(KEYS.hint, '1');
  settled = u;
  settle = { uid: u.uid, interactive, restored: from === 'restoring' && !interactive, invited: inviteWaiting(), touched: takeTouched() };
  if (interactive) noteOwedRecord(u.uid);
  if (db) setStorage(new FirestoreGanttStorageServiceImpl(db, u.uid, (message) => reportSave('cloud', message)));
  patchSession({
    status: 'signedIn', user: userOf(u), restoreTimedOut: false, notice: null, setupFailed: false, announcement: '',
  });
  claimPendingInvitationsAndNotify(u);
  writeOwedRecord(u, () => patchSession({ setupFailed: interactive }));
  writeProfiles(u);
}

// ── Ending a session ───────────────────────────────────────────────────────

/**
 * Everything the kinds of ending share, with no await before memory is empty. Holds are already written: they come from
 * the page's memory, and the SDK drops a person's unsent writes as soon as they are not its current user.
 */
async function endAccountSession(next: 'browser' | 'nextPerson', uid: string): Promise<void> {
  endSession();
  forgetTouched();
  settle = null;
  asking?.stopWatching();
  asking = null;
  const service = accountService();
  service?.cancelPendingSaves();
  service?.dispose();
  const ended = replaceFirestore();
  reportSave('cloud', null);
  // A session that ends before it was shown (a late Terms sign-out) ends over this browser's projects: they stay.
  const showingBrowser = getSession().status === 'signedOut';
  if (!showingBrowser) pageData()?.reset();
  goToProjects(); // before the other list shows
  if (next === 'browser') {
    removeKey(KEYS.hint);
    removeAcceptance();
    removeOwedRecord();
    showBrowser();
  } else {
    // The hint and the acceptance are the second person's now.
    removeOwedRecord(uid);
    settled = null;
    setStorage(new WaitingStorageService());
    patchSession({ status: 'restoring', user: null, unsent: null, signingOut: false, restoreTimedOut: false });
  }
  // Never awaited (L-1): a commit of the ended instance that gets no answer keeps its end from settling, and every
  // ending's last step (the Firebase sign-out, the notice, the next person) must not wait on it. The new instance is
  // already in place, and `replaceFirestore` reports its own failure.
  void ended;
}

/**
 * Holds every project with an unsent change. `lost`: something could not be held. The holds of a question still open
 * are replaced, not added to: the same change would be offered twice.
 */
function holdUnsent(uid: string): { held: number; lost: boolean } {
  pageData()?.commitFocusedField();
  const unsent = accountService()?.unsentChanges() ?? { projects: [], other: false };
  const earlier = new Map((asking?.holds ?? []).map((h) => [h.sourceId, h.key] as [string, string]));
  const held = unsent.projects.filter((p) => hold(uid, p, earlier.get(p.project.id)) !== null).length;
  unsent.projects.forEach((p) => earlier.delete(p.project.id));
  earlier.forEach((key) => removeKey(key)); // landed since
  return { held, lost: unsent.other || held < unsent.projects.length };
}

/** §8.3: another tab signed out, or the session was revoked. */
async function signedOutElsewhere(uid: string): Promise<void> {
  const { held, lost } = holdUnsent(uid);
  await endAccountSession('browser', uid);
  patchSession({ notice: { kind: 'elsewhere', held: held > 0, lost } });
}

/** §8.2: the Terms changed since this person agreed. */
async function signOutForTerms(u: User): Promise<void> {
  const { held, lost } = holdUnsent(u.uid);
  await endAccountSession('browser', u.uid);
  patchSession({ notice: { kind: 'terms', held: held > 0, lost } });
  await signOutOfFirebase();
}

async function signOutOfFirebase(): Promise<void> {
  if (!auth) return;
  endingByUs = true;
  try {
    await firebaseSignOut(auth);
  } catch (e) {
    console.error('[account] sign-out failed:', codeOf(e));
  } finally {
    endingByUs = false;
  }
}

// ── Auth reports ───────────────────────────────────────────────────────────

async function onNobody(ours: boolean): Promise<void> {
  if (ours) return;
  if (settled) return signedOutElsewhere(settled.uid);
  // Nobody had settled in this page: clear what a session that ended while it was closed left behind, and nothing else.
  removeKey(KEYS.hint);
  if (!popupOpen) removeAcceptance();
  removeOwedRecord();
  showBrowser();
}

async function onPerson(u: User, interactive: boolean, agreed: boolean): Promise<void> {
  if (continuedSignedOut && !interactive) return signOutOfFirebase();
  continuedSignedOut = false;
  if (settled?.uid === u.uid) return;
  if (settled) {
    const before = settled.uid;
    holdUnsent(before);
    clearInviteToken();
    await endAccountSession('nextPerson', before);
  }
  if (agreed && !acceptanceCurrent()) storeAcceptance();
  const generation = sessionGeneration(); // after the change of person, which raised it
  const passed = await termsCheck(u, generation);
  if (sessionGeneration() !== generation) return;
  if (!passed) return signOutForTerms(u);
  await settleSignedIn(u, interactive, generation);
}

/** The auth listener's callback. Reports are handled one at a time, in order. */
export function onAuthReport(u: User | null): Promise<void> {
  const ours = endingByUs;
  const interactive = u !== null && (popupOpen || interactiveUid === u.uid);
  const agreed = interactive && agreedForWindow;
  interactiveUid = null;
  chain = chain
    .then(() => (u ? onPerson(u, interactive, agreed) : onNobody(ours)))
    .catch((e) => console.error('[account] handling a sign-in or sign-out failed:', codeOf(e)));
  return chain;
}

// ── Actions ────────────────────────────────────────────────────────────────

/** Opens the provider's window. Both providers always ask which account. Returns the failure, or null. */
export async function signInWith(provider: Provider): Promise<SignInFailure | null> {
  if (!auth) return null;
  const p = provider === 'google' ? new GoogleAuthProvider() : new OAuthProvider('microsoft.com');
  ['openid', 'profile', 'email'].forEach((scope) => p.addScope(scope));
  p.setCustomParameters({ prompt: 'select_account' });
  patchSession({ signingIn: provider, setupFailed: false });
  popupOpen = true;
  agreedForWindow = acceptanceCurrent();
  try {
    const { user } = await signInWithPopup(auth, p);
    if (settled?.uid !== user.uid) interactiveUid = user.uid;
    return null;
  } catch (e) {
    removeAcceptance(); // the next person to sign in here is asked for the Terms
    return { code: codeOf(e), provider };
  } finally {
    popupOpen = false;
    patchSession({ signingIn: null });
  }
}

async function completeSignOut(uid: string, opts: { keepInvite: boolean; lost: boolean }): Promise<void> {
  patchSession({ signingOut: true, unsent: null });
  if (!opts.keepInvite) clearInviteToken();
  await endAccountSession('browser', uid);
  patchSession({
    dialogOpen: false, // which gives the chip the focus
    announcement: signedOutAnnouncement(GA_WORDS),
    notice: opts.lost ? { kind: 'choice', held: false, lost: true } : null,
  });
  await signOutOfFirebase();
}

/** The Account dialog's "Sign out": sends what is unsaved, and asks when something does not get there in time. */
export async function signOutByChoice(): Promise<void> {
  const { status, user, signingOut, unsent } = getSession();
  const service = accountService();
  if (status !== 'signedIn' || !user || signingOut || unsent) return;
  const generation = sessionGeneration();
  patchSession({ signingOut: true });
  pageData()?.commitFocusedField();
  await nextTask();
  await Promise.race([service?.flush(FLUSH_BOUND_MS), currentSessionEnd()]);
  if (sessionGeneration() !== generation) return;
  const left = service?.unsentChanges();
  if (!service || !left || (left.projects.length === 0 && !left.other)) {
    return completeSignOut(user.uid, { keepInvite: false, lost: false });
  }
  asking = { uid: user.uid, service, holds: [], stopWatching: () => {} };
  patchSession({ signingOut: false, unsent: { canKeep: left.projects.length > 0, room: null } });
}

/** The holds of this attempt whose project has still not reached the account. */
function stillUnsent(a: Asking): Asking['holds'] {
  const ids = new Set(a.service.unsentChanges().projects.map((p) => p.project.id));
  return a.holds.filter((h) => ids.has(h.sourceId));
}

/** §8.1's answer. The question stays until it is given, even when the saves land meanwhile. */
export async function answerUnsent(choice: UnsentChoice): Promise<void> {
  const a = asking;
  if (!a) return;
  if (choice === 'stay') {
    a.stopWatching();
    a.holds.forEach((h) => removeKey(h.key));
    asking = null;
    patchSession({ unsent: null });
    return;
  }
  if (choice === 'keep') {
    const left = a.service.unsentChanges();
    left.projects.forEach((p) => {
      const key = hold(a.uid, p);
      if (key) a.holds.push({ key, sourceId: p.project.id });
    });
    if (a.holds.length === left.projects.length) return completeSignOut(a.uid, { keepInvite: false, lost: left.other });
    const ask = () => patchSession({ unsent: { canKeep: false, room: stillUnsent(a).length } });
    a.stopWatching = a.service.onSaveLanded(() => { void Promise.resolve().then(ask); });
    ask();
    return;
  }
  // Judged again now: a change that has landed since must not come back as "Unsent changes".
  const kept = stillUnsent(a);
  a.holds.filter((h) => kept.indexOf(h) < 0).forEach((h) => removeKey(h.key));
  const left = a.service.unsentChanges();
  const refused = getSession().unsent?.room !== null;
  return completeSignOut(a.uid, { keepInvite: false, lost: refused && (left.other || kept.length < left.projects.length) });
}

/** §9.1: past 8 s of checking. Auth's own answer decides, not the click; the invitation is kept. */
export async function continueWithoutSigningIn(): Promise<void> {
  continuedSignedOut = true;
  // "Loading..." until auth has answered: a stored session can take it 30 s.
  patchSession({ signingOut: true, restoreTimedOut: false });
  let uid: string | null = null;
  let answered = false;
  try {
    await auth?.authStateReady();
    answered = true;
    uid = auth?.currentUser?.uid ?? null;
  } catch (e) {
    console.error('[account] auth could not answer:', codeOf(e));
  }
  await endAccountSession('browser', uid ?? '');
  patchSession({ announcement: signedOutAnnouncement(GA_WORDS) });
  if (uid) await signOutOfFirebase();
  // Auth has answered, and the restore's own reports are handled: a later report is a sign-in made since, here or in
  // another tab, which this page follows (L-2). When auth could not answer, its restore can still come: it stays out.
  if (!answered) return;
  await chain;
  continuedSignedOut = false;
}

export function retryRestore(): void {
  patchSession({ restoreTimedOut: false, restoreAttempt: getSession().restoreAttempt + 1 });
}

/** A build with no Firebase: signed out at once. */
export function settleWithoutFirebase(): void {
  if (getSession().status !== 'signedOut') showBrowser();
}

/** Tests only: a new page's controller. */
export function resetControllerForTests(): void {
  settled = null;
  settle = null;
  endingByUs = false;
  continuedSignedOut = false;
  popupOpen = false;
  interactiveUid = null;
  agreedForWindow = false;
  asking = null;
  chain = Promise.resolve();
}
