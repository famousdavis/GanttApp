// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The rules the design's second review added (v0.40.0; cited G21 to G36): the real page, session, move and cloud
// service over the in-memory cloud. One save at a time (G20) is in src/shared/storage/__tests__/oneSaveAtATime.test.ts.

import { useLayoutEffect } from 'react';
import { act, cleanup, screen } from '@testing-library/react';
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

import { cloud, fakeUser } from '../../../test/account/fakeCloud';
import {
  BROWSER, live, movedPaths, names, open, release, rename, run, seed, settle, signIn, storedNames, uploadKeys,
} from '../../../test/account/accountPage';
import { SessionEndNotice } from '../components/AccountNotices';
import { answerUnsent, continueWithoutSigningIn, signInWith, signOutByChoice } from '../lib/controller';
import { closeResult, getAccountState, moveTicked, reviewCandidates } from '../lib/phase';
import { getSession } from '../lib/sessionStore';
import { accountService } from '../lib/storageHolder';
import { heldFor } from '../lib/holds';
import { useImportState } from '../../projects/hooks/useImportState';
import { useSnapshots } from '../../chart/useSnapshots';
import { useStorage } from '../../../context/StorageContext';
import { useAppData } from '../../../context/AppDataContext';
import { TOS_VERSION } from '../../../lib/version';

beforeEach(() => {
  seed();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers(); // a test that failed half way must not stop the next one's clock
  cleanup();
  vi.restoreAllMocks();
});

const LOST = "Some changes in this tab weren't saved.";
const candidates = () => getAccountState().candidates.map((c) => c.name);

/** Holds reads of `path` until the function returned is called. */
function holdReads(path: RegExp) {
  let go: () => void = () => {};
  const until = new Promise<void>((r) => { go = r; });
  let held = 0;
  cloud.ctl.beforeRead = (p) => { if (!path.test(p)) return undefined; held += 1; return until; };
  return { release: () => { cloud.ctl.beforeRead = null; go(); }, held: () => held };
}

describe('an import and a reload or a move (G21)', () => {
  const tab = {} as { importer: ReturnType<typeof useImportState>; snapshots: ReturnType<typeof useSnapshots> };
  function Importer() {
    const page = useAppData();
    const { storage } = useStorage();
    const snapshots = useSnapshots('a1');
    const importer = useImportState({
      data: page.data, storage, updateData: page.updateData, onReplaceSnapshots: snapshots.replaceAllSnapshots,
      onChangeSnapshots: snapshots.changeSnapshots, beginImport: page.beginImport, selectedProjectId: 'a1',
      setSelectedProjectId: () => {}, appDataLoading: page.loading || page.reloading, ownerUid: 'ann',
    });
    useLayoutEffect(() => { tab.importer = importer; tab.snapshots = snapshots; });
    return null;
  }
  const pick = async () => {
    const file = new File([JSON.stringify({
      _exportType: 'ganttapp-project-export', projects: [{ id: 'imp', name: 'Imported' }], releases: [release('ir', 'imp')],
      snapshots: [{ id: 'is', projectId: 'imp', name: 'Imported snapshot', timestamp: '2026-01-01T00:00:00.000Z', releases: [] }],
    })], 'x.json', { type: 'application/json' });
    await act(async () => { tab.importer.handleImport({ target: { files: [file], value: '' } } as never); });
    await settle(20);
  };
  const projects = () => Array.from(cloud.docs.entries()).filter(([k]) => k.split('/').length === 2 && k.startsWith('ganttapp_projects/')).map(([, v]) => v.name).sort();

  it('a shared project claimed while Merge reads the snapshots arrives after it, with its snapshots', async () => {
    await open(<Importer />);
    await signIn('ann');
    await settle(250);
    await pick();
    const reads = holdReads(/\/snapshots$/);
    await act(async () => { tab.importer.handleConfirmMerge(); });
    await settle(10);
    expect(reads.held()).toBeGreaterThan(0);
    cloud.seedProject('s1', 'Shared plan', 'bob', 0, [], { ann: 'editor' });
    cloud.docs.set('ganttapp_projects/s1/snapshots/ss', { name: 'Bob\'s', timestamp: '2026-01-01T00:00:00.000Z', releases: [] });
    await act(async () => { window.dispatchEvent(new CustomEvent('spert:models-changed', { detail: {} })); });
    await settle(50);
    expect(names()).toEqual(['Account one']); // the reload waits
    await act(async () => { reads.release(); });
    await settle(700);
    expect(tab.importer.importBanner).toEqual({ kind: 'success', text: '1 project added.' });
    expect(names().sort()).toEqual(['Account one', 'Imported', 'Shared plan']);
    expect(projects()).toEqual(['Account one', 'Imported', 'Shared plan']);
    expect(cloud.data('ganttapp_projects/s1/snapshots/ss')).toBeDefined();
    const imported = Array.from(cloud.docs.keys()).filter((k) => /\/snapshots\//.test(k) && !k.includes('/s1/'));
    expect(imported).toHaveLength(1);
    await rename('a1', 'Later'); // no save is refused afterwards
    await settle(300);
    expect(cloud.data('ganttapp_projects/a1')!.name).toBe('Later');
  });

  it('a move that begins while Merge reads the snapshots waits for it, and neither loses the other\'s project', async () => {
    await open(<Importer />);
    await signIn('ann');
    await settle(250);
    await pick();
    const reads = holdReads(/\/snapshots$/);
    await act(async () => { tab.importer.handleConfirmMerge(); });
    let moved = false;
    await act(async () => { void moveTicked('ann', ['b1']).then(() => { moved = true; }); });
    await settle(50);
    expect(getAccountState().moveRunning).toBe(true);
    expect(movedPaths()).toEqual([]);
    await act(async () => { reads.release(); });
    for (let i = 0; i < 200 && !moved; i++) await settle(10);
    expect(getAccountState()).toMatchObject({ moveRunning: false, offer: { result: { moved: ['Browser one'], failed: [] } } });
    await settle(300);
    expect(projects()).toEqual(['Account one', 'Browser one', 'Imported']);
    expect(names().sort()).toEqual(['Account one', 'Browser one', 'Imported']);
    const path = movedPaths().find((p) => cloud.data(p)!.name === 'Browser one')!;
    expect(cloud.data(`${path}/snapshots/s1`)).toBeDefined();
  });

  it('cannot begin while the account is being read again', async () => {
    await open(<Importer />);
    await signIn('ann');
    await settle(250);
    const reads = holdReads(/^ganttapp_settings\/ann$/);
    await act(async () => { window.dispatchEvent(new CustomEvent('spert:models-changed', { detail: {} })); });
    await settle(10);
    expect(live.page.reloading).toBe(true);
    expect(live.page.beginImport()).toBeNull();
    await act(async () => { reads.release(); });
    await settle(20);
    const started = live.page.beginImport();
    expect(started).not.toBeNull();
    started!.end();
  });

  it('a snapshot saved while a reload reads the list stays on screen (G32)', async () => {
    vi.spyOn(window, 'prompt').mockReturnValue('Saved meanwhile');
    await open(<Importer />);
    await signIn('ann');
    await settle(250);
    let go: () => void = () => {};
    let first = true;
    const answer = cloud.firestore.getDocs;
    // The first strict read of the list answers with what it held before the save.
    cloud.firestore.getDocs = (async (r: Parameters<typeof answer>[0]) => {
      const snap = await answer(r);
      if (/\/snapshots$/.test(r.path) && first) { first = false; await new Promise<void>((d) => { go = d; }); }
      return snap;
    }) as typeof answer;
    await act(async () => { window.dispatchEvent(new CustomEvent('spert:models-changed', { detail: {} })); });
    await settle(30);
    expect(first).toBe(false);
    await act(async () => {
      await tab.snapshots.saveSnapshot({ releases: [], chartColors: live.page.chartColors, legendLabels: { solidBar: 'a', hatchedBar: 'b' }, preparedBy: '' });
    });
    expect(tab.snapshots.allSnapshots.map((s) => s.name)).toEqual(['Saved meanwhile']);
    await act(async () => { go(); });
    await settle(30);
    expect(tab.snapshots.allSnapshots.map((s) => s.name)).toEqual(['Saved meanwhile']);
    cloud.firestore.getDocs = answer;
  });
});

describe('a ticked project another tab has moved (G24)', () => {
  const record = (patch: object) => ({
    accountId: 'x', at: '', fp: 'f', core: 'c', state: 'moved', name: 'Browser one', phase: 3, chunk: 0, order: 0,
    sent: { project: {}, releases: [], snapshots: [] }, ...patch,
  });

  it('is left out, with no message, and the list is read again', async () => {
    await open();
    await signIn('ann');
    act(reviewCandidates);
    localStorage.setItem('ganttapp_acct:upload:ann:b1', JSON.stringify(record({ state: 'pending' })));
    await run(() => moveTicked('ann', ['b1']));
    expect(movedPaths()).toEqual([]);
    expect(getAccountState().offer).toMatchObject({ open: true, moving: false, result: null });
    expect(candidates()).toEqual(['Browser two']);
  });

  it('is left out of the count when others move', async () => {
    await open();
    await signIn('ann');
    localStorage.setItem('ganttapp_acct:upload:ann:b1', JSON.stringify(record({})));
    await run(() => moveTicked('ann', ['b1', 'b2']));
    expect(getAccountState().offer.result).toEqual({ moved: ['Browser two'], failed: [], prefsLeft: 0 });
  });

  it('is left out when only the finished move\'s mark remains, and when it has gone from this browser', async () => {
    await open();
    await signIn('ann');
    const listed = getAccountState().candidates;
    await run(() => moveTicked('ann', ['b1']));
    await run(() => closeResult('ann', true));
    localStorage.removeItem(uploadKeys()[0]); // as if an older tab had put the copy back after Close
    getAccountState().candidates.splice(0, 9, ...listed);
    await run(() => moveTicked('ann', ['b1']));
    expect(movedPaths()).toHaveLength(1);
    expect(getAccountState().offer.result).toBeNull();

    localStorage.setItem('ganttAppData', JSON.stringify({ ...BROWSER, projects: [BROWSER.projects[0]] }));
    getAccountState().candidates.splice(0, 9, ...listed);
    act(reviewCandidates);
    await run(() => moveTicked('ann', ['b2']));
    expect(movedPaths()).toHaveLength(1);
    expect(getAccountState().offer).toMatchObject({ open: false, result: null }); // nothing is left to show
  });

  it('moves again a kept copy that was edited since', async () => {
    await open();
    await signIn('ann');
    await run(() => moveTicked('ann', ['b1']));
    await run(() => closeResult('ann', true));
    localStorage.setItem('ganttAppData', JSON.stringify({ ...BROWSER, projects: [{ id: 'b1', name: 'Edited copy' }, BROWSER.projects[1]] }));
    await open();
    await settle(20);
    expect(candidates()).toEqual(['Edited copy', 'Browser two']);
    await run(() => moveTicked('ann', ['b1']));
    expect(movedPaths().map((p) => cloud.data(p)!.name).sort()).toEqual(['Browser one', 'Edited copy']);
  });

  it('says so when this browser\'s projects can no longer be read', async () => {
    await open();
    await signIn('ann');
    localStorage.setItem('ganttAppData', '{broken');
    await run(() => moveTicked('ann', ['b1']));
    expect(getAccountState().offer.result?.failed).toEqual([{ name: 'Browser one', reason: "couldn't be read in this browser" }]);
  });
});

describe('what counts as the same project (G25)', () => {
  const two = [release('r1', 'b1'), release('r9', 'b1')];
  const account = async (releases: { id: string; name: string }[]) => {
    cloud.seedProject('a2', 'Browser one', 'ann', 1, releases);
    localStorage.setItem('ganttAppSnapshots', '[]');
    localStorage.setItem('ganttAppData', JSON.stringify({ projects: [BROWSER.projects[0]], releases: two }));
    await open();
    await signIn('ann');
    return getAccountState().candidates;
  };

  it('one the account holds just so is not offered', async () => {
    expect(await account([{ id: 'r1', name: 'r1' }, { id: 'r9', name: 'r9' }])).toEqual([]);
  });

  it('one that differs in the order of its releases is listed as one the account may have, and not counted', async () => {
    expect(await account([{ id: 'r9', name: 'r9' }, { id: 'r1', name: 'r1' }])).toMatchObject([{ name: 'Browser one', maybe: true }]);
  });

  it('so is one with snapshots here', async () => {
    cloud.seedProject('a2', 'Browser one', 'ann', 1, [{ id: 'r1', name: 'r1' }]);
    await open();
    await signIn('ann');
    expect(getAccountState().candidates).toMatchObject([{ name: 'Browser one', maybe: true }, { name: 'Browser two', maybe: false }]);
  });

  it('a kept copy whose releases were put in another order is new work, and counted', async () => {
    localStorage.setItem('ganttAppData', JSON.stringify({ projects: [BROWSER.projects[0]], releases: two }));
    await open();
    await signIn('ann');
    await run(() => moveTicked('ann', ['b1']));
    await run(() => closeResult('ann', true));
    expect(candidates()).toEqual([]);
    localStorage.setItem('ganttAppData', JSON.stringify({ projects: [BROWSER.projects[0]], releases: [two[1], two[0]] }));
    await open();
    await settle(20);
    expect(getAccountState().candidates).toMatchObject([{ name: 'Browser one', maybe: false }]);
  });

  it('an unsent change of order alone, kept at a sign-out, is offered at the next sign-in', async () => {
    cloud.docs.set('ganttapp_projects/a1/releases/x2', { ...cloud.data('ganttapp_projects/a1/releases/x1'), name: 'x2', order: 1 });
    await open();
    await signIn('ann');
    await settle(250);
    cloud.ctl.failCommits = 'permission-denied';
    await act(async () => { live.page.updateData((d) => ({ ...d, releases: [...d.releases].reverse() })); });
    await act(async () => { await signOutByChoice(); });
    await act(async () => { await answerUnsent('keep'); });
    cloud.ctl.failCommits = null;
    await signIn('ann');
    expect(getAccountState().candidates.filter((c) => c.kind === 'unsent')).toHaveLength(1);
  });
});

describe('Close, when the account cannot show the moved project (G26)', () => {
  it('leaves the copy and its record when there is no answer, and the next visit finishes it', async () => {
    await open();
    await signIn('ann');
    await run(() => moveTicked('ann', ['b1']));
    cloud.ctl.online = false;
    await run(() => closeResult('ann', false));
    expect(storedNames()).toEqual(['Browser one', 'Browser two']);
    expect(uploadKeys()).toHaveLength(1);
    expect(candidates()).toEqual(['Browser two']); // not offered as if it had not moved
    cloud.ctl.online = true;
    await open();
    await settle(50);
    expect(storedNames()).toEqual(['Browser two']);
    expect(uploadKeys()).toEqual([]);
    expect(movedPaths()).toHaveLength(1);
  });

  it('gives up after 10 s of no answer, and the dialog has closed long before', async () => {
    await open();
    await signIn('ann');
    act(reviewCandidates);
    await run(() => moveTicked('ann', ['b1']));
    expect(getAccountState().offer.open).toBe(true);
    vi.useFakeTimers();
    cloud.ctl.beforeRead = () => new Promise<void>(() => {});
    let done = false;
    await act(async () => { void closeResult('ann', false).then(() => { done = true; }); });
    expect(getAccountState().offer.open).toBe(false);
    await act(async () => { await vi.advanceTimersByTimeAsync(9_900); });
    expect(done).toBe(false);
    await act(async () => { await vi.advanceTimersByTimeAsync(200); });
    vi.useRealTimers();
    expect(done).toBe(true);
    expect(storedNames()).toContain('Browser one');
    expect(uploadKeys()).toHaveLength(1);
  });

  it('offers the copy again when the project has been deleted from the account', async () => {
    await open();
    await signIn('ann');
    await run(() => moveTicked('ann', ['b1']));
    cloud.docs.delete(movedPaths()[0]);
    await run(() => closeResult('ann', false));
    expect(storedNames()).toEqual(['Browser one', 'Browser two']);
    expect(uploadKeys()).toEqual([]);
    expect(candidates()).toEqual(['Browser one', 'Browser two']);
  });
});

describe('signing out with unsent changes', () => {
  it('asks when the only thing unsent is a snapshot, offers nothing it cannot keep, and says afterwards it was not saved (G27)', async () => {
    await open(<SessionEndNotice />);
    await signIn('ann');
    await settle(250);
    cloud.ctl.beforeWrite = () => new Promise<void>(() => {});
    void accountService()!.addSnapshot({ id: 'n', projectId: 'a1', name: 'N', timestamp: '2026-01-01T00:00:00.000Z', releases: [] }).catch(() => {});
    await settle(5);
    vi.useFakeTimers();
    let asked = false;
    await act(async () => { void signOutByChoice().then(() => { asked = true; }); });
    await act(async () => { await vi.advanceTimersByTimeAsync(5_100); });
    vi.useRealTimers();
    expect(asked).toBe(true);
    expect(getSession().unsent).toEqual({ canKeep: false, room: null });
    cloud.ctl.beforeWrite = null;
    await act(async () => { cloud.report(null); }); // and the session ends elsewhere, with the question open
    await settle(10);
    expect(getSession().notice).toEqual({ kind: 'elsewhere', held: false, lost: true });
    expect(screen.getByRole('status')).toHaveTextContent(LOST);
  });

  it('replaces this attempt\'s holds when the session ends elsewhere with the question open (G33)', async () => {
    cloud.seedProject('a2', 'Account two', 'ann', 1);
    await open();
    await signIn('ann');
    await settle(250);
    cloud.ctl.failCommits = 'permission-denied';
    await rename('a1', 'One, unsent');
    await rename('a2', 'Two, unsent');
    await act(async () => { await signOutByChoice(); });
    // Room for one hold only.
    const set = Storage.prototype.setItem;
    let holds = 0;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) {
      if (k.startsWith('ganttapp_acct:unsent:') && this.getItem(k) === null && ++holds > 1) throw new DOMException('full', 'QuotaExceededError');
      set.call(this, k, v);
    });
    await act(async () => { await answerUnsent('keep'); });
    expect(getSession().unsent).toEqual({ canKeep: false, room: 1 });
    expect(heldFor('ann').map((h) => h.held.name)).toEqual(['One, unsent']);
    await rename('a1', 'One, edited again');
    vi.mocked(Storage.prototype.setItem).mockRestore();
    await act(async () => { cloud.report(null); });
    await settle(10);
    expect(heldFor('ann').map((h) => h.held.name).sort()).toEqual(['One, edited again', 'Two, unsent']);
  });

  it('keeps the older hold when this browser refuses its replacement', async () => {
    await open();
    await signIn('ann');
    await settle(250);
    cloud.ctl.failCommits = 'permission-denied';
    cloud.seedProject('a2', 'Account two', 'ann', 1);
    await rename('a1', 'Held first');
    await act(async () => { await signOutByChoice(); });
    const key = 'ganttapp_acct:unsent:ann:';
    const set = Storage.prototype.setItem;
    const refuse = { on: false };
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) {
      if (refuse.on && k.startsWith(key)) throw new DOMException('full', 'QuotaExceededError');
      set.call(this, k, v);
    });
    // Something unsent beside the project keeps the question open after a hold that fitted.
    const service = accountService()!;
    const unsentChanges = service.unsentChanges.bind(service);
    service.unsentChanges = () => { const u = unsentChanges(); return { ...u, projects: [...u.projects, ...(refuse.on ? [] : [{ ...u.projects[0], project: { id: 'zz', name: 'x'.repeat(5) } }])] }; };
    let n = 0;
    vi.mocked(Storage.prototype.setItem).mockImplementation(function (this: Storage, k: string, v: string) {
      if (k.startsWith(key) && (refuse.on || ++n > 1)) throw new DOMException('full', 'QuotaExceededError');
      set.call(this, k, v);
    });
    await act(async () => { await answerUnsent('keep'); });
    expect(getSession().unsent?.room).toBe(1);
    refuse.on = true;
    await rename('a1', 'Edited since');
    await act(async () => { cloud.report(null); });
    await settle(10);
    expect(heldFor('ann').map((h) => h.held.name)).toEqual(['Held first']);
    expect(getSession().notice).toEqual({ kind: 'elsewhere', held: false, lost: true });
  });
});

describe('a project deleted on another device, with a change here (G28)', () => {
  beforeEach(() => cloud.seedProject('a2', 'Account two', 'ann', 1));

  it('says that some changes were not saved', async () => {
    await open(<SessionEndNotice />);
    await signIn('ann');
    await settle(250);
    cloud.docs.delete('ganttapp_projects/a2');
    await rename('a2', 'Changed too late');
    await act(async () => { cloud.refuseListeners('a2'); });
    expect(screen.getByRole('status')).toHaveTextContent(LOST);
    expect(getSession().status).toBe('signedIn');
  });

  it('says nothing when there was no change to it, or when the person left it', async () => {
    cloud.seedProject('s1', 'Shared', 'bob', 2, [], { ann: 'editor' });
    await open(<SessionEndNotice />);
    await signIn('ann');
    await settle(250);
    cloud.docs.delete('ganttapp_projects/a2');
    await act(async () => { cloud.refuseListeners('a2'); });
    await rename('s1', 'Changed, then left');
    const doc = cloud.data('ganttapp_projects/s1')!;
    await act(async () => { await accountService()!.leaveProject('s1'); });
    expect(doc).toBeDefined();
    expect(names()).toEqual(['Account one']);
    expect(screen.queryByText(LOST)).toBeNull();
  });
});

describe('waiting for auth', () => {
  it('shows "Loading..." after Continue without signing in, until auth has answered (G35)', async () => {
    localStorage.setItem('ganttapp_acct:boot', '1');
    localStorage.setItem('ganttapp_acct:hint', '1');
    let ready: () => void = () => {};
    cloud.auth.authStateReady = () => new Promise<void>((r) => { ready = r; });
    await open(undefined, { report: false });
    const { patchSession } = await import('../lib/sessionStore');
    act(() => patchSession({ restoreTimedOut: true }));
    let done = false;
    await act(async () => { void continueWithoutSigningIn().then(() => { done = true; }); });
    expect(getSession()).toMatchObject({ status: 'restoring', restoreTimedOut: false, signingOut: true });
    await act(async () => { ready(); });
    await settle(10);
    expect(done).toBe(true);
    expect(getSession().status).toBe('signedOut');
    expect(names()).toEqual(['Browser one', 'Browser two']);
    cloud.auth.authStateReady = async () => {};
  });

  it('remembers the Terms the person agreed to for this sign-in, when another tab removes the stored record (G36)', async () => {
    await open(<SessionEndNotice />);
    localStorage.setItem('spert_tos_accepted_version', TOS_VERSION);
    cloud.nextUser(fakeUser('ann'));
    const popup = cloud.firebaseAuth.signInWithPopup;
    cloud.firebaseAuth.signInWithPopup = async () => {
      localStorage.removeItem('spert_tos_accepted_version'); // another GanttApp tab loads signed out meanwhile
      return popup();
    };
    await act(async () => { await signInWith('google'); });
    await settle(20);
    cloud.firebaseAuth.signInWithPopup = popup;
    expect(getSession()).toMatchObject({ status: 'signedIn', notice: null });
    expect(cloud.data('users/ann')).toMatchObject({ tosVersion: TOS_VERSION }); // and the agreement is recorded
    expect(localStorage.getItem('spert_tos_accepted_version')).toBe(TOS_VERSION);
  });

  it('does not carry that agreement to a later person', async () => {
    await open();
    await signIn('ann');
    localStorage.removeItem('spert_tos_accepted_version');
    await act(async () => { cloud.report(fakeUser('bob')); }); // signed in from another tab, never asked here
    await settle(30);
    expect(getSession()).toMatchObject({ status: 'signedOut', notice: { kind: 'terms' } });
  });
});

describe('settings another device has saved since (G29, G31)', () => {
  it('are left as they are when this page changes another one', async () => {
    await open();
    await signIn('ann');
    await settle(250);
    cloud.docs.set('ganttapp_settings/ann', { chartColors: { solidBar: '#123456' }, schemaVersion: 1 });
    await act(async () => { live.page.setShowMonths(true); });
    await settle(250);
    expect(cloud.data('ganttapp_settings/ann')).toEqual({ chartColors: { solidBar: '#123456' }, showMonths: true, schemaVersion: 1 });
  });

  it('are not written over because this page stores the keys of a map in another order', async () => {
    cloud.docs.clear();
    cloud.docs.set('ganttapp_settings/ann', { legendLabels: { hatchedBar: 'H', solidBar: 'S' }, schemaVersion: 1 });
    await open();
    await signIn('ann');
    cloud.docs.set('ganttapp_settings/ann', { legendLabels: { hatchedBar: 'H', solidBar: 'Newer' }, schemaVersion: 1 });
    await act(async () => { live.page.setShowMonths(true); });
    await settle(250);
    expect(cloud.data('ganttapp_settings/ann')).toMatchObject({ legendLabels: { solidBar: 'Newer' }, showMonths: true });
  });
});
