// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

/**
 * InvitationBanner — the invitation notice, driven by useInvitationLanding. Hidden when the hook is `idle`; otherwise
 * ONE frame notice whose variant follows the state (v0.36.2, WI-3):
 *
 *   invited            — `--info`, `pre_auth` signed out, with the Google and Microsoft sign-in buttons
 *   claiming           — `--info`, "Verifying invitation…" (also `pre_auth` with a signed-in user, WI-3 ruling R10)
 *   claimed            — `--success`, "You've been added to: …", then when the project shows in the list
 *   claimed_elsewhere  — `--success`, the claim landed in another SPERT app
 *   failed             — `--caution`, no invitation found, refused, or no answer (the hook's `settled`)
 *
 * The root keeps `role="status"`, a polite live region, and stays the same node from the first visible state to the
 * last: the fragment's slots are the same in every state (the consent dialog, then the notice), so React never
 * remounts it, and each transition is announced (WI-3 ruling R8, contract note 1). A claim's result arrives without
 * any page change. The "×" and the sign-in buttons keep their own look; only "Got it" buttons take
 * `.sf-notice-dismiss`.
 *
 * Mounted by AppNotices (pages/index.tsx and pages/404.tsx). No <Suspense> wrapper (Pages Router, not App Router —
 * LESSONS-LEARNED §14). It renders only on the client: ThemeProvider renders nothing until it mounts.
 *
 * Sign-in is the Account dialog's own: the same hook, Terms dialog and words (v0.40.0).
 */

import type { ReactNode } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { useTheme } from '../../context/ThemeContext';
import { Segments } from '../../features/account/components/Segments';
import { SignInChoices, SignInError, TermsDialog, useSignIn } from '../../features/account/components/SignIn';
import { useSession } from '../../features/account/lib/sessionStore';
import { GA_WORDS, claimRefusedText, claimWaitingText } from '../../features/account/lib/words';
import { SETUP_FAILED, invitationSignedOutText } from '../../lib/spert-account';
import { useInvitationLanding, type InvitationBannerState } from '../hooks/useInvitationLanding';
import { INVITATIONS_ENABLED } from '../../lib/feature-flags';
import {
  CLAIMING_MESSAGE,
  claimedElsewhereMessage,
  claimedNextStep,
  describeClaimFailure,
} from '../../lib/claim-wording';

/**
 * What the banner shows. `pre_auth` with a signed-in user is shown as `claiming` (WI-3 ruling R10): the hook moves
 * there in one extra render, and in that render the sign-in buttons, as before v0.36.2, would be wrong, and showing
 * nothing would unmount the live region.
 */
type Shown = 'invited' | 'claiming' | 'claimed' | 'claimed_elsewhere' | 'failed';

function shownFor(state: Exclude<InvitationBannerState, 'idle'>, signedIn: boolean): Shown {
  if (state === 'pre_auth') return signedIn ? 'claiming' : 'invited';
  return state;
}

/** The frame's notice variant for each state (plan §3.4): waiting is info, the two successes success, failure caution. */
const VARIANT: Readonly<Record<Shown, string>> = {
  invited: 'sf-notice--info',
  claiming: 'sf-notice--info',
  claimed: 'sf-notice--success',
  claimed_elsewhere: 'sf-notice--success',
  failed: 'sf-notice--caution',
};

const HEADING_STYLE = { fontSize: '0.95rem', margin: '0 0 0.5rem 0', fontWeight: 600 } as const;
const BODY_STYLE = { fontSize: '0.875rem', margin: 0, lineHeight: '1.5' } as const;

export function InvitationBanner() {
  const { claimReload } = useAppData();
  const { bannerState, claimedProjectNames, claimedElsewhereApps, settled, dismiss } = useInvitationLanding();
  const { user } = useAuth();
  const { colors } = useTheme();
  const signIn = useSignIn();
  const { setupFailed } = useSession();

  if (!INVITATIONS_ENABLED || bannerState === 'idle') return null;

  const shown = shownFor(bannerState, user !== null);

  // The frame's notices (FRAME26, v0.34.0): the frame sets the ground, border, radius, padding and text colour, and
  // makes every notice full column width. Until v0.34.0 this was a 512 px centred card, so the sign-in buttons sat at
  // the page's visual focus (LESSONS-LEARNED §56); the suite frame's one notice geometry replaced that. The "×" and
  // the sign-in buttons keep their own look; only "Got it" buttons take `.sf-notice-dismiss`.
  const dismissButtonStyle = {
    background: 'transparent',
    color: colors.text,
    border: 'none',
    fontSize: '1.25rem',
    lineHeight: '1',
    cursor: 'pointer',
    padding: '0 0.25rem',
  };

  const invited = (
    <>
      <p style={{ ...BODY_STYLE, margin: '0 0 0.75rem 0' }}><Segments value={invitationSignedOutText(GA_WORDS)} /></p>
      <SignInChoices signIn={signIn} />
    </>
  );

  // The claimed project arrives with a reload, which waits for this page's own unsaved changes.
  const nextStep = {
    none: () => claimedNextStep(claimedProjectNames.length),
    waiting: () => <Segments value={claimWaitingText(claimedProjectNames.length)} />,
    refused: () => <Segments value={claimRefusedText(claimedProjectNames.length)} />,
  }[claimReload];

  const contentByShown: Record<Shown, () => ReactNode> = {
    invited: () => invited,
    claiming: () => <p style={BODY_STYLE}>{CLAIMING_MESSAGE}</p>,
    claimed: () => (
      <>
        <p style={HEADING_STYLE}>You&apos;ve been added to: {claimedProjectNames.join(', ')}</p>
        <p style={BODY_STYLE}>{nextStep()}</p>
      </>
    ),
    claimed_elsewhere: () => <p style={BODY_STYLE}>{claimedElsewhereMessage(claimedElsewhereApps)}</p>,
    failed: () => <p style={BODY_STYLE}>{describeClaimFailure(settled)}</p>,
  };

  return (
    <>
      {/* The slot stays in every state, so the notice below is never remounted. */}
      <TermsDialog signIn={signIn} />
      <div role="status" className={`sf-notice ${VARIANT[shown]}`} data-invitation-state={shown}>
        <div style={{ flex: 1 }}>
          {contentByShown[shown]()}
          {/* §6.3: a sign-in started here says so here when its acceptance record could not be written. */}
          {user && <SignInError failure={setupFailed ? { code: SETUP_FAILED, provider: 'google' } : null} />}
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss invitation banner"
          style={dismissButtonStyle}
        >
          ×
        </button>
      </div>
    </>
  );
}
