// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

import type { User } from 'firebase/auth';
import { INVITATIONS_ENABLED } from './feature-flags';
import {
  getClaimPendingInvitations,
  type ClaimPendingInvitationsOutput,
  type InviteClaimSettledDetail,
} from './firebase';
import { INVITE_CLAIM_SETTLED_EVENT } from './invite-claim-event';

/**
 * The ONE rejection code logged at debug rather than error, and it must stay exactly one. The claim callable throws
 * it for a caller whose email is unverified AND whose sign-in provider is not allowlisted. Since landing v2.5.34
 * Microsoft is allowlisted, so it reaches only a Google account that Firebase reports unverified. Widening this to any
 * other code silences the failure channel this module exists to open.
 */
export const CLAIM_DOWNGRADED_CODE = 'functions/failed-precondition';

function dispatch<T>(name: string, detail: T): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<T>(name, { detail }));
}

function settleAnswer(claimed: ClaimPendingInvitationsOutput['claimed'], email: string | null): void {
  if (claimed.length === 0) {
    // No pending row for this address, or every row was expired, pointed at a deleted project, or failed its own
    // transaction: the server answers `[]` for all of them, and also when the token carries no email.
    dispatch<InviteClaimSettledDetail>(INVITE_CLAIM_SETTLED_EVENT, { outcome: 'none', email });
    return;
  }
  // Unchanged since v18.0.0: every app's rows, unfiltered. AppDataContext reloads on it in cloud mode.
  dispatch('spert:models-changed', { claimed });
}

function settleRejection(err: unknown): void {
  const code = (err as { code?: unknown } | null)?.code;
  const known = typeof code === 'string' ? code : 'unknown';
  // v0.22.2 (S6): the error code only, never the error itself or the uid. Devtools and screen shares would otherwise
  // show the user's Firebase identity; the function's own logs carry the uid.
  if (known === CLAIM_DOWNGRADED_CODE) {
    console.debug('[AuthContext] claimPendingInvitations refused — code:', known);
  } else {
    console.error('[AuthContext] claimPendingInvitations failed — code:', known);
  }
  dispatch<InviteClaimSettledDetail>(INVITE_CLAIM_SETTLED_EVENT, { outcome: 'error', code: known });
}

/**
 * Ask the claimPendingInvitations callable to accept every pending invitation for the signed-in address, and report
 * its answer through exactly one window event:
 *
 *   `spert:models-changed`        — one or more rows (detail `{ claimed }`, every app's rows, unfiltered, as before)
 *   `spert:invite-claim-settled`  — no rows (`{ outcome: 'none', email }`) or a refusal (`{ outcome: 'error', code }`)
 *
 * useInvitationLanding turns either into what the InvitationBanner says. Fire and forget: AuthProvider calls it from
 * setUserAndClaim, after the Terms check and right after setUser, and never awaits it. setUser only schedules a
 * render, so an answer can still reach the banner before the user does.
 *
 * Guards: the `INVITATIONS_ENABLED` kill switch, and Cloud Functions not initialised (the getter returns null; no
 * call, nothing dispatched). Nothing else.
 *
 * ⚠️ v0.36.2 (WI-3): the `emailVerified` guard is DELETED. It read `if (!firebaseUser.emailVerified) return;` and
 * claimed to spare "Microsoft personal accounts, unverified Google" a doomed call. But Firebase marks EVERY
 * `microsoft.com` sign-in `emailVerified: false`, work and school accounts included, so the guard stopped every
 * Microsoft user from ever asking the server, which has accepted Microsoft since landing v2.5.34. The server's check
 * is the policy; the client does not decide. Do not re-add a provider or verified check here. (MyScrumBudget v0.38.1,
 * Forecaster v0.54.4, Story Map v0.59.3 and AHP v0.21.3 removed the same line.)
 *
 * Never reads the invitation document: as the invitee, that read hits `email_verified == true` in the rules and would
 * break the same people again.
 *
 * NEVER THROWS SYNCHRONOUSLY. A throw here would escape setUserAndClaim into AuthProvider's terms-check chain. Everything
 * that runs before the callable's promise exists is inside the `try`; a throw there is settled as a refusal, like any
 * other.
 *
 * `.then(onAnswer, onRejection)` rather than `.then().catch()`, so an error thrown while dispatching the answer can
 * never dispatch a second event.
 */
export function claimPendingInvitationsAndNotify(firebaseUser: User): void {
  let call: Promise<{ data: ClaimPendingInvitationsOutput | null | undefined }>;
  try {
    if (!INVITATIONS_ENABLED) return;
    const callable = getClaimPendingInvitations();
    if (!callable) return;
    call = callable({});
  } catch (err) {
    settleRejection(err);
    return;
  }
  void call.then(
    (res) => settleAnswer(res?.data?.claimed ?? [], firebaseUser.email || null),
    settleRejection,
  );
}
