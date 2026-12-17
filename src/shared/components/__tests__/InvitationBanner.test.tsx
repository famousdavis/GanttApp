// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// InvitationBanner tests — what each banner state renders, and the sign-in
// buttons, which are the Account dialog's own (v0.40.0): the real hook, buttons
// and Terms dialog, with only the sign-in itself mocked. The landing hook is
// mocked so each test can set the banner state directly; its own behaviour is
// tested in useInvitationLanding.test.tsx. `claimReload` says where the claimed
// project's reload is.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { InvitationBanner } from '../InvitationBanner';
import { LIGHT_THEME } from '../../utils/theme';
import { TOS_VERSION } from '../../../lib/version';
import type { InvitationBannerState } from '../../hooks/useInvitationLanding';
import type { InviteClaimSettledDetail } from '../../../lib/firebase';
import { contrast, token } from '../../../test/frameTokens';

const mockUseInvitationLanding = vi.fn();
const mockUseAuth = vi.fn();
const mockUseAppData = vi.fn();
const mockUseTheme = vi.fn();
const mockDismiss = vi.fn();
const signInWith = vi.hoisted(() => vi.fn());

vi.mock('../../../lib/feature-flags', () => ({
  INVITATIONS_ENABLED: true,
}));
vi.mock('../../../lib/firebase', () => ({ auth: null, db: null, isFirebaseAvailable: true }));
vi.mock('../../../features/account/lib/controller', () => ({ signInWith }));
vi.mock('../../hooks/useInvitationLanding', () => ({
  useInvitationLanding: () => mockUseInvitationLanding(),
}));
vi.mock('../../../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));
vi.mock('../../../context/AppDataContext', () => ({
  useAppData: () => mockUseAppData(),
}));
vi.mock('../../../context/ThemeContext', () => ({
  useTheme: () => mockUseTheme(),
}));

const TOS_ACCEPTED_KEY = 'spert_tos_accepted_version';
const INVITED = "You've been invited to a GanttApp™ project. Sign in with the email address that received this invitation.";
const UNAVAILABLE = "Sign-in isn't available in this build.";
const TOS_HEADING = 'Enable Cloud Storage';
const BLOCKED = 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.';
const body = () => screen.getByRole('status').textContent;
const termsDialog = () => screen.queryByRole('dialog', { name: TOS_HEADING });
const GOOGLE = 'Sign in with Google';
const MICROSOFT = 'Sign in with Microsoft';
const DISMISS = 'Dismiss invitation banner';

interface Landing {
  bannerState?: InvitationBannerState;
  claimedProjectNames?: string[];
  claimedElsewhereApps?: string[];
  settled?: InviteClaimSettledDetail | null;
}

function setLanding(
  bannerState: InvitationBannerState,
  claimedProjectNames: string[] = [],
  { claimedElsewhereApps = [], settled = null }: Pick<Landing, 'claimedElsewhereApps' | 'settled'> = {},
) {
  mockUseInvitationLanding.mockReturnValue({
    bannerState,
    claimedProjectNames,
    claimedElsewhereApps,
    settled,
    dismiss: mockDismiss,
  });
}

function setAuth(firebaseAvailable: boolean, user: { uid: string } | null) {
  mockUseAuth.mockReturnValue({ user, firebaseAvailable });
}

function renderBanner({
  bannerState = 'pre_auth',
  claimedProjectNames = [],
  claimedElsewhereApps = [],
  settled = null,
  firebaseAvailable = true,
  user = null,
}: Landing & { firebaseAvailable?: boolean; user?: { uid: string } | null } = {}) {
  setLanding(bannerState, claimedProjectNames, { claimedElsewhereApps, settled });
  setAuth(firebaseAvailable, user);
  return render(<InvitationBanner />);
}

// Sign-in is async; let its promise chain settle inside act.
async function click(element: HTMLElement) {
  await act(async () => {
    fireEvent.click(element);
  });
}

describe('InvitationBanner', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    signInWith.mockResolvedValue(null);
    mockUseAppData.mockReturnValue({ claimReload: 'none' });
    mockUseTheme.mockReturnValue({ colors: LIGHT_THEME, resolvedTheme: 'light' });
  });

  describe('idle', () => {
    it('renders nothing while there is no invitation activity', () => {
      const { container, rerender } = renderBanner({ bannerState: 'pre_auth' });
      expect(screen.getByRole('status')).toBeInTheDocument();

      setLanding('idle');
      rerender(<InvitationBanner />);
      expect(container).toBeEmptyDOMElement();
    });
  });

  describe('pre_auth', () => {
    it('shows the invitation text with Google and Microsoft sign-in buttons', () => {
      renderBanner();
      expect(body()).toContain(INVITED);
      expect(screen.getByRole('button', { name: GOOGLE })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: MICROSOFT })).toBeInTheDocument();
      expect(screen.queryByText(UNAVAILABLE)).not.toBeInTheDocument();
    });

    it('says sign-in is unavailable, with both buttons off, when Firebase is not configured', () => {
      renderBanner({ firebaseAvailable: false });
      expect(body()).toContain(INVITED);
      expect(screen.getByText(UNAVAILABLE)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: GOOGLE })).toBeDisabled();
      expect(screen.getByRole('button', { name: MICROSOFT })).toBeDisabled();
    });

    it('opens the consent dialog when Google is chosen before the current terms are accepted', async () => {
      renderBanner();
      await click(screen.getByRole('button', { name: GOOGLE }));
      expect(termsDialog()).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Enable Cloud Storage' })).toBeDisabled();
      expect(signInWith).not.toHaveBeenCalled();
    });

    it('signs in with Microsoft straight away when the current terms are already accepted', async () => {
      localStorage.setItem(TOS_ACCEPTED_KEY, TOS_VERSION);
      renderBanner();
      await click(screen.getByRole('button', { name: MICROSOFT }));
      expect(signInWith.mock.calls).toEqual([['microsoft']]);
      expect(termsDialog()).toBeNull();
    });

    // FRAME26 clean-up G3 (v0.35.0): the error line was #e53e3e, 3.79 / 3.58:1 on the info notice's ground. It is the
    // frame's --sf-error-text, which must reach 4.5:1 on --sf-info-bg in both themes.
    it('draws a failed sign-in in the frame\'s error text, at 4.5:1 or more on the info ground in both themes', async () => {
      localStorage.setItem(TOS_ACCEPTED_KEY, TOS_VERSION);
      signInWith.mockResolvedValue({ code: 'auth/popup-blocked', provider: 'google' });
      renderBanner();
      await click(screen.getByRole('button', { name: GOOGLE }));
      const line = await screen.findByText(BLOCKED);
      expect(line.style.color).toBe('var(--sf-error-text)');
      expect(line.closest('.sf-notice--info')).not.toBeNull();
      for (const theme of ['light', 'dark'] as const) {
        expect(contrast(token(theme, '--sf-error-text'), token(theme, '--sf-info-bg')), theme).toBeGreaterThanOrEqual(4.5);
      }
    });

    it('shows a failed sign-in as the friendly message for its Firebase error code', async () => {
      localStorage.setItem(TOS_ACCEPTED_KEY, TOS_VERSION);
      signInWith.mockResolvedValue({ code: 'auth/popup-blocked', provider: 'google' });
      renderBanner();
      await click(screen.getByRole('button', { name: GOOGLE }));
      expect(signInWith).toHaveBeenCalledTimes(1);
      expect(await screen.findByText(BLOCKED)).toHaveAttribute('role', 'alert');
      expect(screen.queryByText(/auth\/popup-blocked/)).not.toBeInTheDocument();
    });

    it.each([
      { provider: 'google', button: GOOGLE },
      { provider: 'microsoft', button: MICROSOFT },
    ])('accepting the terms in the consent dialog signs in with $provider, the provider clicked', async ({ provider, button }) => {
      renderBanner();
      await click(screen.getByRole('button', { name: button }));
      fireEvent.click(screen.getByRole('checkbox'));
      await click(screen.getByRole('button', { name: 'Enable Cloud Storage' }));
      expect(signInWith.mock.calls).toEqual([[provider]]);
      expect(localStorage.getItem(TOS_ACCEPTED_KEY)).toBe(TOS_VERSION);
      expect(termsDialog()).toBeNull();
    });

    it('Cancel in the consent dialog closes it without signing in', async () => {
      renderBanner();
      await click(screen.getByRole('button', { name: GOOGLE }));
      expect(termsDialog()).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
      expect(termsDialog()).toBeNull();
      expect(body()).toContain(INVITED);
      expect(signInWith).not.toHaveBeenCalled();
      expect(localStorage.getItem(TOS_ACCEPTED_KEY)).toBeNull();
    });

    it('calls dismiss when the invitation prompt is closed', () => {
      renderBanner();
      fireEvent.click(screen.getByRole('button', { name: DISMISS }));
      expect(mockDismiss).toHaveBeenCalledTimes(1);
    });
  });

  describe('claimed', () => {
    it.each([
      { claimReload: 'none', names: ['Alpha', 'Beta'], text: 'The projects should now appear in your project list.' },
      { claimReload: 'none', names: ['Alpha'], text: 'The project should now appear in your project list.' },
      { claimReload: 'waiting', names: ['Alpha', 'Beta'], text: 'The projects will appear in your project list once GanttApp™ can reach your account and has saved your changes.' },
      { claimReload: 'waiting', names: ['Alpha'], text: 'The project will appear in your project list once GanttApp™ can reach your account and has saved your changes.' },
      { claimReload: 'refused', names: ['Alpha'], text: "Some of your changes couldn't be saved to your account, so the project isn't shown yet. It will appear once they're saved, or the next time you open GanttApp™. Changes not saved by then may be lost." },
      { claimReload: 'refused', names: ['Alpha', 'Beta'], text: "Some of your changes couldn't be saved to your account, so the projects aren't shown yet. The projects will appear once your changes are saved, or the next time you open GanttApp™. Changes not saved by then may be lost." },
    ])('names what was claimed ($names), and where it is while the reload is "$claimReload"', ({ claimReload, names, text }) => {
      mockUseAppData.mockReturnValue({ claimReload });
      renderBanner({ bannerState: 'claimed', claimedProjectNames: names });
      expect(screen.getByText(`You've been added to: ${names.join(', ')}`)).toBeInTheDocument();
      const lines = Array.from(screen.getByRole('status').querySelectorAll('p')).map((p) => p.textContent);
      expect(lines[1]).toBe(text);
      expect(screen.queryByText(/Switch to Cloud/)).toBeNull();
    });

    it('is a success notice', () => {
      renderBanner({ bannerState: 'claimed', claimedProjectNames: ['Alpha'] });
      expect(screen.getByRole('status').classList.contains('sf-notice--success')).toBe(true);
    });

    it('calls dismiss when the claimed banner is closed', () => {
      renderBanner({ bannerState: 'claimed', claimedProjectNames: ['Alpha'] });
      fireEvent.click(screen.getByRole('button', { name: DISMISS }));
      expect(mockDismiss).toHaveBeenCalledTimes(1);
    });
  });

  describe('claiming, claimed elsewhere and failed (v0.36.2)', () => {
    it('claiming says the invitation is being verified, in an info notice, with no sign-in buttons', () => {
      renderBanner({ bannerState: 'claiming', user: { uid: 'u-1' } });
      expect(screen.getByText('Verifying invitation…')).toBeInTheDocument();
      expect(screen.getByRole('status').classList.contains('sf-notice--info')).toBe(true);
      expect(screen.queryByRole('button', { name: GOOGLE })).toBeNull();
      expect(screen.getByRole('button', { name: DISMISS })).toBeInTheDocument();
    });

    it('R10: pre_auth with a signed-in user is shown as claiming, not with the sign-in buttons', () => {
      renderBanner({ bannerState: 'pre_auth', user: { uid: 'u-1' } });
      expect(screen.getByText('Verifying invitation…')).toBeInTheDocument();
      expect(body()).not.toContain(INVITED);
      expect(screen.queryByRole('button', { name: MICROSOFT })).toBeNull();
      expect(screen.getByRole('status').getAttribute('data-invitation-state')).toBe('claiming');
    });

    it('claimed elsewhere names the other app, in a success notice', () => {
      renderBanner({ bannerState: 'claimed_elsewhere', claimedElsewhereApps: ['SPERT Story Map'] });
      expect(
        screen.getByText('Your invitation was accepted in SPERT Story Map, not in GanttApp. Open SPERT Story Map to see it.'),
      ).toBeInTheDocument();
      expect(screen.getByRole('status').classList.contains('sf-notice--success')).toBe(true);
    });

    it('claimed elsewhere in several apps joins them with "and"', () => {
      renderBanner({ bannerState: 'claimed_elsewhere', claimedElsewhereApps: ['MyScrumBudget', 'SPERT AHP'] });
      expect(
        screen.getByText('Your invitation was accepted in MyScrumBudget and SPERT AHP, not in GanttApp. Open those apps to see them.'),
      ).toBeInTheDocument();
    });

    it('failed with no rows names the address, covers an earlier acceptance (R15), in a caution notice', () => {
      renderBanner({ bannerState: 'failed', settled: { outcome: 'none', email: 'ada@example.com' } });
      expect(
        screen.getByText(
          'No pending invitation was found for ada@example.com. If you have already accepted it, you should already have access. ' +
            'Otherwise, check that this is the address the invitation was sent to, or ask the person who invited you to send a new one.',
        ),
      ).toBeInTheDocument();
      expect(screen.getByRole('status').classList.contains('sf-notice--caution')).toBe(true);
    });

    it('failed by a refusal shows the wording for its code', () => {
      renderBanner({ bannerState: 'failed', settled: { outcome: 'error', code: 'functions/unauthenticated' } });
      expect(
        screen.getByText(
          'Your session expired before the invitation could be accepted. Sign in again, then open the link from your invitation email.',
        ),
      ).toBeInTheDocument();
    });

    it('failed with no answer shows the timeout wording', () => {
      renderBanner({ bannerState: 'failed', settled: null });
      expect(
        screen.getByText(
          "We couldn't confirm your invitation. Check your connection, then open the link from your invitation email to try again.",
        ),
      ).toBeInTheDocument();
    });

    it('the "×" closes every state', () => {
      const states: Landing[] = [
        { bannerState: 'claiming' },
        { bannerState: 'claimed_elsewhere', claimedElsewhereApps: ['SPERT AHP'] },
        { bannerState: 'failed', settled: null },
      ];
      for (const landing of states) {
        const { unmount } = renderBanner(landing);
        fireEvent.click(screen.getByRole('button', { name: DISMISS }));
        unmount();
      }
      expect(mockDismiss).toHaveBeenCalledTimes(3);
    });

    it('keeps ONE notice node from pre_auth signed out through failed, so its live region announces each change (R8, note 1)', () => {
      const { rerender } = renderBanner({ bannerState: 'pre_auth' });
      const root = screen.getByRole('status');
      const steps: [Landing, { uid: string } | null, string][] = [
        [{ bannerState: 'pre_auth' }, { uid: 'u-1' }, 'claiming'],
        [{ bannerState: 'claiming' }, { uid: 'u-1' }, 'claiming'],
        [{ bannerState: 'failed', settled: { outcome: 'none', email: null } }, { uid: 'u-1' }, 'failed'],
      ];
      for (const [landing, user, shown] of steps) {
        setLanding(landing.bannerState ?? 'idle', [], landing);
        setAuth(true, user);
        rerender(<InvitationBanner />);
        expect(screen.getByRole('status')).toBe(root);
        expect(root.getAttribute('data-invitation-state')).toBe(shown);
      }
      expect(root.textContent).toContain('the account you signed in with');
    });

    it('keeps the same notice node from claiming to claimed and to claimed elsewhere', () => {
      const { rerender } = renderBanner({ bannerState: 'claiming', user: { uid: 'u-1' } });
      const root = screen.getByRole('status');
      setLanding('claimed', ['Alpha']);
      rerender(<InvitationBanner />);
      expect(screen.getByRole('status')).toBe(root);
      setLanding('claimed_elsewhere', [], { claimedElsewhereApps: ['SPERT AHP'] });
      rerender(<InvitationBanner />);
      expect(screen.getByRole('status')).toBe(root);
    });

    it('keeps the same notice node while the consent dialog opens and closes', async () => {
      renderBanner({ bannerState: 'pre_auth' });
      const root = screen.getByRole('status');
      await click(screen.getByRole('button', { name: GOOGLE }));
      expect(termsDialog()).toBeInTheDocument();
      expect(screen.getByRole('status')).toBe(root);
    });
  });
});
