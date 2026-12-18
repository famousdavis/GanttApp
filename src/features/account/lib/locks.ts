// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Locks between tabs (v0.40.0; ACCOUNT-CONTRACT §7.1). One per account, around each move and each settle, so two tabs
// never move one project twice. One per moved project, held from the moment it is all in the account until its result
// screen closes, so another tab does not remove a copy while the person is choosing to keep it.
//
// Where the browser has no Web Locks, steps in this page still exclude each other, and the second lock is a lease the
// open page renews. A background tab can be throttled past a lease's age (stated residual R-GA-11).

import { leaseKey, readJson, removeKey, writeKey } from './keys';

const LEASE_RENEW_MS = 10_000;
const LEASE_AGE_MS = 30_000;

const webLocks = (): LockManager | null =>
  (typeof navigator !== 'undefined' && navigator.locks ? navigator.locks : null);

let pageChain: Promise<unknown> = Promise.resolve();

export function withAccountLock<T>(uid: string, step: () => Promise<T>): Promise<T> {
  const locks = webLocks();
  if (locks) return locks.request(`ganttapp:account:${uid}`, step) as Promise<T>;
  const run = pageChain.then(step);
  pageChain = run.catch(() => {});
  return run;
}

const closingName = (uid: string, id: string): string => `ganttapp:closing:${uid}:${id}`;

/** Takes the project's closing lock. Returns how to let it go. */
export async function holdClosing(uid: string, id: string): Promise<() => void> {
  const locks = webLocks();
  if (locks) {
    let release: () => void = () => {};
    const until = new Promise<void>((resolve) => { release = resolve; });
    await new Promise<void>((granted) => {
      locks.request(closingName(uid, id), () => { granted(); return until; }).catch(() => granted());
    });
    return release;
  }
  const renew = () => { writeKey(leaseKey(uid, id), JSON.stringify({ ts: Date.now() })); };
  renew();
  const timer = setInterval(renew, LEASE_RENEW_MS);
  document.addEventListener('visibilitychange', renew);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', renew);
    removeKey(leaseKey(uid, id));
  };
}

/** Runs `step` only if no page has the project's result screen open. */
export async function ifNotClosing(uid: string, id: string, step: () => Promise<void>): Promise<void> {
  const locks = webLocks();
  if (locks) {
    await locks.request(closingName(uid, id), { ifAvailable: true }, async (lock) => { if (lock) await step(); });
    return;
  }
  const lease = readJson<{ ts: number }>(leaseKey(uid, id));
  if (!lease || Date.now() - lease.ts > LEASE_AGE_MS) await step();
}
