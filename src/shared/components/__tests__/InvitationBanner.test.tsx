// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// InvitationBanner tests — what each banner state renders, and the sign-in
// buttons. Sign-in runs through the real useSignInWithTosGate: only useAuth
// beneath it is mocked, so the consent dialog, the provider signed in after
// consent and the error message shown all come from the real gate. The
// landing hook is mocked so each test can set the banner state directly; its
// own behaviour is tested in useInvitationLanding.test.tsx. The storage mode is
// mocked too (v0.36.2): the claimed banner's second sentence depends on it.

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
const mockUseStorage = vi.fn();
const mockDismiss = vi.fn();
const mockSignInWithGoogle = vi.fn();
const mockSignInWithMicrosoft = vi.fn();

vi.mock('../../../lib/feature-flags', () => ({
  INVITATIONS_ENABLED: true,
}));
vi.mock('../../../lib/firebase', () => ({
  isFirebaseAvailable: true,
}));
vi.mock('../../hooks/useInvitationLanding', () => ({
  useInvitationLanding: (opts: unknown) => mockUseInvitationLanding(opts),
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
vi.mock('../../../context/StorageContext', () => ({
  useStorage: () => mockUseStorage(),
}));

const TOS_ACCEPTED_KEY = 'spert_tos_accepted_version';
const INVITED = "You've been invited to a GanttApp™ project";
const INSTRUCTION = 'Sign in with the email address that received this invitation.';
const UNAVAILABLE = 'Cloud sign-in is unavailable in this build.';
const TOS_HEADING = 'Terms of Service & Privacy Policy';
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
  mockUseAuth.mockReturnValue({
    user,
    firebaseAvailable,
    signInWithGoogle: mockSignInWithGoogle,
    signInWithMicrosoft: mockSignInWithMicrosoft,
  });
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

// Sign-in is async; let the gate's promise chain settle inside act.
async function click(element: HTMLElement) {
  await act(async () => {
    fireEvent.click(element);
  });
}

describe('InvitationBanner', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mockSignInWithGoogle.mockResolvedValue(undefined);
    mockSignInWithMicrosoft.mockResolvedValue(undefined);
    mockUseAppData.mockReturnValue({ data: { projects: [], releases: [] }, loading: false });
    mockUseTheme.mockReturnValue({ colors: LIGHT_THEME, resolvedTheme: 'light' });
    // An invitee who lands signed out stays in local storage (the landing's switch to the cloud is refused before
    // sign-in), so local is the default here; the cloud-mode tests say so.
    mockUseStorage.mockReturnValue({ mode: 'local' });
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
      expect(screen.getByText(INVITED)).toBeInTheDocument();
      expect(screen.getByText(INSTRUCTION)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: GOOGLE })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: MICROSOFT })).toBeInTheDocument();
      expect(screen.queryByText(UNAVAILABLE)).not.toBeInTheDocument();
    });

    it('says cloud sign-in is unavailable, with no sign-in buttons, when Firebase is not configured', () => {
      renderBanner({ firebaseAvailable: false });
      expect(screen.getByText(INVITED)).toBeInTheDocument();
      expect(screen.getByText(UNAVAILABLE)).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: GOOGLE })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: MICROSOFT })).not.toBeInTheDocument();
    });

    it('opens the consent dialog when Google is chosen before the current terms are accepted', async () => {
      renderBanner();
      await click(screen.getByRole('button', { name: GOOGLE }));
      expect(screen.getByText(TOS_HEADING)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Enable Cloud Storage' })).toBeDisabled();
      expect(mockSignInWithGoogle).not.toHaveBeenCalled();
    });

    it('signs in with Microsoft straight away when the current terms are already accepted', async () => {
      localStorage.setItem(TOS_ACCEPTED_KEY, TOS_VERSION);
      renderBanner();
      await click(screen.getByRole('button', { name: MICROSOFT }));
      expect(mockSignInWithMicrosoft).toHaveBeenCalledTimes(1);
      expect(mockSignInWithGoogle).not.toHaveBeenCalled();
      expect(screen.queryByText(TOS_HEADING)).not.toBeInTheDocument();
    });

    // FRAME26 clean-up G3 (v0.35.0): the error line was #e53e3e, 3.79 / 3.58:1 on the info notice's ground. It is the
    // frame's --sf-error-text, which must reach 4.5:1 on --sf-info-bg in both themes.
    it('draws a failed sign-in in the frame\'s error text, at 4.5:1 or more on the info ground in both themes', async () => {
      localStorage.setItem(TOS_ACCEPTED_KEY, TOS_VERSION);
      mockSignInWithGoogle.mockRejectedValue(
        Object.assign(new Error('Firebase: Error (auth/popup-blocked).'), { code: 'auth/popup-blocked' }),
      );
      renderBanner();
      await click(screen.getByRole('button', { name: GOOGLE }));
      const line = await screen.findByText('Sign-in popup was blocked. Please allow popups for this site.');
      expect(line.style.color).toBe('var(--sf-error-text)');
      expect(line.closest('.sf-notice--info')).not.toBeNull();
      for (const theme of ['light', 'dark'] as const) {
        expect(contrast(token(theme, '--sf-error-text'), token(theme, '--sf-info-bg')), theme).toBeGreaterThanOrEqual(4.5);
      }
    });

    it('shows a failed sign-in as the friendly message for its Firebase error code', async () => {
      localStorage.setItem(TOS_ACCEPTED_KEY, TOS_VERSION);
      mockSignInWithGoogle.mockRejectedValue(
        Object.assign(new Error('Firebase: Error (auth/popup-blocked).'), { code: 'auth/popup-blocked' }),
      );
      renderBanner();
      await click(screen.getByRole('button', { name: GOOGLE }));
      expect(mockSignInWithGoogle).toHaveBeenCalledTimes(1);
      expect(
        await screen.findByText('Sign-in popup was blocked. Please allow popups for this site.'),
      ).toBeInTheDocument();
      expect(screen.queryByText(/auth\/popup-blocked/)).not.toBeInTheDocument();
    });

    it.each([
      { provider: 'Google', button: GOOGLE, chosen: mockSignInWithGoogle, other: mockSignInWithMicrosoft },
      { provider: 'Microsoft', button: MICROSOFT, chosen: mockSignInWithMicrosoft, other: mockSignInWithGoogle },
    ])('accepting the terms in the consent dialog signs in with $provider, the provider clicked', async ({ button, chosen, other }) => {
      renderBanner();
      await click(screen.getByRole('button', { name: button }));
      fireEvent.click(screen.getByRole('checkbox'));
      await click(screen.getByRole('button', { name: 'Enable Cloud Storage' }));
      expect(chosen).toHaveBeenCalledTimes(1);
      expect(other).not.toHaveBeenCalled();
      expect(screen.queryByText(TOS_HEADING)).not.toBeInTheDocument();
    });

    it('Cancel in the consent dialog closes it without signing in', async () => {
      renderBanner();
      await click(screen.getByRole('button', { name: GOOGLE }));
      expect(screen.getByText(TOS_HEADING)).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
      expect(screen.queryByText(TOS_HEADING)).not.toBeInTheDocument();
      expect(screen.getByText(INVITED)).toBeInTheDocument();
      expect(mockSignInWithGoogle).not.toHaveBeenCalled();
      expect(localStorage.getItem(TOS_ACCEPTED_KEY)).toBeNull();
    });

    it('calls dismiss when the invitation prompt is closed', () => {
      renderBanner();
      fireEvent.click(screen.getByRole('button', { name: DISMISS }));
      expect(mockDismiss).toHaveBeenCalledTimes(1);
    });
  });

  describe('claimed', () => {
    it('lists every claimed project, with the plural wording for more than one, in cloud mode', () => {
      mockUseStorage.mockReturnValue({ mode: 'cloud' });
      renderBanner({ bannerState: 'claimed', claimedProjectNames: ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta'] });
      expect(screen.getByText("You've been added to: Alpha, Beta, Gamma, Delta, Epsilon, Zeta")).toBeInTheDocument();
      expect(screen.getByText('The projects should now appear in your project list.')).toBeInTheDocument();
    });

    it('uses the singular wording for one claimed project, in cloud mode', () => {
      mockUseStorage.mockReturnValue({ mode: 'cloud' });
      renderBanner({ bannerState: 'claimed', claimedProjectNames: ['Alpha'] });
      expect(screen.getByText("You've been added to: Alpha")).toBeInTheDocument();
      expect(screen.getByText('The project should now appear in your project list.')).toBeInTheDocument();
    });

    it('in local mode says where to view the claimed project instead of promising the list (R13, R16)', () => {
      renderBanner({ bannerState: 'claimed', claimedProjectNames: ['Alpha'] });
      expect(screen.getByText("You've been added to: Alpha")).toBeInTheDocument();
      expect(screen.getByText('Switch to Cloud in Settings → Storage to view it.')).toBeInTheDocument();
      expect(screen.queryByText(/should now appear/)).toBeNull();
    });

    it('in local mode uses "them" for more than one claimed project', () => {
      renderBanner({ bannerState: 'claimed', claimedProjectNames: ['Alpha', 'Beta'] });
      expect(screen.getByText('Switch to Cloud in Settings → Storage to view them.')).toBeInTheDocument();
    });

    it('in cloud mode does not show the local-mode hint', () => {
      mockUseStorage.mockReturnValue({ mode: 'cloud' });
      renderBanner({ bannerState: 'claimed', claimedProjectNames: ['Alpha'] });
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
      expect(screen.queryByText(INVITED)).toBeNull();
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
      expect(screen.getByText(TOS_HEADING)).toBeInTheDocument();
      expect(screen.getByRole('status')).toBe(root);
    });
  });

  describe('landing hook inputs', () => {
    // These inputs hold back the automatic switch to cloud storage while
    // app data is loading or the browser already holds local projects.
    it('hands the landing hook the in-memory project count and the app-data loading state', () => {
      const projects = [{ id: 'p1', name: 'Alpha' }, { id: 'p2', name: 'Beta' }];
      mockUseAppData.mockReturnValue({ data: { projects, releases: [] }, loading: true });
      const { rerender } = renderBanner();
      expect(mockUseInvitationLanding).toHaveBeenLastCalledWith({ localProjectCount: 2, appDataLoading: true });

      mockUseAppData.mockReturnValue({ data: { projects, releases: [] }, loading: false });
      rerender(<InvitationBanner />);
      expect(mockUseInvitationLanding).toHaveBeenLastCalledWith({ localProjectCount: 2, appDataLoading: false });
    });

    it('counts an archived project, so that it holds back the switch too', () => {
      const projects = [{ id: 'p1', name: 'Alpha' }];
      mockUseAppData.mockReturnValue({
        data: { projects, releases: [], projectPrefs: { p1: { archived: true } } },
        loading: false,
      });
      renderBanner();
      expect(mockUseInvitationLanding).toHaveBeenLastCalledWith({ localProjectCount: 1, appDataLoading: false });
    });
  });
});
