// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The invitation claim (v0.36.2, WI-3): which window event each answer settles as, what it logs, and that it never
// throws. AuthProvider's side (when it is called) is in src/context/__tests__/AuthContext.signIn.test.tsx; the hook it
// feeds, in src/shared/hooks/__tests__/invitationClaim.wiring.test.tsx.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { Mock } from 'vitest';
import type { User } from 'firebase/auth';

const h = vi.hoisted(() => ({
  flag: { enabled: true },
  claim: null as Mock | null,
}));

vi.mock('../feature-flags', () => ({
  get INVITATIONS_ENABLED() {
    return h.flag.enabled;
  },
}));
vi.mock('../firebase', () => ({
  getClaimPendingInvitations: () => h.claim,
}));

import { claimPendingInvitationsAndNotify, CLAIM_DOWNGRADED_CODE } from '../claimPendingInvitations';
import { INVITE_CLAIM_SETTLED_EVENT } from '../invite-claim-event';

const MODELS_CHANGED = 'spert:models-changed';

function user(overrides: Partial<User> = {}): User {
  return { uid: 'uid-7f3a9c2e', email: 'ada@example.com', emailVerified: false, ...overrides } as User;
}

function fnErr(code: string) {
  return Object.assign(new Error(`refused for uid-7f3a9c2e (${code})`), { code });
}

const events: { type: string; detail: unknown }[] = [];
const record = (e: Event) => events.push({ type: e.type, detail: (e as CustomEvent).detail });

async function flush() {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

beforeEach(() => {
  events.length = 0;
  h.flag.enabled = true;
  h.claim = null;
  window.addEventListener(MODELS_CHANGED, record);
  window.addEventListener(INVITE_CLAIM_SETTLED_EVENT, record);
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'debug').mockImplementation(() => {});
});

afterEach(() => {
  window.removeEventListener(MODELS_CHANGED, record);
  window.removeEventListener(INVITE_CLAIM_SETTLED_EVENT, record);
  vi.restoreAllMocks();
});

describe('claimPendingInvitationsAndNotify — when it calls', () => {
  it('calls the callable for an unverified email: the server decides, not the client', async () => {
    h.claim = vi.fn().mockResolvedValue({ data: { claimed: [] } });
    claimPendingInvitationsAndNotify(user({ emailVerified: false }));
    expect(h.claim).toHaveBeenCalledTimes(1);
    expect(h.claim).toHaveBeenCalledWith({});
  });

  it('the kill switch still stops it: no call, no event', async () => {
    h.flag.enabled = false;
    h.claim = vi.fn().mockResolvedValue({ data: { claimed: [] } });
    claimPendingInvitationsAndNotify(user());
    await flush();
    expect(h.claim).not.toHaveBeenCalled();
    expect(events).toEqual([]);
  });

  it('with Cloud Functions not initialised (the getter returns null): no call, no event', async () => {
    h.claim = null;
    claimPendingInvitationsAndNotify(user());
    await flush();
    expect(events).toEqual([]);
  });
});

describe('claimPendingInvitationsAndNotify — the answer settles as exactly one event', () => {
  it('rows → spert:models-changed with every app\'s rows, unfiltered and unchanged', async () => {
    const claimed = [
      { appId: 'spertahp', modelId: 'd1', modelName: 'Vendor' },
      { appId: 'ganttapp', modelId: 'p1', modelName: 'Apollo' },
    ];
    h.claim = vi.fn().mockResolvedValue({ data: { claimed } });
    claimPendingInvitationsAndNotify(user());
    await flush();
    expect(events).toEqual([{ type: MODELS_CHANGED, detail: { claimed } }]);
  });

  it('no rows → spert:invite-claim-settled { none, email }', async () => {
    h.claim = vi.fn().mockResolvedValue({ data: { claimed: [] } });
    claimPendingInvitationsAndNotify(user());
    await flush();
    expect(events).toEqual([{ type: INVITE_CLAIM_SETTLED_EVENT, detail: { outcome: 'none', email: 'ada@example.com' } }]);
  });

  it.each([
    ['no email', null],
    ['an empty email', ''],
  ])('no rows with %s settles with email null', async (_label, email) => {
    h.claim = vi.fn().mockResolvedValue({ data: { claimed: [] } });
    claimPendingInvitationsAndNotify(user({ email }));
    await flush();
    expect(events).toEqual([{ type: INVITE_CLAIM_SETTLED_EVENT, detail: { outcome: 'none', email: null } }]);
  });

  it('an answer with no data settles as no rows', async () => {
    h.claim = vi.fn().mockResolvedValue({ data: null });
    claimPendingInvitationsAndNotify(user());
    await flush();
    expect(events).toEqual([{ type: INVITE_CLAIM_SETTLED_EVENT, detail: { outcome: 'none', email: 'ada@example.com' } }]);
  });

  it('a rejection → spert:invite-claim-settled { error, code }', async () => {
    h.claim = vi.fn().mockRejectedValue(fnErr('functions/unavailable'));
    claimPendingInvitationsAndNotify(user());
    await flush();
    expect(events).toEqual([{ type: INVITE_CLAIM_SETTLED_EVENT, detail: { outcome: 'error', code: 'functions/unavailable' } }]);
  });

  it('a rejection with no string code settles with code "unknown"', async () => {
    h.claim = vi.fn().mockRejectedValue(new Error('no code'));
    claimPendingInvitationsAndNotify(user());
    await flush();
    expect(events).toEqual([{ type: INVITE_CLAIM_SETTLED_EVENT, detail: { outcome: 'error', code: 'unknown' } }]);
  });
});

describe('claimPendingInvitationsAndNotify — never throws (R11)', () => {
  it('a callable that throws synchronously is settled as a refusal, not thrown', () => {
    h.claim = vi.fn(() => {
      throw fnErr('functions/internal');
    });
    expect(() => claimPendingInvitationsAndNotify(user())).not.toThrow();
    expect(events).toEqual([{ type: INVITE_CLAIM_SETTLED_EVENT, detail: { outcome: 'error', code: 'functions/internal' } }]);
  });
});

describe('claimPendingInvitationsAndNotify — logging', () => {
  it('logs only the code, at debug, for the one downgraded code', async () => {
    expect(CLAIM_DOWNGRADED_CODE).toBe('functions/failed-precondition');
    h.claim = vi.fn().mockRejectedValue(fnErr('functions/failed-precondition'));
    claimPendingInvitationsAndNotify(user());
    await flush();
    expect(console.debug).toHaveBeenCalledWith('[AuthContext] claimPendingInvitations refused — code:', 'functions/failed-precondition');
    expect(console.error).not.toHaveBeenCalled();
  });

  it('positive control: unauthenticated is logged at error, not debug', async () => {
    h.claim = vi.fn().mockRejectedValue(fnErr('functions/unauthenticated'));
    claimPendingInvitationsAndNotify(user());
    await flush();
    expect(console.error).toHaveBeenCalledWith('[AuthContext] claimPendingInvitations failed — code:', 'functions/unauthenticated');
    expect(console.debug).not.toHaveBeenCalled();
  });

  it('never logs the uid or the error itself (S6)', async () => {
    h.claim = vi.fn().mockRejectedValue(fnErr('functions/internal'));
    claimPendingInvitationsAndNotify(user());
    await flush();
    const logged = JSON.stringify([...vi.mocked(console.error).mock.calls, ...vi.mocked(console.debug).mock.calls]);
    expect(logged).not.toContain('uid-7f3a9c2e');
  });
});
