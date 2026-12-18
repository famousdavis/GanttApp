// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The account's notices (ACCOUNT-CONTRACT §11.1) and the two bodies the page shows in place of a list it does not have:
// while a session is being restored, and when the account cannot be reached.

import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { useTheme } from '../../../context/ThemeContext';
import { useAppData } from '../../../context/AppDataContext';
import {
  CONTINUE_WITHOUT_SIGNING_IN, DONT_SHOW_AGAIN, GOT_IT, RESTORE_TIMEOUT_TEXT, REVIEW, TRY_AGAIN, UNSENT_KEPT_ADDENDUM,
  UNSENT_LOST_ADDENDUM, candidatesText, movedLine, signedOutElsewhereNotice, termsSignOutNotice, unreachableText,
} from '../../../lib/spert-account';
import {
  dismissSaveNotice, getNoSaveNotice, getSaveNotice, subscribeSaveNotice,
} from '../../../shared/storage/save-notice';
import { continueWithoutSigningIn, retryRestore } from '../lib/controller';
import { isCounted } from '../lib/candidates';
import { dismissCounted, reviewCandidates, useAccountState } from '../lib/phase';
import { clearMovedLine, readMovedLine } from '../lib/records';
import { patchSession, useSession, type EndNotice } from '../lib/sessionStore';
import { EVICTION_LOST_TEXT, GA_WORDS } from '../lib/words';
import { buttonStyle } from './AccountModal';
import { Segments } from './Segments';

function Notice({ variant, onGotIt, children }: { variant: 'info' | 'caution'; onGotIt: () => void; children: ReactNode }) {
  return (
    <div role="status" className={`sf-notice sf-notice--${variant}`}>
      <p>{children}</p>
      <button type="button" className="sf-notice-dismiss" onClick={onGotIt}>{GOT_IT}</button>
    </div>
  );
}

function endText({ kind, held, lost }: EndNotice): string {
  const first = { terms: termsSignOutNotice(GA_WORDS), elsewhere: signedOutElsewhereNotice(GA_WORDS), choice: '', evicted: EVICTION_LOST_TEXT }[kind];
  return [first, held ? UNSENT_KEPT_ADDENDUM : '', lost ? UNSENT_LOST_ADDENDUM : ''].filter(Boolean).join(' ');
}

/**
 * How the last session ended, when this page did not end it by choice, or when something could not be kept. Also, while
 * signed in, that changes went with a project this person no longer has.
 */
export function SessionEndNotice() {
  const { notice } = useSession();
  if (!notice) return null;
  return <Notice variant="caution" onGotIt={() => patchSession({ notice: null })}>{endText(notice)}</Notice>;
}

/** Signed out, after a move took projects out of this browser. It names no project and no account. */
export function MovedLineNotice() {
  const { status } = useSession();
  const [, setDismissed] = useState(0);
  const line = status === 'signedOut' ? readMovedLine() : null;
  if (!line) return null;
  const gotIt = () => { clearMovedLine(); setDismissed((n) => n + 1); };
  return <Notice variant="info" onGotIt={gotIt}>{movedLine(line.n, new Date(line.at).toLocaleDateString(), GA_WORDS)}</Notice>;
}

/** Signed in, on Projects: this browser has projects the account does not. */
export function CandidatesNotice() {
  const { status, user } = useSession();
  const { candidates } = useAccountState(); // none before the account's list has been read
  const n = candidates.filter(isCounted).length;
  if (status !== 'signedIn' || !user || n === 0) return null;
  return (
    <div role="status" className="sf-notice sf-notice--info">
      <p>{candidatesText(n, GA_WORDS)}</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', flexShrink: 0 }}>
        <button type="button" className="sf-notice-dismiss" onClick={reviewCandidates}>{REVIEW}</button>
        <button type="button" className="sf-notice-dismiss" onClick={() => dismissCounted(user.uid)}>{DONT_SHOW_AGAIN}</button>
      </div>
    </div>
  );
}

/** A save that failed. It shows again at each failure, and goes when a save succeeds. */
export function SaveFailedNotice() {
  const notice = useSyncExternalStore(subscribeSaveNotice, getSaveNotice, getNoSaveNotice);
  if (!notice) return null;
  return (
    <Notice variant="caution" onGotIt={dismissSaveNotice}>
      {notice.place === 'cloud' ? `Cloud sync error: ${notice.message}` : notice.message}
    </Notice>
  );
}

/** Once a restore has waited 8 s. Until then the page says "Loading...", as for any load. */
export function RestoreTimedOutBody() {
  const { colors } = useTheme();
  const { signingOut } = useSession();
  return (
    <div role="alert" className="sf-below">
      <p>{RESTORE_TIMEOUT_TEXT}</p>
      <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
        <button type="button" onClick={retryRestore} disabled={signingOut} style={buttonStyle(colors, true, signingOut)}>{TRY_AGAIN}</button>
        <button
          type="button" onClick={() => void continueWithoutSigningIn()} disabled={signingOut}
          style={buttonStyle(colors, false, signingOut)}
        >
          {CONTINUE_WITHOUT_SIGNING_IN}
        </button>
      </div>
    </div>
  );
}

/** Never an empty list in place of an account that did not answer. It is tried again by itself. */
export function UnreachableBody() {
  const { colors } = useTheme();
  const { retryLoad } = useAppData();
  return (
    <div role="alert" className="sf-below">
      <p><Segments value={unreachableText(GA_WORDS)} /></p>
      <button type="button" onClick={retryLoad} style={{ ...buttonStyle(colors, true), marginTop: '0.75rem' }}>{TRY_AGAIN}</button>
    </div>
  );
}
