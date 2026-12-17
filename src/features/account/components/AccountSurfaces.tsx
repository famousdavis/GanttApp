// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The account's dialogs, mounted once by each page with the frame, outside the part of it that a load replaces: a
// result screen must not lose its answer to a reload (v0.40.0). It also runs the account's phase once per session.

import { useEffect } from 'react';
import { useAppData } from '../../../context/AppDataContext';
import { useStorage } from '../../../context/StorageContext';
import { resetAccountState, runAccountPhase } from '../lib/phase';
import { patchSession, useSession } from '../lib/sessionStore';
import { AccountDialog } from './AccountDialog';
import { MoveDialog } from './MoveDialog';

export function AccountSurfaces() {
  const { storage } = useStorage();
  const { status, user, announcement } = useSession();
  const { loading, unreachable } = useAppData();
  const uid = status === 'signedIn' ? user?.uid : undefined;
  const ready = uid !== undefined && !loading && !unreachable;

  useEffect(() => {
    if (ready) void runAccountPhase(uid).catch((e) => console.error('[account] the account phase failed:', e instanceof Error ? e.message : 'unknown'));
  }, [ready, uid, storage]);
  useEffect(() => resetAccountState, [storage]);
  // A project deleted, or taken away, on another device while this page had unsent changes to it.
  useEffect(() => {
    const onEvicted = (e: Event) => {
      if ((e as CustomEvent<{ lost?: boolean }>).detail?.lost) patchSession({ notice: { kind: 'evicted', held: false, lost: false } });
    };
    window.addEventListener('ganttapp:project-revoked', onEvicted);
    return () => window.removeEventListener('ganttapp:project-revoked', onEvicted);
  }, []);

  return (
    <>
      <p className="pt-sr-only" aria-live="polite" aria-atomic="true">{announcement}</p>
      <AccountDialog />
      <MoveDialog />
    </>
  );
}
