// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

/**
 * The invitation banner's state machine: the starting state, the invitation
 * link, the sign-in edges, claim events and the claim's settlement (no rows,
 * refused, no answer), rows for another app, the 30-second grace period (from
 * `claiming`), and dismissal.
 *
 * Until v0.40.0 the hook also switched an empty browser to cloud storage, and
 * the five tests of that are gone with it: signing in is what shows the account.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';

vi.mock('../../../lib/feature-flags', () => ({
  INVITATIONS_ENABLED: true,
}));

// The signed-in user, read by the hook's sign-in edges (v0.36.2). Signed out
// unless a test signs in; the file-level beforeEach signs out again.
const authState = vi.hoisted(() => ({ user: null as { uid: string } | null }));
vi.mock('../../../context/AuthContext', () => ({
  useAuth: () => ({ user: authState.user }),
}));

import { useInvitationLanding, authEdge, fileClaimedRows } from '../useInvitationLanding';

const SESSION_KEY = 'ganttapp_pending_invite_token';
const CLAIM_EVENT = 'spert:models-changed';
const SETTLED_EVENT = 'spert:invite-claim-settled';

const renderLanding = () => renderHook(() => useInvitationLanding());

// The payload AuthContext dispatches after claiming pending invitations.
function claimDetail(...names: string[]) {
  return {
    claimed: names.map((modelName, i) => ({ appId: 'ganttapp', modelId: `p${i + 1}`, modelName })),
  };
}

function dispatchClaim(detail: unknown) {
  act(() => {
    window.dispatchEvent(new CustomEvent(CLAIM_EVENT, { detail }));
  });
}

// File-level reset; it runs before each describe's own beforeEach.
beforeEach(() => {
  window.history.replaceState(null, '', '/');
  sessionStorage.clear();
  authState.user = null;
});

afterEach(() => {
  vi.useRealTimers();
  window.history.replaceState(null, '', '/');
  sessionStorage.clear();
});

describe('useInvitationLanding — starting state', () => {
  it('starts in pre_auth when the address carries an invitation token', () => {
    window.history.replaceState(null, '', '/?invite=tok-123');
    const { result } = renderLanding();
    expect(result.current.bannerState).toBe('pre_auth');
  });

  it('starts idle when neither the address nor this session holds an invitation token', () => {
    const { result } = renderLanding();
    expect(result.current.bannerState).toBe('idle');
    expect(result.current.claimedProjectNames).toEqual([]);
  });
});

describe('useInvitationLanding — invitation link', () => {
  it('stores the token for this session and removes it from the address, keeping the other parameters', () => {
    window.history.replaceState(null, '', '/?tab=chart&invite=tok-123&view=list');
    renderLanding();
    expect(sessionStorage.getItem(SESSION_KEY)).toBe('tok-123');
    expect(window.location.pathname).toBe('/');
    expect(window.location.search).toBe('?tab=chart&view=list');
  });
});

describe('useInvitationLanding — invitation claims', () => {
  it('ignores a claim event when this session did not arrive through an invitation link', () => {
    const { result } = renderLanding();
    expect(result.current.bannerState).toBe('idle');

    dispatchClaim(claimDetail('Alpha'));
    expect(result.current.bannerState).toBe('idle');
    expect(result.current.claimedProjectNames).toEqual([]);

    // The listener is live: the same event is honoured once this session holds a token.
    sessionStorage.setItem(SESSION_KEY, 'tok-123');
    dispatchClaim(claimDetail('Alpha'));
    expect(result.current.bannerState).toBe('claimed');
  });

  it('shows the claimed project names and consumes the stored token', () => {
    sessionStorage.setItem(SESSION_KEY, 'tok-123');
    const { result } = renderLanding();
    expect(result.current.bannerState).toBe('pre_auth');

    dispatchClaim(claimDetail('Alpha', 'Beta'));
    expect(result.current.bannerState).toBe('claimed');
    expect(result.current.claimedProjectNames).toEqual(['Alpha', 'Beta']);
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it.each([
    ['no detail', undefined],
    ['an empty list', { claimed: [] }],
  ])('ignores a claim event that carries %s', (_label, detail) => {
    sessionStorage.setItem(SESSION_KEY, 'tok-123');
    const { result } = renderLanding();

    dispatchClaim(detail);
    expect(result.current.bannerState).toBe('pre_auth');
    expect(result.current.claimedProjectNames).toEqual([]);
    expect(sessionStorage.getItem(SESSION_KEY)).toBe('tok-123');

    // The listener is live: a claim naming a project is honoured.
    dispatchClaim(claimDetail('Alpha'));
    expect(result.current.bannerState).toBe('claimed');
  });
});

describe('useInvitationLanding — grace period and dismissal', () => {
  it('keeps the invitation and its token past 30 seconds while nobody signs in (v0.36.2: the timer runs from claiming)', () => {
    vi.useFakeTimers();
    sessionStorage.setItem(SESSION_KEY, 'tok-123');
    const { result } = renderLanding();

    act(() => {
      vi.advanceTimersByTime(120_000);
    });
    expect(result.current.bannerState).toBe('pre_auth');
    expect(sessionStorage.getItem(SESSION_KEY)).toBe('tok-123');
  });

  it('a claimed banner outlasts the 30-second grace period', () => {
    vi.useFakeTimers();
    sessionStorage.setItem(SESSION_KEY, 'tok-123');
    const { result } = renderLanding();

    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    dispatchClaim(claimDetail('Alpha'));
    expect(result.current.bannerState).toBe('claimed');

    // Past 30 seconds both from arrival and from the claim. (The claim itself
    // consumed the stored token, so the timer has none left to consume.)
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(result.current.bannerState).toBe('claimed');
    expect(result.current.claimedProjectNames).toEqual(['Alpha']);
  });

  it('dismissing the invitation prompt returns to idle, and a reload does not bring it back', () => {
    sessionStorage.setItem(SESSION_KEY, 'tok-123');
    const { result, unmount } = renderLanding();
    expect(result.current.bannerState).toBe('pre_auth');

    act(() => result.current.dismiss());
    expect(result.current.bannerState).toBe('idle');
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();

    unmount();
    expect(renderLanding().result.current.bannerState).toBe('idle');
  });

  it('dismissing the claimed banner returns to idle', () => {
    sessionStorage.setItem(SESSION_KEY, 'tok-123');
    const { result } = renderLanding();
    dispatchClaim(claimDetail('Alpha'));
    expect(result.current.bannerState).toBe('claimed');

    act(() => result.current.dismiss());
    expect(result.current.bannerState).toBe('idle');
  });
});

// ── v0.36.2 (WI-3): the claim's every outcome ────────────────────────────────


function dispatchSettled(detail: unknown) {
  act(() => {
    window.dispatchEvent(new CustomEvent(SETTLED_EVENT, { detail }));
  });
}

function rows(...pairs: [string, string | undefined][]) {
  return {
    claimed: pairs.map(([appId, modelName], i) => ({ appId, modelId: `m${i + 1}`, modelName })),
  };
}

/** Land through the link signed out, then sign in: the hook should be `claiming`. */
function landAndSignIn() {
  sessionStorage.setItem(SESSION_KEY, 'tok-123');
  const view = renderLanding();
  expect(view.result.current.bannerState).toBe('pre_auth');
  authState.user = { uid: 'u-1' };
  view.rerender();
  expect(view.result.current.bannerState).toBe('claiming');
  return view;
}

describe('useInvitationLanding — signing in and out (v0.36.2)', () => {
  it('moves from pre_auth to claiming once a user is signed in, keeping the token for the answer', () => {
    landAndSignIn();
    expect(sessionStorage.getItem(SESSION_KEY)).toBe('tok-123');
  });

  it('stays in pre_auth while nobody is signed in, as on a signed-out landing', () => {
    sessionStorage.setItem(SESSION_KEY, 'tok-123');
    const { result, rerender } = renderLanding();
    rerender();
    expect(result.current.bannerState).toBe('pre_auth');
    expect(sessionStorage.getItem(SESSION_KEY)).toBe('tok-123');
  });

  it('signing out while claiming goes idle and consumes the token (R2)', () => {
    const { result, rerender } = landAndSignIn();
    authState.user = null;
    rerender();
    expect(result.current.bannerState).toBe('idle');
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('a sign-in without an invitation link stays idle', () => {
    authState.user = { uid: 'u-1' };
    const { result } = renderLanding();
    expect(result.current.bannerState).toBe('idle');
  });

  it('authEdge: only pre_auth moves to claiming, and only claiming drops to idle', () => {
    expect(authEdge({ kind: 'pre_auth' }, true)).toEqual({ kind: 'claiming' });
    expect(authEdge({ kind: 'claiming' }, false)).toEqual({ kind: 'idle' });
    expect(authEdge({ kind: 'pre_auth' }, false)).toBeNull();
    expect(authEdge({ kind: 'claiming' }, true)).toBeNull();
    expect(authEdge({ kind: 'failed', settled: null }, true)).toBeNull();
    expect(authEdge({ kind: 'failed', settled: null }, false)).toBeNull();
    expect(authEdge({ kind: 'claimed', projectNames: ['A'] }, false)).toBeNull();
  });
});

describe('useInvitationLanding — the claim settles (v0.36.2)', () => {
  it('no rows → failed with the settlement, consuming the token', () => {
    const { result } = landAndSignIn();
    dispatchSettled({ outcome: 'none', email: 'ada@example.com' });
    expect(result.current.bannerState).toBe('failed');
    expect(result.current.settled).toEqual({ outcome: 'none', email: 'ada@example.com' });
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('a refusal → failed with its code', () => {
    const { result } = landAndSignIn();
    dispatchSettled({ outcome: 'error', code: 'functions/unavailable' });
    expect(result.current.bannerState).toBe('failed');
    expect(result.current.settled).toEqual({ outcome: 'error', code: 'functions/unavailable' });
  });

  it('a settlement that arrives while still pre_auth is kept, and the sign-in that follows does not overwrite it', () => {
    // setUser only schedules a render, so the claim's answer can reach the hook before the user does.
    sessionStorage.setItem(SESSION_KEY, 'tok-123');
    const { result, rerender } = renderLanding();
    expect(result.current.bannerState).toBe('pre_auth');

    dispatchSettled({ outcome: 'none', email: null });
    expect(result.current.bannerState).toBe('failed');

    authState.user = { uid: 'u-1' };
    rerender();
    expect(result.current.bannerState).toBe('failed');
    expect(result.current.settled).toEqual({ outcome: 'none', email: null });
  });

  it('rows that arrive while still pre_auth are kept through the sign-in that follows', () => {
    sessionStorage.setItem(SESSION_KEY, 'tok-123');
    const { result, rerender } = renderLanding();
    dispatchClaim(claimDetail('Alpha'));
    authState.user = { uid: 'u-1' };
    rerender();
    expect(result.current.bannerState).toBe('claimed');
  });

  it('ignores a settlement when this session did not arrive through an invitation link (R1)', () => {
    authState.user = { uid: 'u-1' };
    const { result } = renderLanding();
    dispatchSettled({ outcome: 'none', email: 'ada@example.com' });
    dispatchSettled({ outcome: 'error', code: 'functions/internal' });
    expect(result.current.bannerState).toBe('idle');

    // The listener is live: the same settlement is honoured once this session holds a token.
    sessionStorage.setItem(SESSION_KEY, 'tok-123');
    dispatchSettled({ outcome: 'none', email: 'ada@example.com' });
    expect(result.current.bannerState).toBe('failed');
  });

  it('ignores a settlement with no detail', () => {
    const { result } = landAndSignIn();
    dispatchSettled(null);
    expect(result.current.bannerState).toBe('claiming');
    expect(sessionStorage.getItem(SESSION_KEY)).toBe('tok-123');
  });
});

describe('useInvitationLanding — rows for this app and for others (v0.36.2)', () => {
  it("rows for 'ganttapp' → claimed with their names; other apps' rows are left out", () => {
    const { result } = landAndSignIn();
    dispatchClaim(rows(['spertahp', 'Vendor choice'], ['ganttapp', 'Apollo'], ['ganttapp', 'Gemini']));
    expect(result.current.bannerState).toBe('claimed');
    expect(result.current.claimedProjectNames).toEqual(['Apollo', 'Gemini']);
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('only another app\'s rows → claimed_elsewhere, its name from the email\'s app names, consuming the token', () => {
    const { result } = landAndSignIn();
    dispatchClaim(rows(['spertstorymap', 'Roadmap']));
    expect(result.current.bannerState).toBe('claimed_elsewhere');
    expect(result.current.claimedElsewhereApps).toEqual(['SPERT Story Map']);
    expect(result.current.claimedProjectNames).toEqual([]);
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('several other apps are de-duplicated in claim order', () => {
    const { result } = landAndSignIn();
    dispatchClaim(rows(['myscrumbudget', 'A'], ['spertahp', 'B'], ['myscrumbudget', 'C']));
    expect(result.current.claimedElsewhereApps).toEqual(['MyScrumBudget', 'SPERT AHP']);
  });

  it('rows without the token are ignored (R1: GanttApp gates success too)', () => {
    authState.user = { uid: 'u-1' };
    const { result } = renderLanding();
    dispatchClaim(rows(['spertstorymap', 'Roadmap']));
    expect(result.current.bannerState).toBe('idle');
  });

  it("fileClaimedRows: a row for 'ganttapp' is claimed; a row carrying any other id is another app's", () => {
    expect(fileClaimedRows(rows(['ganttapp', 'Apollo']).claimed)).toEqual({ kind: 'claimed', projectNames: ['Apollo'] });
    expect(fileClaimedRows(rows(['spertgantt', 'Apollo']).claimed)).toEqual({
      kind: 'claimed_elsewhere',
      apps: ['spertgantt'],
    });
    expect(fileClaimedRows([])).toBeNull();
  });

  it('R9: a blank or missing name is "Untitled", never dropped', () => {
    expect(fileClaimedRows(rows(['ganttapp', ''], ['ganttapp', undefined], ['ganttapp', '  ']).claimed)).toEqual({
      kind: 'claimed',
      projectNames: ['Untitled', 'Untitled', 'Untitled'],
    });
    const { result } = landAndSignIn();
    dispatchClaim(claimDetail(''));
    expect(result.current.bannerState).toBe('claimed');
    expect(result.current.claimedProjectNames).toEqual(['Untitled']);
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });
});

describe('useInvitationLanding — the 30-second last resort (v0.36.2)', () => {
  it('runs from claiming: with no answer in 30 seconds it fails with no settlement, consuming the token', () => {
    vi.useFakeTimers();
    // Time spent before signing in does not count.
    sessionStorage.setItem(SESSION_KEY, 'tok-123');
    const { result, rerender } = renderLanding();
    act(() => {
      vi.advanceTimersByTime(45_000);
    });
    expect(result.current.bannerState).toBe('pre_auth');

    authState.user = { uid: 'u-1' };
    rerender();
    expect(result.current.bannerState).toBe('claiming');

    act(() => {
      vi.advanceTimersByTime(29_999);
    });
    expect(result.current.bannerState).toBe('claiming');
    expect(sessionStorage.getItem(SESSION_KEY)).toBe('tok-123');

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.bannerState).toBe('failed');
    expect(result.current.settled).toBeNull();
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('an answer before 30 seconds clears the timer', () => {
    vi.useFakeTimers();
    const { result } = landAndSignIn();
    dispatchSettled({ outcome: 'none', email: null });
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(result.current.bannerState).toBe('failed');
    expect(result.current.settled).toEqual({ outcome: 'none', email: null });
  });

  it('dismissing the failed banner returns to idle', () => {
    const { result } = landAndSignIn();
    dispatchSettled({ outcome: 'error', code: 'functions/internal' });
    act(() => result.current.dismiss());
    expect(result.current.bannerState).toBe('idle');
    expect(result.current.settled).toBeNull();
  });
});
