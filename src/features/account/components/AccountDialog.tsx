// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The Account dialog (ACCOUNT-CONTRACT §5): the chip's one dialog. It holds no settings and no storage choice.

import { useEffect, useRef } from 'react';
import { useTheme } from '../../../context/ThemeContext';
import {
  ACCOUNT_SIGNED_IN_TITLE, ACCOUNT_SIGNED_OUT_TITLE, KEEP_AND_SIGN_OUT, REVIEW, SETUP_FAILED, SIGNING_OUT, SIGN_OUT,
  SIGN_OUT_ANYWAY, STAY_SIGNED_IN, UNSENT_PROMPT, accountFullName, accountSavedText, accountSignedOutText,
  candidatesText, chipFirstName, signOutHint,
} from '../../../lib/spert-account';
import { answerUnsent, signOutByChoice } from '../lib/controller';
import { isCounted } from '../lib/candidates';
import { reviewCandidates, useAccountState } from '../lib/phase';
import { patchSession, useSession, type SessionUser, type UnsentQuestion } from '../lib/sessionStore';
import { GA_WORDS, noRoomText } from '../lib/words';
import { avatarStyle } from './AccountChip';
import { AccountModal, buttonStyle, linkButtonStyle } from './AccountModal';
import { Segments } from './Segments';
import { SignInChoices, SignInError, TermsDialog, useSignIn } from './SignIn';

const close = () => patchSession({ dialogOpen: false });
const plain = { margin: 0 } as const;

/** §8.1. It stays until the person answers, even when everything lands meanwhile: they asked to sign out. */
function UnsentPrompt({ question }: { question: UnsentQuestion }) {
  const { colors } = useTheme();
  const stay = useRef<HTMLButtonElement>(null);
  useEffect(() => { stay.current?.focus(); }, [question.canKeep]);
  return (
    <div role="group" aria-label={UNSENT_PROMPT} style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
      <p role="alert" style={{ ...plain, fontWeight: 600 }}>{UNSENT_PROMPT}</p>
      {question.room !== null && <p style={plain}>{noRoomText(question.room)}</p>}
      <button ref={stay} type="button" onClick={() => void answerUnsent('stay')} style={buttonStyle(colors, true)}>
        {STAY_SIGNED_IN}
      </button>
      {question.canKeep && (
        <button type="button" onClick={() => void answerUnsent('keep')} style={buttonStyle(colors, false)}>
          {KEEP_AND_SIGN_OUT}
        </button>
      )}
      <button type="button" onClick={() => void answerUnsent('anyway')} style={buttonStyle(colors, false)}>
        {SIGN_OUT_ANYWAY}
      </button>
    </div>
  );
}

function SignedIn({ user }: { user: SessionUser }) {
  const { colors } = useTheme();
  const { signingOut, unsent, setupFailed } = useSession();
  const { candidates } = useAccountState();
  const counted = candidates.filter(isCounted).length;
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <span aria-hidden="true" style={{ ...avatarStyle, width: '36px', height: '36px', fontSize: '15px' }}>
          {chipFirstName(user.displayName, user.email).charAt(0).toUpperCase()}
        </span>
        <div style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
          <p style={{ ...plain, fontWeight: 600 }}>{accountFullName(user.displayName, user.email)}</p>
          {user.email && <p style={plain}>{user.email}</p>}
        </div>
      </div>
      <p style={plain}>{accountSavedText(GA_WORDS)}</p>
      {candidates.length > 0 && (
        <p style={plain}>
          {counted > 0 && `${candidatesText(counted, GA_WORDS)} `}
          <button type="button" className="ga-link" style={linkButtonStyle()} onClick={() => { close(); reviewCandidates(); }}>
            {REVIEW}
          </button>
        </p>
      )}
      <SignInError failure={setupFailed ? { code: SETUP_FAILED, provider: 'google' } : null} />
      {unsent ? <UnsentPrompt question={unsent} /> : (
        <>
          <button
            type="button" disabled={signingOut} onClick={() => void signOutByChoice()}
            style={{ ...buttonStyle(colors, false, signingOut), alignSelf: 'flex-start' }}
          >
            {signingOut ? SIGNING_OUT : SIGN_OUT}
          </button>
          <p style={{ ...plain, fontSize: '0.85rem' }}><Segments value={signOutHint(GA_WORDS)} /></p>
        </>
      )}
    </>
  );
}

export function AccountDialog() {
  const { status, user, dialogOpen, signingIn, signingOut, unsent } = useSession();
  const signIn = useSignIn();
  if (!dialogOpen || status === 'restoring') return null;
  const dismiss = () => {
    if (unsent) void answerUnsent('stay');
    close();
  };
  return (
    <>
      <AccountModal
        title={user ? ACCOUNT_SIGNED_IN_TITLE : ACCOUNT_SIGNED_OUT_TITLE} hook="account" onClose={dismiss}
        busy={signingIn !== null || signingOut}
      >
        {user ? <SignedIn user={user} /> : (
          <>
            <p style={plain}><Segments value={accountSignedOutText(GA_WORDS)} /></p>
            <SignInChoices signIn={signIn} />
          </>
        )}
      </AccountModal>
      <TermsDialog signIn={signIn} />
    </>
  );
}
