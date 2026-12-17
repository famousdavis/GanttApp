// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The account session, for React (v0.40.0). AuthProvider feeds every auth report to the session's controller and bounds
// the wait of a session being restored; the session itself lives in src/features/account/lib. There is no separate
// storage choice: signed in shows the account's projects, signed out this browser's.

import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, isFirebaseAvailable } from '../lib/firebase';
import { onAuthReport, settleWithoutFirebase } from '../features/account/lib/controller';
import { patchSession, useSession, type SessionStatus, type SessionUser } from '../features/account/lib/sessionStore';

/** ACCOUNT-CONTRACT §9.1: how long a page waits for auth before it offers to go on signed out. */
const RESTORE_BOUND_MS = 8_000;

export interface AuthContextType {
  status: SessionStatus;
  /** The person signed in, once auth has reported and the Terms check has passed. */
  user: SessionUser | null;
  isAuthenticated: boolean;
  firebaseAvailable: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { status, user, restoreAttempt } = useSession();

  useEffect(() => {
    if (!auth) {
      settleWithoutFirebase();
      return;
    }
    return onAuthStateChanged(auth, (u) => { void onAuthReport(u); });
  }, []);

  useEffect(() => {
    if (status !== 'restoring') return;
    const timer = setTimeout(() => patchSession({ restoreTimedOut: true }), RESTORE_BOUND_MS);
    return () => clearTimeout(timer);
  }, [status, restoreAttempt]);

  const value = useMemo(
    () => ({ status, user, isAuthenticated: user !== null, firebaseAvailable: isFirebaseAvailable }),
    [status, user],
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
