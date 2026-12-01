// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

/**
 * The window event an invitation claim settles with when it claimed nothing: no rows, or a refusal (v0.36.2, WI-3).
 * Its detail is `InviteClaimSettledDetail` (src/lib/firebase.ts). Rows still arrive as `spert:models-changed`,
 * unchanged.
 *
 * ⚠️ Declared here, in a module with no imports, and NOT in src/lib/firebase.ts beside its detail type. 46 test
 * suites mock src/lib/firebase.ts, and reading an export a vi.mock factory does not define throws. A name declared
 * there would break every suite that mounts the landing hook (WI-3 ruling on ERROR-1). The detail type lives there
 * because a type-only import is erased.
 */
export const INVITE_CLAIM_SETTLED_EVENT = 'spert:invite-claim-settled';
