// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Starting a sign-in (ACCOUNT-CONTRACT §6): the one hook, the two buttons and the Terms dialog, the same in the Account
// dialog and the invitation banner. A person whose browser holds no current acceptance agrees to the Terms first.

import { useState } from 'react';
import { useTheme } from '../../../context/ThemeContext';
import { useAuth } from '../../../context/AuthContext';
import { GoogleLogo, MicrosoftLogo } from '../../../shared/components/AuthProviderLogos';
import {
  MICROSOFT_NOTE, NO_FIREBASE_TEXT, SIGNING_IN, SIGN_IN_WITH_GOOGLE, SIGN_IN_WITH_MICROSOFT, TERMS_ACCEPT, TERMS_CANCEL,
  TERMS_CHECKBOX, TERMS_TITLE, signInErrorMessage, termsSentence, type Provider,
} from '../../../lib/spert-account';
import { signInWith, type SignInFailure } from '../lib/controller';
import { useSession } from '../lib/sessionStore';
import { acceptanceCurrent, storeAcceptance } from '../lib/terms';
import { GA_WORDS } from '../lib/words';
import { AccountModal, buttonStyle } from './AccountModal';
import { Segments } from './Segments';

export interface SignIn {
  failure: SignInFailure | null;
  start: (provider: Provider) => void;
  /** The provider waiting on the Terms, or null. */
  termsFor: Provider | null;
  accept: () => void;
  cancel: () => void;
}

export function useSignIn(): SignIn {
  const [failure, setFailure] = useState<SignInFailure | null>(null);
  const [termsFor, setTermsFor] = useState<Provider | null>(null);
  const go = (provider: Provider) => { void signInWith(provider).then(setFailure); };
  return {
    failure,
    termsFor,
    start: (provider) => {
      setFailure(null);
      if (acceptanceCurrent()) go(provider);
      else setTermsFor(provider);
    },
    accept: () => {
      if (!termsFor) return;
      storeAcceptance();
      setTermsFor(null);
      go(termsFor);
    },
    cancel: () => setTermsFor(null),
  };
}

export function SignInError({ failure }: { failure: SignInFailure | null }) {
  const message = failure && signInErrorMessage(failure.code, failure.provider, GA_WORDS);
  if (!message) return null;
  return <p role="alert" style={{ color: 'var(--sf-error-text)', margin: 0 }}><Segments value={message} /></p>;
}

function ProviderButton({ provider, signIn }: { provider: Provider; signIn: SignIn }) {
  const { colors } = useTheme();
  const { firebaseAvailable } = useAuth();
  const { signingIn } = useSession();
  const disabled = !firebaseAvailable || signingIn !== null;
  const label = provider === 'google' ? SIGN_IN_WITH_GOOGLE : SIGN_IN_WITH_MICROSOFT;
  return (
    <button
      type="button" disabled={disabled} onClick={() => signIn.start(provider)}
      style={{
        ...buttonStyle(colors, true, disabled), flex: '1 1 0', minWidth: '11rem', display: 'inline-flex', alignItems: 'center',
        justifyContent: 'center', gap: '0.5rem', padding: '0.5rem 0.75rem', fontSize: '0.85rem',
      }}
    >
      <span aria-hidden="true" style={{ background: 'white', borderRadius: '4px', padding: '2px', display: 'inline-flex' }}>
        {provider === 'google' ? <GoogleLogo /> : <MicrosoftLogo />}
      </span>
      {signingIn === provider ? SIGNING_IN : label}
    </button>
  );
}

export function SignInChoices({ signIn }: { signIn: SignIn }) {
  const { firebaseAvailable } = useAuth();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <ProviderButton provider="google" signIn={signIn} />
        <ProviderButton provider="microsoft" signIn={signIn} />
      </div>
      <p style={{ margin: 0, fontSize: '0.85rem' }}>{MICROSOFT_NOTE}</p>
      {!firebaseAvailable && <p style={{ margin: 0, fontSize: '0.85rem' }}>{NO_FIREBASE_TEXT}</p>}
      <SignInError failure={signIn.failure} />
    </div>
  );
}

function TermsBody({ signIn }: { signIn: SignIn }) {
  const { colors } = useTheme();
  const [agreed, setAgreed] = useState(false);
  return (
    <>
      <p style={{ margin: 0 }}><Segments value={termsSentence(GA_WORDS)} /></p>
      <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
        <input
          type="checkbox" name="tosAccept" checked={agreed} onChange={(e) => setAgreed(e.target.checked)}
          style={{ marginTop: '0.25rem' }}
        />
        {TERMS_CHECKBOX}
      </label>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
        <button type="button" onClick={signIn.cancel} style={buttonStyle(colors, false)}>{TERMS_CANCEL}</button>
        <button type="button" onClick={signIn.accept} disabled={!agreed} style={buttonStyle(colors, true, !agreed)}>
          {TERMS_ACCEPT}
        </button>
      </div>
    </>
  );
}

export function TermsDialog({ signIn }: { signIn: SignIn }) {
  if (!signIn.termsFor) return null;
  return <AccountModal title={TERMS_TITLE} onClose={signIn.cancel} over><TermsBody signIn={signIn} /></AccountModal>;
}
