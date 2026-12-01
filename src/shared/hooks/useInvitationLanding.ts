// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

/**
 * useInvitationLanding — drives the InvitationBanner state machine (six states since v0.36.2, WI-3):
 *
 *   idle               → no invitation activity (banner hidden)
 *   pre_auth           → ?invite= detected (or the sessionStorage token survives a reload); not signed in yet
 *   claiming           → signed in; AuthContext has asked the server to claim
 *   claimed            → rows for this app ("You've been added to: …")
 *   claimed_elsewhere  → rows, none for this app (accepted in another SPERT app)
 *   failed             → no rows, refused, or no answer within 30 s; `settled` says which (null: the timer)
 *
 * How the answer reaches this hook: AuthContext's setUserAndClaim calls setUser, then the claim
 * (src/lib/claimPendingInvitations.ts). setUser only schedules a render, so the claim's answer, one of two window
 * events, can arrive while this hook still sees no user and is still `pre_auth`. So the failure gate is the invite
 * key, never the state, and only `pre_auth` moves to `claiming`, so a settled outcome is never overwritten by
 * sign-in.
 *
 * Every outcome, success included, needs the invite key (LESSONS-LEARNED §27, kept by WI-3 ruling R1): a sign-in
 * without the link sees no banner. Every outcome consumes the key before its setState (§59), as do the timer,
 * sign-out during `claiming` (R2) and dismiss().
 *
 * Pages Router app — URL access uses window.location / history.replaceState
 * (identical to the Vite SPA / AHP pattern). Do NOT use useSearchParams
 * from next/navigation: that's App Router only and would force a <Suspense>
 * boundary at every consumer (LESSONS-LEARNED §14 does not apply here).
 *
 * Required by the consumer (InvitationBanner): pass live values from
 * useAppData() so Effect 2's cloud-flip decision is gated on a trustworthy
 * local-project count (LESSONS-LEARNED §28).
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useStorage } from '../../context/StorageContext';
import { INVITATIONS_ENABLED } from '../../lib/feature-flags';
import {
  isFirebaseAvailable,
  type ClaimedInvitation,
  type InviteClaimSettledDetail,
} from '../../lib/firebase';
import { INVITE_CLAIM_SETTLED_EVENT } from '../../lib/invite-claim-event';
import { THIS_APP_ID, UNTITLED, appDisplayName } from '../../lib/claim-wording';

export type InvitationBannerState =
  | 'idle'
  | 'pre_auth'
  | 'claiming'
  | 'claimed'
  | 'claimed_elsewhere'
  | 'failed';

export type InvitationLanding =
  | { kind: 'idle' }
  | { kind: 'pre_auth' }
  | { kind: 'claiming' }
  | { kind: 'claimed'; projectNames: string[] }
  | { kind: 'claimed_elsewhere'; apps: string[] }
  | { kind: 'failed'; settled: InviteClaimSettledDetail | null };

const SESSION_KEY = 'ganttapp_pending_invite_token';
const GRACE_TIMEOUT_MS = 30_000;

export interface UseInvitationLandingOptions {
  /** From useAppData().data.projects.length — required for the F1 gate. */
  localProjectCount: number;
  /** From useAppData().loading — Effect 2 waits for false before deciding. */
  appDataLoading: boolean;
}

export interface UseInvitationLandingReturn {
  bannerState: InvitationBannerState;
  /** `claimed`: this app's claimed projects, a blank name shown as "Untitled" (R9). Otherwise empty. */
  claimedProjectNames: string[];
  /** `claimed_elsewhere`: the other apps' names, de-duplicated in claim order. Otherwise empty. */
  claimedElsewhereApps: string[];
  /** `failed`: the claim's settlement, or null when the 30 s timer fired. Otherwise null. */
  settled: InviteClaimSettledDetail | null;
  dismiss: () => void;
}

/**
 * Files a `spert:models-changed` answer. The server claims every SPERT app's pending invitations for the address and
 * returns them all, so the rows are filed on the callable's appId (`THIS_APP_ID`, 'ganttapp'). Any row for this app
 * is `claimed`, a blank or missing name showing as "Untitled" (WI-3 ruling R9); otherwise `claimed_elsewhere`, its
 * apps de-duplicated in claim order. `null` for no rows at all.
 */
export function fileClaimedRows(
  rows: readonly Partial<ClaimedInvitation>[],
): Extract<InvitationLanding, { kind: 'claimed' | 'claimed_elsewhere' }> | null {
  if (rows.length === 0) return null;
  const mine = rows.filter((r) => r.appId === THIS_APP_ID);
  if (mine.length > 0) {
    return {
      kind: 'claimed',
      projectNames: mine.map((r) => (typeof r.modelName === 'string' && r.modelName.trim() ? r.modelName : UNTITLED)),
    };
  }
  return { kind: 'claimed_elsewhere', apps: Array.from(new Set(rows.map((r) => appDisplayName(String(r.appId))))) };
}

/**
 * The sign-in edges: `pre_auth` → `claiming` when a user is signed in; `claiming` → `idle` when the user signs out
 * (WI-3 ruling R2). Anything else stays, so a settlement that arrived while still `pre_auth` is never overwritten.
 */
export function authEdge(landing: InvitationLanding, signedIn: boolean): InvitationLanding | null {
  if (landing.kind === 'pre_auth' && signedIn) return { kind: 'claiming' };
  if (landing.kind === 'claiming' && !signedIn) return { kind: 'idle' };
  return null;
}

function initialLanding(): InvitationLanding {
  if (!INVITATIONS_ENABLED) return { kind: 'idle' };
  if (typeof window === 'undefined') return { kind: 'idle' };
  const hasInviteParam = new URL(window.location.href).searchParams.has('invite');
  if (hasInviteParam) return { kind: 'pre_auth' };
  if (sessionStorage.getItem(SESSION_KEY)) return { kind: 'pre_auth' };
  return { kind: 'idle' };
}

export function useInvitationLanding(opts: UseInvitationLandingOptions): UseInvitationLandingReturn {
  const { localProjectCount, appDataLoading } = opts;
  const { switchMode } = useStorage();
  const { user } = useAuth();
  // Lazy initializer derives the initial banner state from URL + sessionStorage
  // synchronously on first render. Writing to sessionStorage and stripping the
  // URL are side effects and stay in Effect 1 below; only the read happens
  // here. Pages Router has no SSR justification for setState-in-effect, so the
  // React 19 lint rule is honored without an eslint-disable. LESSONS-LEARNED §66.
  // (ThemeProvider renders nothing until it mounts, so this first render is a
  // client render, never a hydration: there is no server HTML to differ from.)
  const [landing, setLanding] = useState<InvitationLanding>(initialLanding);
  const initialized = useRef(false);
  const cloudFlipAttempted = useRef(false);

  // The sign-in edges, applied during render (React's "storing information from previous renders" pattern), so no
  // effect sets state: the condition is false again once the new state is in, and this settles in one extra render.
  // Sign-out during `claiming` consumes the key (R2), which is idempotent under StrictMode's double render.
  const edge = INVITATIONS_ENABLED ? authEdge(landing, user !== null) : null;
  if (edge !== null) {
    if (edge.kind === 'idle') sessionStorage.removeItem(SESSION_KEY);
    setLanding(edge);
  }

  // Effect 1 — side effects only: persist the invite token to sessionStorage
  // and strip ?invite= from the URL. State was already derived above.
  // ⚠️ Under `next dev`, Next's own post-hydration router.replace can put
  // ?invite= back after this strip (measured 2026-12-01, v0.36.2's pre-flight;
  // production stripped it 2 of 2 times). A reload then captures the token
  // again. Recorded, not fixed.
  useEffect(() => {
    if (!INVITATIONS_ENABLED) return;
    if (initialized.current) return;
    initialized.current = true;
    if (typeof window === 'undefined') return;

    const url = new URL(window.location.href);
    const inviteToken = url.searchParams.get('invite');
    if (!inviteToken) return;
    sessionStorage.setItem(SESSION_KEY, inviteToken);
    url.searchParams.delete('invite');
    window.history.replaceState(null, '', url.toString());
  }, []);

  // Effect 2 — cloud auto-flip with local-project gate. Unconditional flip
  // would wipe local projects (LESSONS-LEARNED §28). Wait for AppData to
  // settle before reading the count, then only flip when the user has zero
  // local projects. Otherwise, preserve their mode and let the standard
  // upload-prompt flow handle migration on sign-in.
  // ⚠️ Known, not fixed here (WI-3 plan §8): an invitee lands signed out, so
  // this runs before sign-in, switchMode refuses ("You must sign in before
  // switching to cloud storage", logged as a console error), and the ref
  // blocks a retry. They stay in local mode; the claimed banner says where to
  // look (R13, R16). The `.catch` below is unreachable today, because
  // switchMode catches its own errors and resolves. If switchMode ever
  // rethrows, it would delete the invite key on every signed-out landing.
  useEffect(() => {
    if (!INVITATIONS_ENABLED) return;
    if (landing.kind !== 'pre_auth') return;
    if (cloudFlipAttempted.current) return;
    if (appDataLoading) return;
    if (!isFirebaseAvailable) return;
    if (localProjectCount > 0) return;
    cloudFlipAttempted.current = true;
    void switchMode('cloud').catch((err) => {
      console.warn('[useInvitationLanding] cloud auto-flip failed:', err);
      // Drop the banner back to idle so the user is not stuck in pre_auth
      // when the flip fails (e.g., transient Firestore error). Symmetric
      // with dismiss(): consume SESSION_KEY before transitioning so a
      // reload mid-state cannot rehydrate pre_auth.
      sessionStorage.removeItem(SESSION_KEY);
      setLanding({ kind: 'idle' });
    });
  }, [landing.kind, appDataLoading, localProjectCount, switchMode]);

  // Effect 3 — rows claimed (`spert:models-changed`), with the SESSION_KEY
  // entry-gate. Without the gate, any normal sign-in that returns claimed
  // projects (returning user with pending invitations not from this session)
  // would surface a banner that the user has no context for. LESSONS-LEARNED §27.
  useEffect(() => {
    if (!INVITATIONS_ENABLED) return;
    const handleClaimed = (e: Event) => {
      if (!sessionStorage.getItem(SESSION_KEY)) return;
      const detail = (e as CustomEvent<{ claimed?: Partial<ClaimedInvitation>[] } | null>).detail;
      const filing = fileClaimedRows(detail?.claimed ?? []);
      if (filing === null) return;
      sessionStorage.removeItem(SESSION_KEY);
      setLanding(filing);
    };
    window.addEventListener('spert:models-changed', handleClaimed);
    return () => window.removeEventListener('spert:models-changed', handleClaimed);
  }, []);

  // Effect 4 — no rows, or refused (`spert:invite-claim-settled`): gated on the
  // invite KEY, never on the state, because the answer can arrive while this
  // hook is still `pre_auth` (see the header).
  useEffect(() => {
    if (!INVITATIONS_ENABLED) return;
    const handleSettled = (e: Event) => {
      if (!sessionStorage.getItem(SESSION_KEY)) return;
      const detail = (e as CustomEvent<InviteClaimSettledDetail | null>).detail;
      if (!detail) return;
      sessionStorage.removeItem(SESSION_KEY);
      setLanding({ kind: 'failed', settled: detail });
    };
    window.addEventListener(INVITE_CLAIM_SETTLED_EVENT, handleSettled);
    return () => window.removeEventListener(INVITE_CLAIM_SETTLED_EVENT, handleSettled);
  }, []);

  // Effect 5 — the 30 s last resort, from `claiming` (v0.36.2). Until v0.36.2
  // it ran from `pre_auth`, so it started when the page loaded and a slow
  // sign-in (Microsoft with MFA) lost the banner. It fires only when no answer
  // came, and says so. SESSION_KEY is consumed BEFORE setState so a reload
  // while the timer is pending cannot rehydrate pre_auth on the next mount.
  // LESSONS-LEARNED §59. A settlement leaves `claiming`, and this effect's
  // cleanup clears the timeout.
  useEffect(() => {
    if (!INVITATIONS_ENABLED) return;
    if (landing.kind !== 'claiming') return;
    const t = setTimeout(() => {
      sessionStorage.removeItem(SESSION_KEY);
      setLanding({ kind: 'failed', settled: null });
    }, GRACE_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [landing.kind]);

  const dismiss = useCallback(() => {
    sessionStorage.removeItem(SESSION_KEY);
    setLanding({ kind: 'idle' });
  }, []);

  return {
    bannerState: landing.kind,
    claimedProjectNames: landing.kind === 'claimed' ? landing.projectNames : [],
    claimedElsewhereApps: landing.kind === 'claimed_elsewhere' ? landing.apps : [],
    settled: landing.kind === 'failed' ? landing.settled : null,
    dismiss,
  };
}
