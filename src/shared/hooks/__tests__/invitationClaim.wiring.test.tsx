// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The invitation claim end to end in jsdom (v0.36.2, WI-3): the real AuthProvider calls the real claim module, whose
// window event reaches the real landing hook, under the real StorageProvider and its real sign-out cleanup. Only
// Firebase is faked: the auth state, Firestore for the terms check and the profile, and the callable's answer.
//
// The first test is condition 16: a signed-out landing gets the startup `null` auth event first, which runs the real
// sign-out cleanup, and the invite key must survive it, so that the claim's answer after sign-in still shows.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import type { Mock } from 'vitest';
import type { User } from 'firebase/auth';

const h = vi.hoisted(() => ({
  claim: null as Mock | null,
  authCallback: null as ((user: unknown) => void) | null,
}));

vi.mock('../../../lib/feature-flags', () => ({ INVITATIONS_ENABLED: true }));
vi.mock('../../../lib/firebase', () => ({
  auth: { name: 'auth' },
  db: { name: 'db' },
  isFirebaseAvailable: true,
  getClaimPendingInvitations: () => h.claim,
  getSendInvitationEmail: () => null,
  getRevokeInvite: () => null,
  getResendInvite: () => null,
}));
vi.mock('firebase/auth', () => {
  class MockGoogleAuthProvider { addScope = vi.fn(); }
  class MockOAuthProvider { addScope = vi.fn(); constructor(_id: string) {} }
  return {
    onAuthStateChanged: (_auth: unknown, callback: (user: unknown) => void) => {
      h.authCallback = callback;
      return () => {};
    },
    signInWithPopup: vi.fn(),
    signOut: vi.fn().mockResolvedValue(undefined),
    GoogleAuthProvider: MockGoogleAuthProvider,
    OAuthProvider: MockOAuthProvider,
  };
});
vi.mock('firebase/firestore', () => ({
  doc: (_db: unknown, path: string) => ({ path }),
  getDoc: vi.fn(async () => ({ exists: () => false, data: () => undefined })),
  setDoc: vi.fn().mockResolvedValue(undefined),
  serverTimestamp: () => ({}),
  collection: vi.fn(),
  writeBatch: vi.fn(() => ({ set: vi.fn(), commit: vi.fn().mockResolvedValue(undefined) })),
}));

import { AuthProvider } from '../../../context/AuthContext';
import { StorageProvider } from '../../../context/StorageContext';
import { useInvitationLanding } from '../useInvitationLanding';
import { TOS_VERSION } from '../../../lib/version';

const SESSION_KEY = 'ganttapp_pending_invite_token';

function wrapper({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <StorageProvider>{children}</StorageProvider>
    </AuthProvider>
  );
}

function makeUser(): User {
  return {
    uid: 'uid-ada',
    email: 'ada@example.com',
    displayName: 'Ada Lovelace',
    photoURL: null,
    emailVerified: false,
    providerData: [{ providerId: 'microsoft.com' }],
  } as unknown as User;
}

function fireAuth(user: User | null) {
  act(() => {
    h.authCallback?.(user);
  });
}

/**
 * Sign in as the banner does: useSignInWithTosGate records the terms acceptance in this browser before the popup
 * (the startup `null` event's cleanup cleared any earlier one), then the auth state resolves with the user.
 */
function signInThroughBanner(user: User) {
  localStorage.setItem('spert_tos_accepted_version', TOS_VERSION);
  localStorage.setItem('spert_tos_write_pending', 'true');
  fireAuth(user);
}

/** Land on /?invite=tok signed out; the startup `null` auth event arrives first, as in the browser. */
function landSignedOut(localProjectCount = 1) {
  window.history.replaceState(null, '', '/?invite=tok-123');
  const view = renderHook(() => useInvitationLanding({ localProjectCount, appDataLoading: false }), { wrapper });
  fireAuth(null);
  return view;
}

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  h.claim = null;
  h.authCallback = null;
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  window.history.replaceState(null, '', '/');
  vi.restoreAllMocks();
});

describe('the invitation claim, real provider to real hook', () => {
  it('condition 16: the key survives the startup null event and its cleanup, and the claim after sign-in shows claimed', async () => {
    h.claim = vi.fn().mockResolvedValue({ data: { claimed: [{ appId: 'ganttapp', modelId: 'p1', modelName: 'Apollo' }] } });
    // No local projects, so the landing also tries the switch to the cloud, which the real StorageContext refuses
    // while signed out; that must not cost the key either.
    const { result } = landSignedOut(0);
    expect(sessionStorage.getItem(SESSION_KEY)).toBe('tok-123');
    expect(result.current.bannerState).toBe('pre_auth');
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(sessionStorage.getItem(SESSION_KEY)).toBe('tok-123');
    expect(result.current.bannerState).toBe('pre_auth');

    // Sign-in in the popup resolves the auth state with the user.
    signInThroughBanner(makeUser());
    await waitFor(() => expect(result.current.bannerState).toBe('claimed'));
    expect(result.current.claimedProjectNames).toEqual(['Apollo']);
    expect(h.claim).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('no rows reach the hook as failed, with the signed-in address', async () => {
    h.claim = vi.fn().mockResolvedValue({ data: { claimed: [] } });
    const { result } = landSignedOut();
    signInThroughBanner(makeUser());
    await waitFor(() => expect(result.current.bannerState).toBe('failed'));
    expect(result.current.settled).toEqual({ outcome: 'none', email: 'ada@example.com' });
  });

  it('a refusal reaches the hook as failed, with its code', async () => {
    h.claim = vi.fn().mockRejectedValue(Object.assign(new Error('x'), { code: 'functions/unavailable' }));
    const { result } = landSignedOut();
    signInThroughBanner(makeUser());
    await waitFor(() => expect(result.current.bannerState).toBe('failed'));
    expect(result.current.settled).toEqual({ outcome: 'error', code: 'functions/unavailable' });
  });

  it("only another app's rows reach the hook as claimed elsewhere", async () => {
    h.claim = vi.fn().mockResolvedValue({ data: { claimed: [{ appId: 'spertstorymap', modelId: 's1', modelName: 'Roadmap' }] } });
    const { result } = landSignedOut();
    signInThroughBanner(makeUser());
    await waitFor(() => expect(result.current.bannerState).toBe('claimed_elsewhere'));
    expect(result.current.claimedElsewhereApps).toEqual(['SPERT Story Map']);
  });

  it('a sign-in without the invitation link shows nothing, whatever the claim answers', async () => {
    h.claim = vi.fn().mockResolvedValue({ data: { claimed: [] } });
    const { result } = renderHook(() => useInvitationLanding({ localProjectCount: 1, appDataLoading: false }), { wrapper });
    fireAuth(null);
    signInThroughBanner(makeUser());
    await waitFor(() => expect(h.claim).toHaveBeenCalledTimes(1));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(result.current.bannerState).toBe('idle');
  });
});
