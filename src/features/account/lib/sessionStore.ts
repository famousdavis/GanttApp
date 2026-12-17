// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The account session's state (v0.40.0; ACCOUNT-CONTRACT §4, §9.1). Signing in means the account: there is no storage
// mode. Outside React, because the session's steps are (controller.ts); components read it with useSession.
//
//   restoring   the hint says a session lives here; the page shows neither place's projects until auth has answered
//   signedOut   this browser's projects
//   signedIn    auth has reported a person and the Terms check has passed

import { useSyncExternalStore } from 'react';
import './boot'; // first: it writes the hint the first status reads
import { isFirebaseAvailable } from '../../../lib/firebase';
import type { Provider } from '../../../lib/spert-account';
import { KEYS, readKey } from './keys';

export type SessionStatus = 'restoring' | 'signedOut' | 'signedIn';

export interface SessionUser {
  uid: string;
  email: string | null;
  displayName: string | null;
}

/** §8.1's question. `room`: this browser refused part of "Keep them", with the number of projects that did fit. */
export interface UnsentQuestion {
  canKeep: boolean;
  room: number | null;
}

/**
 * A notice about how the last session ended (§8.2, §8.3), or, `evicted`, about unsent changes to a project that another
 * device deleted or took away.
 */
export interface EndNotice {
  kind: 'terms' | 'elsewhere' | 'choice' | 'evicted';
  held: boolean;
  lost: boolean;
}

export interface Session {
  status: SessionStatus;
  user: SessionUser | null;
  restoreTimedOut: boolean;
  restoreAttempt: number;
  signingIn: Provider | null;
  signingOut: boolean;
  unsent: UnsentQuestion | null;
  setupFailed: boolean;
  dialogOpen: boolean;
  notice: EndNotice | null;
  announcement: string;
}

function initial(): Session {
  const restoring = typeof window !== 'undefined' && isFirebaseAvailable && readKey(KEYS.hint) !== null;
  return {
    status: restoring ? 'restoring' : 'signedOut', user: null, restoreTimedOut: false, restoreAttempt: 0, signingIn: null,
    signingOut: false, unsent: null, setupFailed: false, dialogOpen: false, notice: null, announcement: '',
  };
}

let state: Session = initial();
const listeners = new Set<() => void>();

export const getSession = (): Session => state;

export function patchSession(patch: Partial<Session>): void {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

export function subscribeSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useSession(): Session {
  return useSyncExternalStore(subscribeSession, getSession, getSession);
}

/** Tests only: the state a new page would start in. */
export function resetSessionForTests(): void {
  state = initial();
}
