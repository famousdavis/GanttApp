// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// src/lib/firebase for the account tests (v0.40.0), over the in-memory cloud:
//   vi.mock('<path>/lib/firebase', async () => (await import('<path>/test/account/firebaseModule')).firebaseModule);

import { cloud } from './fakeCloud';

type Claim = { modelId: string; modelName: string; appId: string };
/** The claim callable's answer. Null: the app has none, so nothing is claimed and nothing is said. */
export const claims = { answer: null as (() => Promise<Claim[]>) | null };

export const firebaseModule = {
  get db() { return cloud.db; },
  get auth() { return cloud.auth; },
  isFirebaseAvailable: true,
  replaceFirestore: () => cloud.replace(),
  getClaimPendingInvitations: () => {
    const { answer } = claims;
    return answer && (async () => ({ data: { claimed: await answer() } }));
  },
  getSendInvitationEmail: () => null,
  getRevokeInvite: () => null,
  getResendInvite: () => null,
};
