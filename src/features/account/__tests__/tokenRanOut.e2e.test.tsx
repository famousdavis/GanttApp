// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// What waits for a save, on the page, when that save was made with the sign-in token run out (v0.40.1): a sign-out, a
// move, an accepted invitation's reload. In v0.40.0 the save never answered, so none of them could finish as it should.
// The real providers, page data, cloud service, session and move over the in-memory cloud.

import { act, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../../../test/account/fakeCloud')).cloud.firestore);
vi.mock('firebase/auth', async () => (await import('../../../test/account/fakeCloud')).cloud.firebaseAuth);
vi.mock('../../../lib/firebase', async () => {
  const { cloud } = await import('../../../test/account/fakeCloud');
  return {
    get db() { return cloud.db; },
    get auth() { return cloud.auth; },
    isFirebaseAvailable: true,
    replaceFirestore: () => cloud.replace(),
    getClaimPendingInvitations: () => null,
    getRevokeInvite: () => null,
    getResendInvite: () => null,
  };
});

import { cloud } from '../../../test/account/fakeCloud';
import { movedPaths, names, open, rename, seed, settle, signIn } from '../../../test/account/accountPage';
import { getSaveNotice } from '../../../shared/storage/save-notice';
import { answerUnsent, signOutByChoice } from '../lib/controller';
import { getAccountState, moveTicked } from '../lib/phase';
import { getSession } from '../lib/sessionStore';
import { heldFor } from '../lib/holds';

const NETWORK = { place: 'cloud', message: 'Network error. Please check your connection and try again.' };
const nameOf = (id: string) => cloud.data(`ganttapp_projects/${id}`)?.name;

/** Signed in, with an edit whose save has met the token run out. */
async function editWithNoToken() {
  await open();
  await signIn('ann');
  await settle(250);
  cloud.ctl.tokenFails = 'auth/network-request-failed';
  await rename('a1', 'Unsent');
  await settle(250);
}
async function comeBack() {
  cloud.ctl.tokenFails = null;
  await act(async () => { window.dispatchEvent(new Event('online')); });
  await settle(20);
}

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  seed();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('a save with the sign-in token run out', () => {
  it('is reported at the top of the page, and the report goes when it lands', async () => {
    await editWithNoToken();
    expect(getSaveNotice()).toEqual(NETWORK);
    await comeBack();
    expect(nameOf('a1')).toBe('Unsent');
    expect(getSaveNotice()).toBeNull();
  });

  it('a sign-out asks about it at once, and what is kept is kept', async () => {
    await editWithNoToken();
    const asked = Date.now();
    await act(async () => { await signOutByChoice(); });
    expect(Date.now() - asked).toBeLessThan(2500); // not after the 5 s a sign-out gives a save with no answer
    expect(getSession().unsent).toEqual({ canKeep: true, room: null });
    await act(async () => { await answerUnsent('keep'); });
    await settle(20);
    expect(getSession().status).toBe('signedOut');
    expect(heldFor('ann').map((x) => x.held.name)).toEqual(['Unsent']);
    expect(getSaveNotice()).toBeNull();
  });

  it('a session that ends while it runs again shows nothing of it on the signed-out page', async () => {
    await open();
    await signIn('ann');
    await settle(250);
    cloud.ctl.failCommits = 'unavailable';
    await rename('a1', 'Unsent'); // its transaction fails, and waits about a second to run again
    await settle(250);
    await act(async () => { cloud.report(null); }); // signed out in another tab
    await settle(1800);
    expect(getSession()).toMatchObject({ status: 'signedOut', notice: { kind: 'elsewhere', held: true, lost: false } });
    expect(heldFor('ann').map((x) => x.held.name)).toEqual(['Unsent']);
    expect(getSaveNotice()).toBeNull();
    expect(names()).toEqual(['Browser one', 'Browser two']);
  });

  it('the server ends the sign-in while the edit waits: the person is told it was kept', async () => {
    await editWithNoToken();
    cloud.auth.currentUser = null; // the SDK lets go of the person first,
    await comeBack(); //              a save is due meanwhile,
    await act(async () => { cloud.report(null); }); // and only then is the app told
    await settle(50);
    expect(getSession()).toMatchObject({ status: 'signedOut', notice: { kind: 'elsewhere', held: true, lost: false } });
    expect(heldFor('ann').map((x) => x.held.name)).toEqual(['Unsent']);
  });

  it('the server ends the sign-in, and refuses the save before the app is told: the same', async () => {
    await open();
    await signIn('ann');
    await settle(250);
    cloud.ctl.beforeTransactionCommit = () => {
      cloud.auth.currentUser = null;
      throw Object.assign(new Error('x'), { code: 'auth/user-token-expired' });
    };
    await rename('a1', 'Unsent');
    await settle(250);
    await act(async () => { cloud.report(null); });
    await settle(50);
    expect(getSession()).toMatchObject({ status: 'signedOut', notice: { kind: 'elsewhere', held: true, lost: false } });
    expect(heldFor('ann').map((x) => x.held.name)).toEqual(['Unsent']);
  });

  it('a move begins and finishes, and neither it nor the edit loses the other\'s work', async () => {
    await editWithNoToken();
    await act(async () => { void moveTicked('ann', ['b1']); });
    await settle(300);
    expect(movedPaths()).toHaveLength(1); // in v0.40.0 the move gave up after 10 s
    expect(nameOf('a1')).toBe('Account one');
    await comeBack();
    for (let i = 0; i < 40 && !getAccountState().offer.result; i++) await settle(50);
    expect(getAccountState().offer.result).toEqual({ moved: ['Browser one'], failed: [], prefsLeft: 0 });
    expect(nameOf('a1')).toBe('Unsent');
    expect(movedPaths()).toHaveLength(1);
    expect(names()).toEqual(['Unsent', 'Browser one']);
  });

  it('an accepted invitation\'s project appears once the edit has landed, and the edit stays', async () => {
    await editWithNoToken();
    cloud.seedProject('a2', 'Shared with ann', 'bob', 0, [], { ann: 'editor' });
    await act(async () => {
      window.dispatchEvent(new CustomEvent('spert:models-changed', { detail: { claimed: [{ appId: 'ganttapp' }] } }));
    });
    await settle(300);
    expect(names()).toEqual(['Unsent']); // it waits: a list read now would lack the edit
    await comeBack();
    for (let i = 0; i < 40 && names().length < 2; i++) await settle(50);
    expect(names().sort()).toEqual(['Shared with ann', 'Unsent']);
    expect(nameOf('a1')).toBe('Unsent');
  });
});
