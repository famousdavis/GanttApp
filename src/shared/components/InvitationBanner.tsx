// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

/**
 * InvitationBanner — the invitation notice, driven by useInvitationLanding. Hidden when the hook is `idle`; otherwise
 * ONE frame notice whose variant follows the state (v0.36.2, WI-3):
 *
 *   invited            — `--info`, `pre_auth` signed out, with the Google and Microsoft sign-in buttons
 *   claiming           — `--info`, "Verifying invitation…" (also `pre_auth` with a signed-in user, WI-3 ruling R10)
 *   claimed            — `--success`, "You've been added to: …", then the list sentence in cloud mode or where to
 *                        look in local mode (R13, R16)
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
 * Sign-in routes through useSignInWithTosGate (existing v17.0 hook). Bypassing
 * the gate would cause new users to be silently signed out by AuthContext's
 * handleTosResolution Branch B.
 */

import type { ReactNode } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { useStorage } from '../../context/StorageContext';
import { useTheme } from '../../context/ThemeContext';
import { GoogleLogo, MicrosoftLogo } from './AuthProviderLogos';
import { TosConsentModal } from '../../features/settings/TosConsentModal';
import { useInvitationLanding, type InvitationBannerState } from '../hooks/useInvitationLanding';
import { useSignInWithTosGate } from '../hooks/useSignInWithTosGate';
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
  // localProjectCount + appDataLoading thread into the hook so its Effect 2
  // cloud-flip decision is gated on real data — preventing the local-projects
  // wipe documented in LESSONS-LEARNED §28.
  const { data, loading: appDataLoading } = useAppData();
  const { bannerState, claimedProjectNames, claimedElsewhereApps, settled, dismiss } = useInvitationLanding({
    localProjectCount: data.projects.length,
    appDataLoading,
  });
  const { user, firebaseAvailable } = useAuth();
  const { mode } = useStorage();
  const { colors } = useTheme();
  // Live hook API: signIn(provider), authError, tosModalOpen, onTosAccept, onTosCancel.
  // onTosAccept is () => Promise<void>; TosConsentModal.onAccept is () => void.
  // TS return-type widening makes this safe — the modal does not await.
  const { signIn, authError, tosModalOpen, onTosAccept, onTosCancel } = useSignInWithTosGate();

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

  const ssoButtonStyle = {
    background: '#fff',
    color: '#202124',
    border: '1px solid #dadce0',
    borderRadius: '4px',
    padding: '0.5rem 0.75rem',
    fontWeight: 500 as const,
    cursor: 'pointer',
    fontSize: '0.85rem',
    display: 'inline-flex' as const,
    alignItems: 'center' as const,
    gap: '0.5rem',
  };

  const invited = (
    <>
      <p style={HEADING_STYLE}>
        You&apos;ve been invited to a GanttApp&trade; project
      </p>
      <p style={{ fontSize: '0.875rem', margin: '0 0 0.75rem 0', lineHeight: '1.5' }}>
        Sign in with the email address that received this invitation.
      </p>
      {firebaseAvailable ? (
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            aria-label="Sign in with Google"
            onClick={() => signIn('google')}
            style={ssoButtonStyle}
          >
            <GoogleLogo /> Sign in with Google
          </button>
          <button
            type="button"
            aria-label="Sign in with Microsoft"
            onClick={() => signIn('microsoft')}
            style={ssoButtonStyle}
          >
            <MicrosoftLogo /> Sign in with Microsoft
          </button>
        </div>
      ) : (
        <p style={{ color: colors.textSecondary, fontSize: '0.85rem', margin: 0 }}>
          Cloud sign-in is unavailable in this build.
        </p>
      )}
      {authError && (
        // The frame's error text on its info ground (FRAME26 clean-up, v0.35.0): #9f0712 / #ffc9c9, 7.67 / 10.17.
        // It was #e53e3e, 3.79 / 3.58 here.
        <p style={{ color: 'var(--sf-error-text)', fontSize: '0.85rem', margin: '0.5rem 0 0 0' }}>{authError}</p>
      )}
    </>
  );

  const contentByShown: Record<Shown, () => ReactNode> = {
    invited: () => invited,
    claiming: () => <p style={BODY_STYLE}>{CLAIMING_MESSAGE}</p>,
    claimed: () => (
      <>
        <p style={HEADING_STYLE}>You&apos;ve been added to: {claimedProjectNames.join(', ')}</p>
        <p style={BODY_STYLE}>{claimedNextStep(claimedProjectNames.length, mode)}</p>
      </>
    ),
    claimed_elsewhere: () => <p style={BODY_STYLE}>{claimedElsewhereMessage(claimedElsewhereApps)}</p>,
    failed: () => <p style={BODY_STYLE}>{describeClaimFailure(settled)}</p>,
  };

  return (
    <>
      {/* Render TosConsentModal when the hook signals it's needed.
          Hook uses a render-prop pattern — consumer owns the mount. The slot stays in every state, so the
          notice below keeps its position in the fragment and is never remounted. */}
      {tosModalOpen && (
        <TosConsentModal
          colors={colors}
          onAccept={onTosAccept}
          onCancel={onTosCancel}
        />
      )}
      <div role="status" className={`sf-notice ${VARIANT[shown]}`} data-invitation-state={shown}>
        <div style={{ flex: 1 }}>{contentByShown[shown]()}</div>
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
