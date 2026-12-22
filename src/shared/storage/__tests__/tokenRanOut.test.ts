// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// A save made while the sign-in token has run out and cannot be renewed (v0.40.1): offline, or just after a laptop
// wakes. In v0.40.0 it never answered, so nothing more was saved in that tab, even back online, and the person was told
// nothing. The real cloud service over the in-memory cloud, whose transactions answer as the SDK's do
// (src/test/fakeRunTransaction.ts).

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../../../test/account/fakeCloud')).cloud.firestore);
vi.mock('../../../lib/firebase', async () => {
  const { cloud } = await import('../../../test/account/fakeCloud');
  return { get auth() { return cloud.auth; }, get db() { return cloud.db; }, getRevokeInvite: () => null, getResendInvite: () => null };
});

import { cloud, fakeUser } from '../../../test/account/fakeCloud';
import { hasUnsent } from '../../../test/account/unsent';
import { FirestoreGanttStorageServiceImpl, isRetryableSaveError } from '../firestore-gantt-storage-service';
import { ProjectNotSavedError } from '../cloud-not-saved';
import { leaveRefusalReason } from '../firestore-sharing';
import type { AppData } from '../../types/app';

const NO_TOKEN = 'auth/network-request-failed';
const NETWORK = 'Network error. Please check your connection and try again.';
const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const DEBOUNCED = 200;

let service: FirestoreGanttStorageServiceImpl;
let told: (string | null)[];
let page: AppData;

const nameOf = (id = 'a1') => cloud.data(`ganttapp_projects/${id}`)?.name;
const releaseName = () => cloud.data('ganttapp_projects/a1/releases/x1')?.name;
const landed = (path: string) => cloud.writes.filter((w) => w.path === path).length;
function rename(to: string, id = 'a1') {
  page = { ...page, projects: page.projects.map((p) => (p.id === id ? { ...p, name: to } : p)) };
  return service.saveAppData(page);
}
function renameRelease(to: string) {
  page = { ...page, releases: page.releases.map((r) => (r.id === 'x1' ? { ...r, name: to } : r)) };
  return service.saveAppData(page);
}
function goOffline() {
  cloud.ctl.online = false;
  cloud.ctl.tokenFails = NO_TOKEN;
}
/** The network is back, and with it the token server. The browser says so only when `tell`. */
function comeBack({ tell }: { tell: boolean }) {
  cloud.ctl.online = true;
  cloud.ctl.tokenFails = null;
  if (tell) window.dispatchEvent(new Event('online'));
}
/** What `work` came to, or 'no answer' so far. */
async function answerOf(work: Promise<unknown>): Promise<unknown> {
  return Promise.race([work.then(() => 'done', (e: unknown) => e), pass(0).then(() => 'no answer')]);
}

beforeEach(async () => {
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0.5); // the middle of each of the transaction's waits
  vi.spyOn(console, 'error').mockImplementation(() => {});
  cloud.reset();
  cloud.auth.currentUser = fakeUser('ann');
  cloud.seedProject('a1', 'Alpha', 'ann', 0, [{ id: 'x1', name: 'x1' }], { cat: 'editor' });
  cloud.seedProject('s1', 'Shared', 'bob', 1, [], { ann: 'editor' });
  told = [];
  service = new FirestoreGanttStorageServiceImpl(cloud.db as never, 'ann', (m) => told.push(m));
  page = (await service.loadAppData())!;
});
afterEach(() => {
  service.dispose();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('an edit made with the token run out', () => {
  // A project's name is read, then written; an owned project's release is only written.
  it.each([
    ['a project\'s name', rename, nameOf],
    ['a release', renameRelease, releaseName],
  ])('%s: is reported, kept, and saved when the browser is online again', async (_what, edit, stored) => {
    goOffline();
    await edit('Offline');
    await pass(DEBOUNCED);
    expect(told).toEqual([NETWORK]);
    expect(hasUnsent(service)).toBe(true);
    comeBack({ tell: true });
    await pass(0);
    expect(stored()).toBe('Offline');
    expect(told[told.length - 1]).toBeNull();
    expect(hasUnsent(service)).toBe(false);
  });

  it.each([
    ['a project\'s name', rename, nameOf],
    ['a release', renameRelease, releaseName],
  ])('%s: is saved by the retry alone, when nothing says the network is back', async (_what, edit, stored) => {
    goOffline();
    await edit('Offline');
    await pass(DEBOUNCED);
    comeBack({ tell: false });
    await pass(1999);
    expect(stored()).not.toBe('Offline');
    await pass(1);
    expect(stored()).toBe('Offline');
    expect(told[told.length - 1]).toBeNull();
  });

  it('two during the outage: the newest lands, once, and so does the next one online', async () => {
    goOffline();
    await rename('First');
    await pass(DEBOUNCED + 500);
    await rename('Second');
    await pass(20_000);
    expect(cloud.writes).toEqual([]);
    comeBack({ tell: true });
    await pass(60_000);
    expect(nameOf()).toBe('Second');
    expect(landed('ganttapp_projects/a1')).toBe(1);
    await rename('Later');
    await pass(DEBOUNCED);
    expect(nameOf()).toBe('Later');
  });

  it('is told again at each failure until it lands, and cleared then', async () => {
    goOffline();
    await rename('Offline');
    await pass(DEBOUNCED + 2000 + 4000);
    expect(told).toEqual([NETWORK, NETWORK, NETWORK]);
    comeBack({ tell: false });
    await pass(8000);
    expect(told).toEqual([NETWORK, NETWORK, NETWORK, null]);
  });

  it('lets everything that waits for it go on', async () => {
    goOffline();
    await rename('Offline');
    await pass(DEBOUNCED);
    // A sign-out's flush, long before its bound; a move's wait for the saves.
    expect(await answerOf(service.flush(5000))).toBe('done');
    expect(await answerOf(service.beginMove(10_000))).toBe('done');
    service.finishMove();
    const settled = service.whenSettled(); // a claim's reload: only once the change is in the account
    expect(await answerOf(settled)).toBe('no answer');
    comeBack({ tell: true });
    await pass(DEBOUNCED);
    expect(await answerOf(settled)).toBe('done');
    expect(nameOf()).toBe('Offline');
  });
});

describe('a snapshot under a project whose first save is in this state', () => {
  it('is written once the project itself is in the account', async () => {
    cloud.ctl.tokenFails = NO_TOKEN; // the project's own batch gets through, the transaction after it does not
    page = { ...page, projects: [...page.projects, { id: 'n1', name: 'New', owner: 'ann' }] };
    await service.saveAppData(page);
    const snapshot = { id: 'sn', projectId: 'n1', name: 'Snap', timestamp: '2026-01-01T00:00:00.000Z', releases: [] };
    const added = service.addSnapshot(snapshot);
    await pass(DEBOUNCED);
    expect(await answerOf(added)).toBe('done');
    expect(cloud.data('ganttapp_projects/n1/snapshots/sn')?.name).toBe('Snap');
  });
});

describe('a Leave with the token run out', () => {
  it('is refused in words, and saving goes on afterwards', async () => {
    goOffline();
    const refused = await answerOf(service.leaveProject('s1'));
    expect(leaveRefusalReason(refused)).toBe('the server could not be reached');
    comeBack({ tell: true });
    await rename('After');
    await pass(DEBOUNCED);
    expect(nameOf()).toBe('After');
    expect(await answerOf(service.leaveProject('s1'))).toBe('done');
    expect(cloud.data('ganttapp_projects/s1')!.members).toEqual({ bob: 'owner' });
  });

  it('asked for while a save is in this state: the save is answered, the Leave refused, and the edit lands', async () => {
    goOffline();
    await rename('Before');
    await pass(DEBOUNCED);
    const refused = await answerOf(service.leaveProject('s1'));
    expect(leaveRefusalReason(refused)).toBe('the server could not be reached');
    comeBack({ tell: false });
    await pass(DEBOUNCED); // the queue goes by itself once the Leave is over
    expect(nameOf()).toBe('Before');
  });
});

describe('a member removal with the token run out', () => {
  it('is refused, changes nothing, and saving goes on afterwards', async () => {
    goOffline();
    expect(await answerOf(service.removeCollaborator('a1', 'cat'))).toMatchObject({ code: NO_TOKEN });
    comeBack({ tell: true });
    expect(cloud.data('ganttapp_projects/a1')!.members).toEqual({ ann: 'owner', cat: 'editor' });
    await rename('After');
    await pass(DEBOUNCED);
    expect(nameOf()).toBe('After');
  });
});

describe('contention with a collaborator', () => {
  it('still lands both changes, and shows no message', async () => {
    let meanwhile = 2;
    cloud.ctl.beforeTransactionCommit = () => {
      if (meanwhile-- <= 0) return;
      const path = 'ganttapp_projects/a1';
      cloud.docs.set(path, { ...cloud.data(path), members: { ann: 'owner', cat: 'editor', [`dan${meanwhile}`]: 'viewer' } });
    };
    await rename('Mine');
    await pass(DEBOUNCED + 1000 + 1500); // two more runs, after the SDK's waits
    expect(nameOf()).toBe('Mine');
    expect(cloud.data('ganttapp_projects/a1')!.members).toEqual({ ann: 'owner', cat: 'editor', dan0: 'viewer' });
    expect(told).toEqual([null]);
  });
});

describe('which failures are tried again by themselves', () => {
  const failure = (code: string) => Object.assign(new Error(code), { code });

  it.each([
    'unavailable', 'unauthenticated', NO_TOKEN, 'auth/too-many-requests', 'auth/internal-error',
    'auth/the-service-is-currently-unavailable.', // the token server's own words, as the SDK makes a code of them
  ])('%s', (code) => expect(isRetryableSaveError(failure(code))).toBe(true));

  it.each(['permission-denied', 'not-found', 'invalid-argument', 'auth/user-token-expired', 'auth/user-disabled'])(
    'not %s', (code) => expect(isRetryableSaveError(failure(code))).toBe(false));

  it('not one with no code', () => expect(isRetryableSaveError(new Error('x'))).toBe(false));

  it('`unauthenticated`: the edit lands by the retry, with no other change made', async () => {
    cloud.ctl.failCommits = 'unauthenticated';
    await rename('Kept');
    await pass(DEBOUNCED + 1000 + 1500 + 2250 + 3375); // the transaction's five runs
    expect(told).toEqual(['Authentication required. Please sign in again.']);
    cloud.ctl.failCommits = null;
    await pass(2000);
    expect(nameOf()).toBe('Kept');
    expect(told[told.length - 1]).toBeNull();
  });
});

describe('the server ends the sign-in: the SDK lets go of the person before it tells the app', () => {
  const unsent = () => service.unsentChanges().projects.map((p) => p.project.name).sort();
  /** The SDK's own order: `currentUser` is null first; the app is told once the browser's storage has answered. */
  const letGo = () => { cloud.auth.currentUser = null; };

  it('a save refused in between is still there for the end of the session to hold', async () => {
    cloud.ctl.beforeTransactionCommit = () => {
      letGo();
      throw Object.assign(new Error('x'), { code: 'auth/user-token-expired' });
    };
    page = { ...page, projects: page.projects.map((p) => (p.id === 's1' ? { ...p, name: 'Shared too' } : p)) };
    await rename('Unsent');
    await pass(DEBOUNCED);
    expect(unsent()).toEqual(['Shared too', 'Unsent']);
    await pass(60_000);
    expect(unsent()).toEqual(['Shared too', 'Unsent']);
    expect(cloud.writes).toEqual([]);
  });

  it('but not once another person is signed in', async () => {
    cloud.ctl.beforeTransactionCommit = () => {
      cloud.auth.currentUser = fakeUser('cat');
      throw Object.assign(new Error('x'), { code: 'auth/user-token-expired' });
    };
    await rename('Unsent');
    await pass(DEBOUNCED);
    expect(unsent()).toEqual([]);
  });

  /** An edit whose save has failed offline: queued, with a retry set. */
  async function queueAnEdit() {
    goOffline();
    await rename('Unsent');
    await pass(DEBOUNCED);
    comeBack({ tell: false });
  }

  it.each([
    ['the retry', async () => { await pass(2000); }],
    ['the browser is online again', async () => { window.dispatchEvent(new Event('online')); await pass(0); }],
    ['a page close, and the page lives on', async () => { window.dispatchEvent(new Event('pagehide')); await pass(0); }],
    ['a newer edit', async () => { await rename('Unsent'); await pass(DEBOUNCED); }],
    ['a flush', async () => { await service.flush(5000); }],
  ])('a save due in between is not started, and its edit stays: %s', async (_what, due) => {
    await queueAnEdit();
    letGo();
    await due();
    expect(unsent()).toEqual(['Unsent']);
    expect(cloud.writes).toEqual([]);
  });

  it('the save queued behind one that is answered in between stays too', async () => {
    let answer: () => void = () => {};
    cloud.ctl.beforeTransactionCommit = () => new Promise<void>((r) => { answer = r; });
    await rename('First');
    await pass(DEBOUNCED);
    await rename('Second');
    await pass(DEBOUNCED);
    letGo();
    answer();
    await pass(60_000);
    expect(unsent()).toEqual(['Second']);
  });

  it('nothing waits for that queue for ever, and nothing goes round on it', async () => {
    await queueAnEdit();
    letGo();
    await pass(2000);
    expect(vi.getTimerCount()).toBe(0);
    expect(await answerOf(service.flush(5000))).toBe('done');
    expect(await answerOf(service.beginMove(10_000))).toBe('done');
    service.finishMove();
    await pass(DEBOUNCED);
    expect(vi.getTimerCount()).toBe(0);
    const settled = service.whenSettled(); // a claim's reload
    expect(await answerOf(settled)).toBe('no answer');
    expect(unsent()).toEqual(['Unsent']);
    service.dispose();
    await expect(settled).resolves.toBe(false);
  });

  it('a new project\'s first save is one of them: its snapshot is refused, not left waiting', async () => {
    page = { ...page, projects: [...page.projects, { id: 'n1', name: 'New', owner: 'ann' }] };
    await service.saveAppData(page);
    letGo();
    const snapshot = { id: 'sn', projectId: 'n1', name: 'Snap', timestamp: '2026-01-01T00:00:00.000Z', releases: [] };
    expect(await answerOf(service.addSnapshot(snapshot))).toBeInstanceOf(ProjectNotSavedError);
    expect(unsent()).toEqual(['New']);
  });

  it('the same person is there after all: the next change sends it', async () => {
    await queueAnEdit();
    letGo();
    await pass(2000);
    cloud.auth.currentUser = fakeUser('ann');
    await renameRelease('Later');
    await pass(DEBOUNCED);
    expect([nameOf(), releaseName()]).toEqual(['Unsent', 'Later']);
  });
});

describe('a session that ends with a save not answered', () => {
  it('leaves no message of it for the next page', async () => {
    let fail: () => void = () => {};
    cloud.ctl.beforeTransactionCommit = () => new Promise<void>((_r, reject) => {
      fail = () => reject(Object.assign(new Error('x'), { code: 'auth/user-token-expired' }));
    });
    await rename('Unsent');
    await pass(DEBOUNCED);
    expect(service.unsentChanges().projects.map((p) => p.project.name)).toEqual(['Unsent']); // there to hold
    service.dispose();
    fail();
    await pass(60_000);
    expect(told).toEqual([]);
  });
});
