// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The Terms check, the acceptance record and the profile writes (v0.40.0; ACCOUNT-CONTRACT §6.1, §6.3, §9.1). The stored
// acceptance is the browser's; the pending one, `{uid, version}`, is the record this browser still owes `users/{uid}`.

import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from '../../../lib/firebase';
import { APP_ID, TOS_VERSION } from '../../../lib/version';
import { denormalizeLastFirst } from '../../../lib/auth-name';
import { sanitizeString } from '../../../shared/utils/validation';
import { KEYS, TOS_ACCEPTED_KEY, readJson, readKey, removeKey, writeKey } from './keys';
import { sessionGeneration } from './sessionEnd';

type Pending = '*' | { uid: string; version: string };

export const acceptanceCurrent = (): boolean => readKey(TOS_ACCEPTED_KEY) === TOS_VERSION;
export const storeAcceptance = (): void => { writeKey(TOS_ACCEPTED_KEY, TOS_VERSION); };
export const removeAcceptance = (): void => removeKey(TOS_ACCEPTED_KEY);

const pending = (): Pending | null => readJson<Pending>(KEYS.tosPending);
const pendingUid = (): string | null => {
  const p = pending();
  return p !== null && p !== '*' ? p.uid : null;
};

export function owesRecord(uid: string): boolean {
  const p = pending();
  return p !== null && p !== '*' && p.uid === uid && p.version === TOS_VERSION;
}

export function noteOwedRecord(uid: string): void {
  writeKey(KEYS.tosPending, JSON.stringify({ uid, version: TOS_VERSION }));
}

/** `uid`: only that person's. Without it, whoever's. */
export function removeOwedRecord(uid?: string): void {
  if (uid === undefined || pendingUid() === uid) removeKey(KEYS.tosPending);
}

/** Read before it is written: the first acceptance of any SPERT app writes `appId`; a later one never changes it. */
async function writeRecord(u: User): Promise<void> {
  if (!db) return;
  const ref = doc(db, `users/${u.uid}`);
  const snap = await getDoc(ref);
  const record = {
    acceptedAt: serverTimestamp(),
    tosVersion: TOS_VERSION,
    privacyPolicyVersion: TOS_VERSION,
    authProvider: u.providerData[0]?.providerId ?? 'unknown',
  };
  if (!snap.exists()) await setDoc(ref, { ...record, appId: APP_ID });
  else if (snap.data().tosVersion !== TOS_VERSION) await setDoc(ref, record, { merge: true });
}

const codeOf = (e: unknown): string => {
  const code = (e as { code?: unknown } | null)?.code;
  return typeof code === 'string' ? code : 'unknown';
};

/** After a settle, unawaited. A failure keeps the record owed, to be tried after the next settle; nobody is signed out. */
export function writeOwedRecord(u: User, onFailed: () => void): void {
  if (!owesRecord(u.uid)) return;
  writeRecord(u).then(
    () => removeOwedRecord(u.uid),
    (e) => {
      console.error('[account] the Terms acceptance record was not written:', codeOf(e));
      onFailed();
    },
  );
}

/** The boot's `'*'`: an older release's flag names nobody, so it is checked once and never counts as a pass. */
function verifyUnnamedRecord(u: User): void {
  if (pending() !== '*') return;
  removeKey(KEYS.tosPending);
  if (!acceptanceCurrent()) return;
  writeRecord(u).catch((e) => console.error('[account] the Terms acceptance record was not verified:', codeOf(e)));
}

/** True: the person may go on. Reads `users/{uid}` only when this browser holds no current acceptance; awaits no write. */
export async function termsCheck(u: User, generation: number): Promise<boolean> {
  verifyUnnamedRecord(u);
  if (acceptanceCurrent() || owesRecord(u.uid) || !db) return true;
  try {
    const snap = await getDoc(doc(db, `users/${u.uid}`));
    if (!snap.exists() || snap.data().tosVersion !== TOS_VERSION) return false;
    if (sessionGeneration() === generation) storeAcceptance();
  } catch (e) {
    // Unreachable: let through, and checked again at the next load (O8).
    console.error('[account] the Terms check could not read the record:', codeOf(e));
  }
  return true;
}

/** Both profile documents, after a settle and never awaited. The suite-wide one lets an invitation find the person. */
export function writeProfiles(u: User): void {
  if (!db) return;
  const profile = {
    displayName: sanitizeString(denormalizeLastFirst(u.displayName ?? '')),
    email: sanitizeString((u.email ?? '').toLowerCase()),
    photoURL: u.photoURL ?? null,
    updatedAt: serverTimestamp(),
  };
  ['ganttapp_profiles', 'spertsuite_profiles'].forEach((name) => {
    setDoc(doc(db!, `${name}/${u.uid}`), profile, { merge: true })
      .catch((e) => console.warn(`[account] the ${name} write failed:`, codeOf(e)));
  });
}
