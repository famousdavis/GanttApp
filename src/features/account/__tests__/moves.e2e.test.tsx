// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The move itself, step by step (v0.40.0; T4, T14): what each batch holds, where each step can stop and how the next
// visit goes on from there, two tabs, a browser with no room, and what is and is not carried into the account.

import { act, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../../../test/account/fakeCloud')).cloud.firestore);
vi.mock('firebase/auth', async () => (await import('../../../test/account/fakeCloud')).cloud.firebaseAuth);
vi.mock('../../../lib/firebase', async () => (await import('../../../test/account/firebaseModule')).firebaseModule);

import { cloud, fakeUser } from '../../../test/account/fakeCloud';
import { installFakeLocks, removeFakeLocks } from '../../../test/account/fakeLocks';
import { signedInBefore } from '../../../test/account/newPage';
import {
  BROWSER, live, movedPaths, names, open, release, rename, run, seed, settle, signIn, stored, storedNames, uploadKeys,
} from '../../../test/account/accountPage';
import { REASON_FAILED, REASON_UNREACHABLE } from '../../../lib/spert-account';
import type { AccountRows } from '../../../shared/storage/firestore-gantt-storage-service';
import { QUOTA_MESSAGE } from '../../../shared/storage/local-storage-driver';
import { getSaveNotice } from '../../../shared/storage/save-notice';
import { answerUnsent, signOutByChoice } from '../lib/controller';
import { closeResult, getAccountState, moveTicked } from '../lib/phase';
import { isCounted, listCandidates } from '../lib/candidates';
import { endSession } from '../lib/sessionEnd';
import { getSession } from '../lib/sessionStore';
import { accountService } from '../lib/storageHolder';
import { heldFor, hold } from '../lib/holds';
import { readBrowserItem } from '../lib/browserStore';
import { completeMove, newRecord } from '../lib/move';
import { readMovedLine, readRecord, readSent, recordsFor } from '../lib/records';
import { noRoomText } from '../lib/words';

const PREFIX = 'ganttapp_acct:';
const coded = (code: string) => Object.assign(new Error(code), { code });
const candidates = () => getAccountState().candidates.map((c) => c.name);
const result = () => getAccountState().offer.result;
const setBrowser = (data: object) => localStorage.setItem('ganttAppData', JSON.stringify(data));
const moved = () => movedPaths()[0];
const under = (kind: 'releases' | 'snapshots') => Array.from(cloud.docs.keys()).filter((k) => k.startsWith(`${moved()}/${kind}/`));

/** The next visit: the page opens again, signed in. */
async function nextVisit(uid = 'ann') {
  cloud.auth.currentUser = fakeUser(uid);
  await open();
  await settle(60);
  // Until what an earlier visit left is finished, or has had every chance to be. Counted, not timed.
  const unfinished = () => recordsFor(uid).some(({ record }) => record.state !== 'kept');
  for (let i = 0; i < 40 && unfinished(); i++) await settle(10);
}
async function signedIn(uid = 'ann') {
  signedInBefore();
  await nextVisit(uid);
  await settle(250); // the save each listener's first delivery queues
}

/** Every batch written from now on, as its paths; `failAt` is the number of the first one refused. */
function watchBatches(failAt = Infinity, code = 'unavailable') {
  const batches: string[][] = [];
  const control = { batches, failAt };
  cloud.ctl.beforeWrite = (paths) => {
    if (!paths.some((p) => p.startsWith('ganttapp_projects/') || p.startsWith('ganttapp_settings/'))) return;
    if (batches.length + 1 >= control.failAt) throw coded(code);
    batches.push(paths);
  };
  return control;
}

/** This browser refuses to store under any key that matches. */
function full(matches: (key: string) => boolean) {
  const real = Storage.prototype.setItem;
  return vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function set(this: Storage, k: string, v: string) {
    if (matches(k)) throw new DOMException('full', 'QuotaExceededError');
    real.call(this, k, v);
  });
}

beforeEach(() => {
  seed();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  removeFakeLocks();
  vi.restoreAllMocks();
});

describe('a large project', () => {
  const RELEASES = 460;
  const SNAPS = 25;
  beforeEach(() => {
    setBrowser({
      projects: [{ id: 'big', name: 'Big' }], projectPrefs: { big: { color: 'teal' } },
      releases: Array.from({ length: RELEASES }, (_, i) => release(`r${i}`, 'big')),
    });
    localStorage.setItem('ganttAppSnapshots', JSON.stringify(Array.from({ length: SNAPS }, (_, i) => (
      { id: `s${i}`, projectId: 'big', name: `Snap ${i}`, timestamp: '2026-01-02T00:00:00.000Z', releases: [release('r0', 'big')] }))));
  });
  const SIZES = [1, 450, 10, 20, 5, 1]; // the project; releases; snapshots; its colour

  it('goes in batches the account takes, in the order its rules need, with its releases\' order', async () => {
    await signedIn();
    const { batches } = watchBatches();
    await run(() => moveTicked('ann', ['big']));
    expect(batches.map((b) => b.length)).toEqual(SIZES);
    expect(batches[0]).toEqual([moved()]);
    expect(under('releases')).toHaveLength(RELEASES);
    expect(under('snapshots')).toHaveLength(SNAPS);
    expect(cloud.data(`${moved()}/releases/r459`)).toMatchObject({ order: 459 });
  });

  it.each([1, 2, 3, 4, 5, 6])('stopped at batch %i: the next visit writes the rest, and no batch twice', async (failAt) => {
    await signedIn();
    const first = watchBatches(failAt);
    await run(() => moveTicked('ann', ['big']));
    expect(result()!.failed).toEqual([{ name: 'Big', reason: REASON_UNREACHABLE }]);
    expect(candidates()).toEqual([]); // not offered while it is half there
    // Work in the account since: what was written already is never written again.
    const gone = first.batches.slice(1, 3).map((b) => b[0]);
    gone.forEach((path) => cloud.docs.delete(path));
    const second = watchBatches();
    await nextVisit();
    await settle(100);
    const written = [...first.batches, ...second.batches].filter((b) => !/\/a1|settings/.test(b[0]));
    expect(written.map((b) => b.length)).toEqual(SIZES.slice(0, 5));
    expect(new Set(written.flat()).size).toBe(1 + RELEASES + SNAPS);
    gone.forEach((path) => expect(cloud.data(path)).toBeUndefined());
    expect(movedPaths()).toHaveLength(1);
    expect((cloud.data('ganttapp_settings/ann')!.projectPrefs as object)).toEqual({ [moved().split('/')[1]]: { color: 'teal' } });
    // Finished with no result screen: the copy is gone, and it is counted.
    expect(storedNames()).toEqual([]);
    expect(uploadKeys()).toEqual([]);
    expect(readMovedLine()!.n).toBe(1);
    expect(names()).toEqual(['Account one', 'Big']);
  });

  it('a snapshot changed here since is not sent in the old one\'s place, and the copy stays', async () => {
    await signedIn();
    watchBatches(4);
    await run(() => moveTicked('ann', ['big']));
    const snaps = JSON.parse(localStorage.getItem('ganttAppSnapshots')!);
    snaps[3].name = 'Renamed here';
    localStorage.setItem('ganttAppSnapshots', JSON.stringify(snaps));
    watchBatches();
    await nextVisit();
    expect(under('snapshots')).toHaveLength(SNAPS - 1);
    expect(under('snapshots')).not.toContain(`${moved()}/snapshots/s3`);
    expect(storedNames()).toEqual(['Big']);
    // Inverted in fix round 1 (L-4; contract §7.1 R1: on a mismatch the record is dropped and the item stays, a
    // candidate again). Pinned until then as not offered ("the tombstone's price, R-G11"), which stranded the change.
    // Its content is the account's project, with snapshots here: listed "May already be in your account", not counted.
    expect(getAccountState().candidates).toMatchObject([{ name: 'Big', maybe: true }]);
    expect(getAccountState().candidates.filter(isCounted)).toEqual([]);
    expect(readSent('ann')).toEqual([]);
    expect(readMovedLine()).toBeNull();
  });

  it.each(['a snapshot added', 'a snapshot deleted', 'its colour changed'])(
    'a copy with %s after an interrupted move is a candidate again, not counted (L-4)', async (how) => {
      await signedIn();
      watchBatches(4);
      await run(() => moveTicked('ann', ['big']));
      const snaps = JSON.parse(localStorage.getItem('ganttAppSnapshots')!);
      if (how === 'a snapshot added') snaps.push({ ...snaps[0], id: 'added', name: 'Added here' });
      if (how === 'a snapshot deleted') snaps.pop();
      localStorage.setItem('ganttAppSnapshots', JSON.stringify(snaps));
      if (how === 'its colour changed') {
        const data = JSON.parse(localStorage.getItem('ganttAppData')!);
        setBrowser({ ...data, projectPrefs: { big: { color: 'red' } } });
      }
      watchBatches();
      await nextVisit();
      expect(storedNames()).toEqual(['Big']);
      expect(uploadKeys()).toEqual([]);
      expect(getAccountState().candidates).toMatchObject([{ name: 'Big', maybe: true }]);
      expect(getAccountState().candidates.filter(isCounted)).toEqual([]);
    });

  it('an older tab bringing back a copy the interrupted move took away is still known by its tombstone (G11)', async () => {
    await signedIn();
    const before = localStorage.getItem('ganttAppData')!;
    watchBatches(4);
    await run(() => moveTicked('ann', ['big']));
    watchBatches();
    await nextVisit();
    expect(storedNames()).toEqual([]);
    // Edited in the account since, so the copy's content no longer equals it: only the tombstone can know it.
    cloud.docs.set(moved(), { ...cloud.data(moved())!, name: 'Edited in the account' });
    localStorage.setItem('ganttAppData', before); // an older tab saves its copy, which has no snapshots
    localStorage.setItem('ganttAppSnapshots', '[]');
    await nextVisit();
    expect(storedNames()).toEqual(['Big']);
    expect(candidates()).toEqual([]);
  });
});

describe('a move the account refuses', () => {
  it('at its first write leaves nothing behind, and can be chosen again', async () => {
    await signedIn();
    watchBatches(1, 'permission-denied');
    await run(() => moveTicked('ann', ['b1']));
    expect(result()!.failed).toEqual([{ name: 'Browser one', reason: REASON_FAILED }]);
    expect(uploadKeys()).toEqual([]);
    expect(candidates()).toEqual(['Browser one', 'Browser two']);
    cloud.ctl.beforeWrite = null;
    await run(() => moveTicked('ann', ['b1']));
    expect(result()!.moved).toEqual(['Browser one']);
  });

  it('one that gets no answer ends the run: the rest are not begun, and say the same (R4-09)', async () => {
    await signedIn();
    let tried = 0;
    cloud.ctl.beforeWrite = () => { tried += 1; throw coded('unavailable'); };
    await run(() => moveTicked('ann', ['b1', 'b2']));
    expect(result()!.failed).toEqual(['Browser one', 'Browser two'].map((name) => ({ name, reason: REASON_UNREACHABLE })));
    expect(tried).toBe(1);
    expect(uploadKeys()).toEqual([`${PREFIX}upload:ann:b1`]);
  });

  it('an unfinished one whose project was edited here goes in as it was chosen, and the edited copy stays', async () => {
    await signedIn();
    watchBatches(2);
    await run(() => moveTicked('ann', ['b1']));
    setBrowser({ ...BROWSER, projects: [{ id: 'b1', name: 'Edited since' }, BROWSER.projects[1]] });
    cloud.ctl.beforeWrite = null;
    await nextVisit();
    expect(cloud.data(moved())!.name).toBe('Browser one');
    expect(under('releases')).toHaveLength(1);
    expect(storedNames()).toEqual(['Edited since', 'Browser two']);
    expect(candidates()).toEqual(['Edited since', 'Browser two']);
  });

  it('one that never reached the account, and was edited here, starts over as a new choice', async () => {
    await signedIn();
    watchBatches(1);
    await run(() => moveTicked('ann', ['b1']));
    expect(uploadKeys()).toHaveLength(1);
    setBrowser({ ...BROWSER, projects: [{ id: 'b1', name: 'Edited since' }, BROWSER.projects[1]] });
    cloud.ctl.beforeWrite = null;
    await nextVisit();
    expect(movedPaths()).toEqual([]);
    expect(uploadKeys()).toEqual([]);
    expect(candidates()).toEqual(['Edited since', 'Browser two']);
  });

  it('an unfinished one waits for its own account: no other person is offered it, or finishes it', async () => {
    await signedIn();
    watchBatches(2);
    await run(() => moveTicked('ann', ['b1']));
    cloud.ctl.beforeWrite = null;
    await act(async () => { await signOutByChoice(); });
    await settle(20);
    expect(names()).toEqual(['Browser one', 'Browser two']); // still here, signed out
    await signIn('bob');
    await settle(60);
    expect(candidates()).toEqual(['Browser two']);
    expect(cloud.names('bob')).toEqual([]);
    expect(uploadKeys()).toHaveLength(1);
  });

  it('a session that ends in the middle keeps the record, and lets the account\'s lock go', async () => {
    const locks = installFakeLocks();
    await signedIn();
    let reached = false;
    cloud.ctl.beforeWrite = (paths) => (/\/releases\//.test(paths[0]) ? new Promise(() => { reached = true; }) : undefined);
    const going = moveTicked('ann', ['b1']);
    for (let i = 0; i < 50 && !reached; i++) await settle(5);
    expect(locks.held.has('ganttapp:account:ann')).toBe(true);
    await act(async () => { cloud.report(null); });
    await settle(20);
    await going;
    expect(locks.held.size).toBe(0);
    expect(uploadKeys()).toHaveLength(1);
    expect(readRecord('ann', 'b1')).toMatchObject({ state: 'pending', phase: 1 });
    expect(names()).toEqual(['Browser one', 'Browser two']);
    expect(getAccountState().offer.open).toBe(false);
  });
});

describe('two tabs', () => {
  it('one at a time for an account: a move waits for the other tab\'s', async () => {
    const locks = installFakeLocks();
    await signedIn();
    const release_ = await locks.byAnotherTab('ganttapp:account:ann');
    let done = false;
    await act(async () => { void moveTicked('ann', ['b1']).then(() => { done = true; }); });
    await settle(80);
    expect(movedPaths()).toEqual([]);
    expect(done).toBe(false);
    release_();
    for (let i = 0; i < 100 && !done; i++) await settle(10);
    expect(movedPaths()).toHaveLength(1);
  });

  describe.each([['Web Locks', true], ['no Web Locks', false]] as const)('with %s', (_n, withLocks) => {
    it('a copy whose result screen is open in another tab is left to it, and taken once that has gone', async () => {
      const locks = withLocks ? installFakeLocks() : null;
      await signedIn();
      await run(() => moveTicked('ann', ['b1']));
      const record = localStorage.getItem(uploadKeys()[0])!;
      expect(JSON.parse(record).state).toBe('moved');
      const lease = `${PREFIX}lease:ann:b1`;
      if (locks) expect(locks.held).toEqual(new Set(['ganttapp:closing:ann:b1']));
      else expect(localStorage.getItem(lease)).not.toBeNull();
      // Another tab's visit: the same storage, its own page. This tab's lock stays taken for it.
      cleanup();
      const other = locks ? await locks.byAnotherTab('ganttapp:closing:ann:b1') : () => localStorage.removeItem(lease);
      if (!locks) localStorage.setItem(lease, JSON.stringify({ ts: Date.now() }));
      await nextVisit();
      expect(storedNames()).toEqual(['Browser one', 'Browser two']);
      expect(localStorage.getItem(uploadKeys()[0])).toBe(record);
      other();
      await settle(10);
      if (!locks) localStorage.setItem(lease, JSON.stringify({ ts: Date.now() - 31_000 })); // a tab that died
      await nextVisit();
      expect(storedNames()).toEqual(['Browser two']);
      expect(uploadKeys()).toEqual([]);
    });
  });

  // Orch's check on choice 16: the dialog has closed, and the account has not answered yet.
  describe('while Close is still asking the account', () => {
    /** Close pressed; the answer waits until the function returned is called. */
    async function closing() {
      await signedIn();
      await run(() => moveTicked('ann', ['b1']));
      let answer = () => {};
      const path = moved();
      cloud.ctl.beforeRead = (p) => (p === path ? new Promise<void>((r_) => { answer = r_; }) : undefined);
      await act(async () => { void closeResult('ann', false); });
      await settle(10);
      expect(getAccountState().offer.open).toBe(false);
      return () => act(async () => { cloud.ctl.beforeRead = null; answer(); });
    }
    const untouched = () => {
      expect(storedNames()).toEqual(['Browser one', 'Browser two']);
      expect(localStorage.getItem('ganttAppSnapshots')).toContain('"s1"');
      expect(readRecord('ann', 'b1')!.state).toBe('moved');
      expect(readMovedLine()).toBeNull();
    };
    const finished = async () => {
      await nextVisit();
      expect(storedNames()).toEqual(['Browser two']);
      expect(uploadKeys()).toEqual([]);
      expect(movedPaths()).toHaveLength(1);
    };

    it('the page closes: the record is there, and the next visit finishes', async () => {
      installFakeLocks();
      await closing();
      untouched();
      cleanup();
      installFakeLocks(); // a closed page's locks go with it
      cloud.ctl.beforeRead = null;
      await finished();
    });

    it('a sign-out: nothing here is removed after it, and the next sign-in finishes', async () => {
      const answer = await closing();
      await act(async () => { await signOutByChoice(); });
      await settle(20);
      expect(getSession().status).toBe('signedOut');
      untouched();
      await answer();
      await settle(20);
      untouched();
      expect(names()).toEqual(['Browser one', 'Browser two']);
      signedInBefore();
      await finished();
    });

    it('the session ends in the moment the answer comes: the same', async () => {
      const answer = await closing();
      await act(async () => { await answer(); endSession(); }); // before anything that waited on the answer runs
      await settle(20);
      untouched();
    });
  });

  it('the lock goes with Close', async () => {
    const locks = installFakeLocks();
    await signedIn();
    await run(() => moveTicked('ann', ['b1']));
    await run(() => closeResult('ann', true));
    await settle(10);
    expect(locks.held.size).toBe(0);
  });
});

describe('what an earlier move sent', () => {
  it('holds over a list read before it, which cannot show the project, and not over a later one (R-G3)', async () => {
    await signedIn();
    const before = accountService()!.accountRows()!;
    await run(() => moveTicked('ann', ['b1']));
    await run(() => closeResult('ann', false));
    setBrowser(BROWSER); // an older tab saves
    const listed = (rows: AccountRows) => listCandidates('ann', rows).map((c) => c.name);
    expect(before.data.projects.map((p) => p.name)).toEqual(['Account one']);
    expect(listed(before)).toEqual(['Browser two']);
    expect(listed({ ...before, readAt: Date.now() + 1 })).toEqual(['Browser one', 'Browser two']); // deleted since
    expect(readSent('ann').map((x) => `ganttapp_projects/${x.accountId}`)).toEqual([moved()]);
  });

  it('is offered again when the account has deleted the project since', async () => {
    await signedIn();
    await run(() => moveTicked('ann', ['b1']));
    await run(() => closeResult('ann', false));
    setBrowser(BROWSER);
    cloud.docs.delete(moved());
    await nextVisit();
    expect(candidates()).toEqual(['Browser one', 'Browser two']);
  });
});

describe('what a move carries', () => {
  const WEEK = [1, 2, 3, 4];
  const moveB2 = () => run(() => moveTicked('ann', ['b2']));

  it('this browser\'s work week, for a project with none of its own, when the account\'s is another (E9)', async () => {
    setBrowser({ ...BROWSER, globalWorkDays: WEEK });
    await signedIn();
    await moveB2();
    expect(cloud.data(moved())!.workDays).toEqual(WEEK);
    expect(cloud.data('ganttapp_settings/ann') ?? {}).not.toHaveProperty('globalWorkDays');
    await run(() => closeResult('ann', false));
    expect(storedNames()).toEqual(['Browser one']); // the week it was given is not an edit
  });

  it.each([
    ['the account has the same week', { globalWorkDays: WEEK }, {}, { globalWorkDays: [4, 3, 2, 1] }],
    ['both have the usual week', {}, {}, {}],
    ['this browser has the usual week, and the account has it spelt out', {}, {}, { globalWorkDays: [1, 2, 3, 4, 5] }],
  ])('no week when %s', async (_n, browser, _p, account) => {
    setBrowser({ ...BROWSER, ...browser });
    cloud.docs.set('ganttapp_settings/ann', { schemaVersion: 1, ...account });
    await signedIn();
    await moveB2();
    expect(cloud.data(moved())).not.toHaveProperty('workDays');
  });

  it('a project\'s own week as it is, and the usual week spelt out where the account\'s is another', async () => {
    setBrowser({ ...BROWSER, projects: [{ id: 'b1', name: 'Own week', workDays: [0, 6] }, BROWSER.projects[1]] });
    cloud.docs.set('ganttapp_settings/ann', { schemaVersion: 1, globalWorkDays: WEEK });
    await signedIn();
    await run(() => moveTicked('ann', ['b1', 'b2']));
    const week = (name: string) => movedPaths().map((p) => cloud.data(p)!).filter((d) => d.name === name)[0].workDays;
    expect([week('Own week'), week('Browser two')]).toEqual([[0, 6], [1, 2, 3, 4, 5]]);
  });

  it('no setting of this browser\'s but the project\'s own colour and archive (E10, D2)', async () => {
    cloud.docs.set('ganttapp_settings/ann', { schemaVersion: 1, preparedBy: 'Account person', showMonths: true, projectPrefs: { a1: { color: 'red' } } });
    setBrowser({ ...BROWSER, showMonths: false, chartColors: { solidBar: '#111111' }, legendLabels: { solidBar: 'Mine' } });
    await signedIn();
    const before = cloud.data('ganttapp_settings/ann')!;
    const { batches } = watchBatches();
    await run(() => moveTicked('ann', ['b1']));
    expect(batches.filter((b) => b[0] === 'ganttapp_settings/ann')).toHaveLength(1);
    const after = cloud.data('ganttapp_settings/ann')!;
    expect(after).toEqual({ ...before, projectPrefs: { ...(before.projectPrefs as object), [moved().split('/')[1]]: BROWSER.projectPrefs.b1 } });
    await run(() => moveTicked('ann', ['b2'])); // one with neither writes no setting
    expect(batches.filter((b) => b[0] === 'ganttapp_settings/ann')).toHaveLength(1);
  });

  it('not its colour and archive past the account\'s 1,000, and says so; nor does a later save write them (R-G13)', async () => {
    const prefs = Object.fromEntries(Array.from({ length: 1000 }, (_, i) => [`p${i}`, { archived: true }]));
    cloud.docs.set('ganttapp_settings/ann', { schemaVersion: 1, projectPrefs: prefs });
    await signedIn();
    await run(() => moveTicked('ann', ['b1']));
    expect(result()).toEqual({ moved: ['Browser one'], failed: [], prefsLeft: 1 });
    expect(live.page.data.projectPrefs).not.toHaveProperty(moved().split('/')[1]);
    // Nor does the page get it before its reload, when a save could write it.
    const item = readBrowserItem('b1')!;
    const direct = await completeMove('ann', 'b1', newRecord(item, 9, undefined), item.snapshots, new Promise(() => {}), true);
    expect(direct).toMatchObject({ prefLeft: true });
    expect(direct.moved).not.toHaveProperty('pref');
    cloud.docs.delete(`ganttapp_projects/${direct.moved.project.id}`);
    await act(async () => { live.page.setShowMonths(true); });
    await settle(300);
    expect(cloud.data('ganttapp_settings/ann')!.showMonths).toBe(true);
    expect(cloud.data('ganttapp_settings/ann')!.projectPrefs).toEqual(prefs);
  });
});

describe('unsent changes held in this browser', () => {
  const unsent = (name = 'Held') => ({ project: { id: 'a1', name, owner: 'ann' }, releases: [release('x1', 'a1')], shared: false, pref: { color: 'teal' as const } });
  beforeEach(() => setBrowser({ projects: [], releases: [] }));

  it('move as a new project, under the account\'s week, and are gone at Close', async () => {
    setBrowser({ projects: [], releases: [], globalWorkDays: [1, 2] });
    const key = hold('ann', unsent())!;
    expect(localStorage.getItem(key)).not.toContain('owner');
    await signedIn();
    await run(() => moveTicked('ann', [key]));
    expect(cloud.data(moved())).toMatchObject({ name: 'Held', owner: 'ann' });
    expect(cloud.data(moved())).not.toHaveProperty('workDays');
    expect(cloud.data('ganttapp_projects/a1')!.name).toBe('Account one'); // never written over
    expect(heldFor('ann')).toHaveLength(1);
    await run(() => closeResult('ann', false));
    expect(heldFor('ann')).toEqual([]);
    expect(uploadKeys()).toEqual([]);
    expect(readMovedLine()).toBeNull(); // nothing of this browser's own went
  });

  it('kept: become a project of this browser, under an id of its own, marked as a copy', async () => {
    const key = hold('ann', unsent())!;
    await signedIn();
    await run(() => moveTicked('ann', [key]));
    await run(() => closeResult('ann', true));
    const here = JSON.parse(stored()!);
    expect(here.projects).toHaveLength(1);
    const { id } = here.projects[0];
    expect(here.projects[0]).toEqual({ id, name: 'Held' });
    expect(id).not.toBe('a1');
    expect(here.releases[0]).toMatchObject({ id: 'x1', projectId: id });
    expect(here.projectPrefs).toEqual({ [id]: { color: 'teal' } });
    expect(heldFor('ann')).toEqual([]);
    expect(readRecord('ann', id)!.state).toBe('kept');
    expect(candidates()).toEqual([]);
  });

  it('kept with no room: stay held as they were', async () => {
    const key = hold('ann', unsent())!;
    const raw = localStorage.getItem(key);
    await signedIn();
    await run(() => moveTicked('ann', [key]));
    full((k) => k === 'ganttAppData');
    await run(() => closeResult('ann', true));
    expect(localStorage.getItem(key)).toBe(raw);
    expect(uploadKeys()).toEqual([]);
  });

  it('changed since the move (held again) stay at Close', async () => {
    const key = hold('ann', unsent())!;
    await signedIn();
    await run(() => moveTicked('ann', [key]));
    hold('ann', unsent('Held again'), key);
    await run(() => closeResult('ann', false));
    expect(heldFor('ann').map((h) => h.held.name)).toEqual(['Held again']);
  });

  it('that did reach the account are dropped at the next visit', async () => {
    hold('ann', { ...unsent('Account one'), pref: undefined });
    await signedIn();
    expect(heldFor('ann')).toEqual([]);
    expect(candidates()).toEqual([]);
  });

  it('the same words typed again after the move are new work', async () => {
    const key = hold('ann', unsent())!;
    await signedIn();
    await run(() => moveTicked('ann', [key]));
    await run(() => closeResult('ann', false));
    await settle(5);
    hold('ann', unsent());
    await nextVisit();
    expect(candidates()).toEqual(['Held']);
  });
});

describe('a browser with no room', () => {
  const isRecord = (k: string) => k.startsWith(`${PREFIX}upload:`);
  const isHold = (k: string) => k.startsWith(`${PREFIX}unsent:`);

  it('moves nothing it cannot first note here', async () => {
    await signedIn();
    const { batches } = watchBatches();
    full(isRecord);
    await run(() => moveTicked('ann', ['b1']));
    expect(result()!.failed).toEqual([{ name: 'Browser one', reason: REASON_FAILED }]);
    expect(batches).toEqual([]);
    expect(movedPaths()).toEqual([]);
  });

  it('leaves the copy and its record at a refused Close, and the next visit takes it', async () => {
    await signedIn();
    await run(() => moveTicked('ann', ['b1']));
    const spy = full((k) => k === 'ganttAppData');
    await run(() => closeResult('ann', false));
    expect(storedNames()).toEqual(['Browser one', 'Browser two']);
    expect(uploadKeys()).toHaveLength(1);
    expect(candidates()).toEqual(['Browser two']);
    spy.mockRestore();
    await nextVisit();
    expect(storedNames()).toEqual(['Browser two']);
  });

  /** Two projects with unsaved names, and "Keep them" pressed. `room`: how many holds fit. */
  async function keepWith(room: number) {
    cloud.seedProject('a2', 'Account two', 'ann', 1);
    await signedIn();
    cloud.ctl.failCommits = 'permission-denied';
    await rename('a1', 'One, unsent');
    await rename('a2', 'Two, unsent');
    await act(async () => { await signOutByChoice(); });
    expect(getSession().unsent).toEqual({ canKeep: true, room: null });
    let stored_ = 0;
    const spy = full((k) => { if (!isHold(k)) return false; stored_ += 1; return stored_ > room; });
    await act(async () => { await answerUnsent('keep'); });
    expect(getSession().status).toBe('signedIn');
    return spy;
  }

  it.each([[0, 'room to keep these changes'], [1, 'edits to 1 project are kept here']])(
    'asks again when "Keep them" does not fit: %i fit, in William\'s words, and without "Keep them"', async (room, words) => {
      await keepWith(room);
      expect(getSession().unsent).toEqual({ canKeep: false, room });
      expect(noRoomText(room)).toContain(words);
      await settle(20);
      expect(document.body).not.toHaveTextContent('Keep them in this browser');
    });

  it('"Stay signed in" then takes back what had been kept', async () => {
    await keepWith(1);
    expect(heldFor('ann')).toHaveLength(1);
    await act(async () => { await answerUnsent('stay'); });
    expect(heldFor('ann')).toEqual([]);
    expect(getSession()).toMatchObject({ status: 'signedIn', unsent: null });
  });

  it('"Sign out anyway" keeps what fitted, and says afterwards that some was lost', async () => {
    await keepWith(1);
    await act(async () => { await answerUnsent('anyway'); });
    await settle(20);
    expect(heldFor('ann').map((h) => h.held.name)).toEqual(['One, unsent']);
    expect(getSession()).toMatchObject({ status: 'signedOut', notice: { kind: 'choice', lost: true } });
  });

  it('a save that lands before "Sign out anyway" keeps nothing of it, and the question counts again (R4-07)', async () => {
    const spy = await keepWith(1);
    spy.mockRestore();
    cloud.ctl.failCommits = null;
    await rename('a2', 'Two, sent now'); // the queue goes, whole
    await settle(300);
    expect(cloud.names('ann')).toEqual(['One, unsent', 'Two, sent now']);
    expect(getSession().unsent).toEqual({ canKeep: false, room: 0 });
    await act(async () => { await answerUnsent('anyway'); });
    await settle(20);
    expect(heldFor('ann')).toEqual([]);
    expect(getSession()).toMatchObject({ status: 'signedOut', notice: null });
  });

  it('signed out, says that a change was not saved, until one is (W7)', async () => {
    await open();
    const spy = full((k) => k === 'ganttAppData');
    await rename('b1', 'No room for this');
    await settle(10);
    expect(getSaveNotice()).toEqual({ place: 'browser', message: QUOTA_MESSAGE });
    expect(storedNames()).toEqual(['Browser one', 'Browser two']);
    spy.mockRestore();
    await rename('b1', 'Room again');
    await settle(10);
    expect(getSaveNotice()).toBeNull();
    expect(storedNames()).toEqual(['Room again', 'Browser two']);
  });

  it('never writes over a value it cannot read and cannot copy', async () => {
    const broken = '{"projects":[{"id":"b1"';
    localStorage.setItem('ganttAppData', broken);
    const spy = full((k) => k.startsWith(`${PREFIX}unreadable:`));
    await open();
    await act(async () => { live.page.updateData((d) => ({ ...d, projects: [{ id: 'n', name: 'New' }] })); });
    await settle(10);
    expect(stored()).toBe(broken);
    expect(getSaveNotice()?.message).toBe(QUOTA_MESSAGE);
    spy.mockRestore();
  });
});

// Fix round 1b (P2): rules of the move that the proof review could remove with no test failing. Each names its row.
describe('rules of the move, each held (round 1b)', () => {
  const unsent = (name = 'Held') => ({ project: { id: 'a1', name, owner: 'ann' }, releases: [release('x1', 'a1')], shared: false });
  /** Holds reads of `path` until the function returned is called. */
  function holdReads(path: RegExp) {
    let go: () => void = () => {};
    const until = new Promise<void>((r) => { go = r; });
    cloud.ctl.beforeRead = (p) => (path.test(p) ? until : undefined);
    return () => { cloud.ctl.beforeRead = null; go(); };
  }

  it('G16b: a hold moved, then gone from the account before Close, stays here: it is the only copy', async () => {
    setBrowser({ projects: [], releases: [] });
    const key = hold('ann', unsent())!;
    await signedIn();
    await run(() => moveTicked('ann', [key]));
    cloud.docs.delete(moved());
    await run(() => closeResult('ann', false));
    expect(heldFor('ann').map((h) => h.held.name)).toEqual(['Held']);
  });

  it('S12 (H3): a move waits at most 10 s for a save that gets no answer, then says the account cannot be reached', async () => {
    await signedIn();
    cloud.ctl.holdCommits = true;
    await rename('a1', 'Never answered');
    await settle(250);
    await act(async () => { void moveTicked('ann', ['b1']); });
    await settle(11_000);
    expect(result()?.failed).toEqual([{ name: 'Browser one', reason: REASON_UNREACHABLE }]);
    expect(movedPaths()).toEqual([]);
  });

  it('S14 (1f): a move asked for while a reload reads begins only once the read is done', async () => {
    await signedIn();
    const release_ = holdReads(/^ganttapp_projects$/); // the reload's list: the move itself reads only the settings
    await act(async () => { window.dispatchEvent(new CustomEvent('spert:models-changed', { detail: {} })); });
    await settle(10);
    expect(live.page.reloading).toBe(true);
    const { batches } = watchBatches();
    let done = false;
    await act(async () => { void moveTicked('ann', ['b1']).then(() => { done = true; }); });
    await settle(200);
    expect(batches).toEqual([]);
    await act(async () => { release_(); });
    for (let i = 0; i < 100 && !done; i++) await settle(10);
    expect(result()!.moved).toEqual(['Browser one']);
  });

  it('S18 (G8): the console names a snapshot that could not be read as it was sent', async () => {
    setBrowser({ projects: [{ id: 'b1', name: 'Browser one' }], releases: [release('r1', 'b1')] });
    localStorage.setItem('ganttAppSnapshots', JSON.stringify([
      { id: 's1', projectId: 'b1', name: 'Snap', timestamp: '2026-01-02T00:00:00.000Z', releases: [release('r1', 'b1')] },
    ]));
    await signedIn();
    watchBatches(2); // the project is written, its releases are not
    await run(() => moveTicked('ann', ['b1']));
    const snaps = JSON.parse(localStorage.getItem('ganttAppSnapshots')!);
    snaps[0].name = 'Renamed here';
    localStorage.setItem('ganttAppSnapshots', JSON.stringify(snaps));
    watchBatches();
    await nextVisit();
    const said = vi.mocked(console.error).mock.calls.map((c) => c.join(' '));
    expect(said.some((line) => /not moved/.test(line) && line.includes('s1'))).toBe(true);
  });

  it('S23 (P5): a kept record whose copy is gone from this browser is forgotten', async () => {
    await signedIn();
    await run(() => moveTicked('ann', ['b1']));
    await run(() => closeResult('ann', true));
    expect(readRecord('ann', 'b1')?.state).toBe('kept');
    setBrowser({ ...BROWSER, projects: [BROWSER.projects[1]], releases: [BROWSER.releases[1]] }); // deleted here since
    await nextVisit();
    expect(readRecord('ann', 'b1')).toBeNull();
  });

  it('S34 (7.5): a project here is known only by a row this person owns, not by someone else\'s equal one', async () => {
    cloud.seedProject('s9', 'Browser one', 'bob', 1, [{ id: 'r1', name: 'r1' }], { ann: 'editor' });
    await signedIn();
    expect(names()).toContain('Browser one');
    // Offered as its own, not marked "May already be in your account": bob's equal row is not this person's.
    expect(getAccountState().candidates.filter((c) => c.name === 'Browser one')).toMatchObject([{ maybe: false }]);
  });

  it('C25b (K5): a move\'s record names no owner', async () => {
    setBrowser({ ...BROWSER, projects: [{ id: 'b1', name: 'Browser one', owner: 'bob' }, BROWSER.projects[1]] });
    await signedIn();
    watchBatches(2);
    await run(() => moveTicked('ann', ['b1']));
    const record = readRecord('ann', 'b1')!;
    expect(record.state).toBe('pending');
    expect(JSON.stringify(record)).not.toContain('bob');
  });
});
