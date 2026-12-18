// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The account session end to end (v0.40.0): the real providers, page data, cloud service, session and move over the
// in-memory cloud. Every stored byte is asserted, not a spy.

import { act, screen, waitFor, cleanup } from '@testing-library/react';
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
import {
  BROWSER, live, movedPaths as account, names, open, rename, run, seed, settle, signIn, stored, uploadKeys,
} from '../../../test/account/accountPage';
import { TOS_VERSION } from '../../../lib/version';
import { answerUnsent, signOutByChoice } from '../lib/controller';
import { closeResult, getAccountState, moveTicked } from '../lib/phase';
import { getSession } from '../lib/sessionStore';
import { accountService } from '../lib/storageHolder';
import { heldFor } from '../lib/holds';
import { hasUnsent } from '../../../test/account/unsent';

beforeEach(seed);
afterEach(cleanup);

describe('signing in and out', () => {
  it('shows the account signed in and this browser signed out, and changes nothing stored here (T1, T2)', async () => {
    await open();
    expect(names()).toEqual(['Browser one', 'Browser two']);
    const before = [stored(), localStorage.getItem('ganttAppSnapshots')];
    await signIn('ann');
    expect(names()).toEqual(['Account one']);
    expect(live.page.preparedBy).toBe('');
    expect(getSession().status).toBe('signedIn');
    await act(async () => { await signOutByChoice(); });
    await settle(10);
    expect(names()).toEqual(['Browser one', 'Browser two']);
    expect(live.page.preparedBy).toBe('Browser person');
    expect([stored(), localStorage.getItem('ganttAppSnapshots')]).toEqual(before);
    expect(localStorage.getItem('spert_tos_accepted_version')).toBeNull();
    expect(localStorage.getItem('ganttapp_acct:hint')).toBeNull();
    expect(cloud.providers.every((p) => p.params.prompt === 'select_account')).toBe(true);
  });

  it('sends nothing of this browser to the account at a sign-in (T13, I12)', async () => {
    await open();
    await rename('b1', 'Edited just before');
    await signIn('ann');
    await settle(250);
    expect(JSON.parse(stored()!).projects[0].name).toBe('Edited just before');
    expect(cloud.writes.filter((w) => /ganttapp_(projects|settings)/.test(w.path))).toEqual([]);
  });

  it('restores a session without ever showing this browser\'s projects (T8)', async () => {
    await open();
    await signIn('ann');
    const seen: string[][] = [];
    const spy = new MutationObserver(() => seen.push(screen.queryAllByRole('listitem').map((x) => x.textContent ?? '')));
    spy.observe(document.body, { childList: true, subtree: true });
    await open();
    spy.disconnect();
    expect(names()).toEqual(['Account one']);
    expect(seen.flat()).not.toContain('Browser one');
  });

  it('says so and tries again, rather than show an empty account, when the account cannot be read (T15)', async () => {
    await open();
    cloud.ctl.online = false;
    localStorage.setItem('spert_tos_accepted_version', TOS_VERSION);
    await signIn('ann');
    expect(live.page.unreachable).toBe(true);
    cloud.ctl.online = true;
    await act(async () => { window.dispatchEvent(new Event('online')); });
    await settle(20);
    expect(live.page.unreachable).toBe(false);
    expect(names()).toEqual(['Account one']);
  });

  it('asks before losing unsent changes, and stays until answered (T14, E8)', async () => {
    await open();
    await signIn('ann');
    cloud.ctl.failCommits = 'permission-denied';
    await rename('a1', 'Renamed here');
    await act(async () => { await signOutByChoice(); });
    expect(getSession().unsent).toEqual({ canKeep: true, room: null });
    cloud.ctl.failCommits = null;
    await rename('a1', 'Renamed again');
    await settle(300);
    expect(cloud.data('ganttapp_projects/a1')!.name).toBe('Renamed again');
    expect(getSession().unsent).not.toBeNull();
    cloud.ctl.failCommits = 'permission-denied';
    await rename('a1', 'Never landed');
    await act(async () => { await answerUnsent('keep'); });
    await settle(10);
    expect(getSession().status).toBe('signedOut');
    expect(heldFor('ann').map((x) => x.held.name)).toEqual(['Never landed']);
    expect(heldFor('ann')[0].held.project.owner).toBeUndefined();
    expect(names()).toEqual(['Browser one', 'Browser two']);
    cloud.ctl.failCommits = null;
    await signIn('ann');
    expect(getAccountState().candidates.filter((c) => c.kind === 'unsent')).toHaveLength(1);
    expect(getAccountState().offer.open).toBe(true);
    expect(cloud.data('ganttapp_projects/a1')!.name).toBe('Renamed again');
  });

  it('holds the first person\'s unsent work for them at a change of person, and sends none of it (T6)', async () => {
    await open();
    await signIn('ann');
    cloud.ctl.failCommits = 'unavailable';
    await rename('a1', 'Ann unsent');
    await settle(250);
    cloud.ctl.failCommits = null;
    await signIn('bob');
    await settle(50);
    expect(getSession().user?.uid).toBe('bob');
    expect(names()).toEqual([]);
    expect(heldFor('ann')).toHaveLength(1);
    expect(heldFor('bob')).toHaveLength(0);
    expect(cloud.data('ganttapp_projects/a1')!.name).toBe('Account one');
    expect(localStorage.getItem('ganttapp_acct:hint')).toBe('1');
    expect(getSession().notice).toBeNull();
  });

  it('tells a person signed out elsewhere, and keeps what was unsent for them', async () => {
    await open();
    await signIn('ann');
    cloud.ctl.failCommits = 'unavailable';
    await rename('a1', 'Unsent');
    await act(async () => { cloud.report(null); });
    await settle(10);
    expect(getSession().notice).toEqual({ kind: 'elsewhere', held: true, lost: false });
    expect(names()).toEqual(['Browser one', 'Browser two']);
  });
});

// L-1: a commit sent and never answered keeps the ended instance's `terminate()` from settling. No ending waits on it.
// The fake's `holdCommits` does what the SDK does then; each test fails, and none hangs, with `await ended` restored.
describe('an ending that meets a commit with no answer (L-1)', () => {
  async function withAnUnansweredCommit() {
    await open();
    await signIn('ann');
    cloud.ctl.holdCommits = true;
    await rename('a1', 'Sent, never answered');
    await settle(250);
  }
  const unanswered = () => cloud.data('ganttapp_projects/a1')!.name;

  it.each(['anyway', 'keep'] as const)('by choice, answered "%s": signed out of Firebase, and no session stays', async (choice) => {
    await withAnUnansweredCommit();
    await act(async () => { await signOutByChoice(); });
    expect(getSession().unsent).toEqual({ canKeep: true, room: null });
    await act(async () => { void answerUnsent(choice); });
    await settle(30);
    expect(getSession()).toMatchObject({ status: 'signedOut', dialogOpen: false, signingOut: false });
    expect(cloud.auth.currentUser).toBeNull();
    expect(names()).toEqual(['Browser one', 'Browser two']);
    expect(heldFor('ann')).toHaveLength(choice === 'keep' ? 1 : 0);
    expect(unanswered()).toBe('Account one');
  });

  it('elsewhere: the notice shows, with the kept line', async () => {
    await withAnUnansweredCommit();
    await act(async () => { cloud.report(null); });
    await settle(30);
    expect(getSession()).toMatchObject({ status: 'signedOut', notice: { kind: 'elsewhere', held: true, lost: false } });
    expect(heldFor('ann')).toHaveLength(1);
  });

  it('a change of person: the second person settles, and the first person\'s write never lands under them (T6)', async () => {
    await withAnUnansweredCommit();
    await signIn('bob');
    await settle(30);
    expect(getSession()).toMatchObject({ status: 'signedIn', user: { uid: 'bob' } });
    expect(heldFor('ann')).toHaveLength(1);
    cloud.ctl.holdCommits = false;
    await settle(300);
    expect(unanswered()).toBe('Account one');
    expect(cloud.writes.filter((w) => w.path.startsWith('ganttapp_projects/a1'))).toEqual([]);
  });
});

describe('moving a project into the account', () => {

  it('writes a new project whole, and takes the copy out of this browser only at Close (T4)', async () => {
    await open();
    await signIn('ann');
    expect(getAccountState().candidates.map((c) => c.name)).toEqual(['Browser one', 'Browser two']);
    expect(getAccountState().offer.open).toBe(false); // what others left here never opens it
    await run(() => moveTicked('ann', ['b1']));
    expect(getAccountState().offer.result).toEqual({ moved: ['Browser one'], failed: [], prefsLeft: 0 });
    const [path] = account();
    expect(account()).toHaveLength(1);
    expect(path).not.toBe('ganttapp_projects/b1'); // a new id, never the browser's
    expect(cloud.data(path)).toMatchObject({ name: 'Browser one', owner: 'ann', members: { ann: 'owner' }, order: 1 });
    expect(cloud.data(`${path}/releases/r1`)).toBeDefined();
    expect(cloud.data(`${path}/snapshots/s1`)).toBeDefined();
    // Only the colour and the archive: no other setting of the account (D2).
    expect(cloud.data('ganttapp_settings/ann')).toEqual({
      projectPrefs: { [path.split('/')[1]]: { color: 'blue', archived: true } }, schemaVersion: 1,
    });
    expect(names()).toEqual(['Account one', 'Browser one']);
    expect(JSON.parse(stored()!).projects).toHaveLength(2);
    await run(() => closeResult('ann', false));
    const left = JSON.parse(stored()!);
    expect(left.projects.map((p: { id: string }) => p.id)).toEqual(['b2']);
    expect(left).toMatchObject({ unknownField: 7, preparedBy: 'Browser person', projectPrefs: {} });
    expect(JSON.parse(localStorage.getItem('ganttAppSnapshots')!)).toEqual([]);
    await settle(300);
    expect(account()).toHaveLength(1); // no save since has removed it
  });

  it('leaves a copy edited since the move, in another tab, where it is (R1)', async () => {
    await open();
    await signIn('ann');
    await run(() => moveTicked('ann', ['b1']));
    const edited = { ...BROWSER, projects: [{ id: 'b1', name: 'Edited meanwhile' }, BROWSER.projects[1]] };
    localStorage.setItem('ganttAppData', JSON.stringify(edited));
    await run(() => closeResult('ann', false));
    expect(JSON.parse(stored()!)).toEqual(edited);
    expect(getAccountState().candidates.map((c) => c.name)).toContain('Edited meanwhile');
  });

  it('keeps a copy by choice, and does not offer it again until it is edited', async () => {
    await open();
    await signIn('ann');
    await run(() => moveTicked('ann', ['b1']));
    await run(() => closeResult('ann', true));
    expect(JSON.parse(stored()!)).toEqual(BROWSER);
    expect(getAccountState().candidates.map((c) => c.name)).toEqual(['Browser two']);
  });

  it('finishes a move that died half way with the same project, never a second one (I7)', async () => {
    await open();
    await signIn('ann');
    cloud.ctl.beforeRead = null;
    const batch = cloud.firestore.writeBatch;
    let commits = 0;
    cloud.firestore.writeBatch = (i) => {
      const b = batch(i);
      return { ...b, commit: () => { commits += 1; return commits > 1 ? Promise.reject(Object.assign(new Error('x'), { code: 'unavailable' })) : b.commit(); } };
    };
    await run(() => moveTicked('ann', ['b1']));
    cloud.firestore.writeBatch = batch;
    expect(getAccountState().offer.result?.failed).toEqual([{ name: 'Browser one', reason: "couldn't reach your account" }]);
    expect(account()).toHaveLength(1);
    await open();
    await settle(50);
    expect(account()).toHaveLength(1);
    expect(cloud.data(`${account()[0]}/releases/r1`)).toBeDefined();
    expect(JSON.parse(stored()!).projects.map((p: { id: string }) => p.id)).toEqual(['b2']);
  });
});

describe('a move, after the SPEC review', () => {
  const unavailable = () => Promise.reject(Object.assign(new Error('x'), { code: 'unavailable' }));

  it('finds a project whose write landed unanswered, and never writes it again (G2)', async () => {
    await open();
    await signIn('ann');
    const batch = cloud.firestore.writeBatch;
    cloud.firestore.writeBatch = (i) => { const b = batch(i); return { ...b, commit: () => b.commit().then(unavailable) }; };
    await run(() => moveTicked('ann', ['b1']));
    cloud.firestore.writeBatch = batch;
    expect(uploadKeys()).toHaveLength(1); // not answered is not refused
    const [path] = account();
    cloud.docs.set(path, { ...cloud.data(path)!, name: 'Renamed in another tab' });
    localStorage.setItem('ganttAppData', JSON.stringify({ ...BROWSER, projects: [] }));
    await open();
    await settle(50);
    expect(account()).toEqual([path]);
    expect(cloud.data(path)!.name).toBe('Renamed in another tab');
    expect(cloud.data(`${path}/releases/r1`)).toBeDefined();
  });

  it('writes nothing under a project deleted from the account since, and offers it again (G2)', async () => {
    await open();
    await signIn('ann');
    const batch = cloud.firestore.writeBatch;
    let commits = 0;
    cloud.firestore.writeBatch = (i) => { const b = batch(i); return { ...b, commit: () => { commits += 1; return commits > 1 ? unavailable() : b.commit(); } }; };
    await run(() => moveTicked('ann', ['b1']));
    cloud.firestore.writeBatch = batch;
    cloud.docs.delete(account()[0]);
    await open();
    await settle(50);
    expect(account()).toEqual([]);
    expect(uploadKeys()).toEqual([]);
    expect(getAccountState().candidates.map((c) => c.name)).toEqual(['Browser one', 'Browser two']);
  });

  it('does not offer a moved project an older tab brings back without its snapshots (G11)', async () => {
    await open();
    await signIn('ann');
    await run(() => moveTicked('ann', ['b1']));
    await run(() => closeResult('ann', false));
    localStorage.setItem('ganttAppData', JSON.stringify(BROWSER));
    cloud.docs.set(account()[0], { ...cloud.data(account()[0])!, name: 'Edited in the account' });
    await open();
    await settle(20);
    expect(getAccountState().candidates.map((c) => c.name)).toEqual(['Browser two']);
  });

  it('sends a held edit at a close during a move, with the moved project (G4)', async () => {
    await open();
    await signIn('ann');
    await settle(250);
    const service = accountService()!;
    await act(async () => { await service.beginMove(100); });
    cloud.seedProject('m1', 'Moved', 'ann', 1);
    service.endMove({ project: { id: 'm1', name: 'Moved', owner: 'ann' }, releases: [] });
    await rename('a1', 'Edited during the move');
    await settle(300);
    expect(cloud.data('ganttapp_projects/a1')!.name).toBe('Account one');
    await act(async () => { window.dispatchEvent(new Event('pagehide')); });
    await settle(20);
    expect(cloud.names('ann')).toEqual(['Edited during the move', 'Moved']);
    service.finishMove();
  });
});

describe('a project deleted elsewhere (E7)', () => {
  beforeEach(() => cloud.seedProject('a2', 'Account two', 'ann', 1));

  it('does not hold up the person\'s other changes once it has left the page', async () => {
    await open();
    await signIn('ann');
    cloud.docs.delete('ganttapp_projects/a2');
    await rename('a2', 'Changed too late');
    await rename('a1', 'Other change');
    await settle(300);
    expect(cloud.data('ganttapp_projects/a1')!.name).toBe('Account one'); // refused with it
    await act(async () => { cloud.refuseListeners('a2'); });
    await settle(300);
    expect(cloud.data('ganttapp_projects/a1')!.name).toBe('Other change');
    expect(cloud.names('ann')).toEqual(['Other change']);
    expect(names()).toEqual(['Other change']);
  });

  it('does not come back when it goes while a reload reads, with a change held for it and for another', async () => {
    await open();
    await signIn('ann');
    await settle(250); // the save each listener's first delivery queues
    let go = () => {};
    cloud.ctl.beforeRead = (path) => (path === 'ganttapp_settings/ann' ? new Promise<void>((r) => { go = r; }) : undefined);
    await act(async () => { window.dispatchEvent(new CustomEvent('spert:models-changed', { detail: {} })); });
    await settle(10);
    expect(live.page.reloading).toBe(true);
    await rename('a2', 'Held for the deleted one');
    await rename('a1', 'Held for the other');
    cloud.docs.delete('ganttapp_projects/a2');
    await act(async () => { cloud.refuseListeners('a2'); });
    cloud.ctl.beforeRead = null;
    await act(async () => { go(); });
    await settle(300);
    expect(names()).toEqual(['Held for the other']);
    expect(cloud.names('ann')).toEqual(['Held for the other']);
    expect(hasUnsent(accountService()!)).toBe(false);
  });
});

it('a project evicted while a load reads stays away, even if its new listener is not refused (E7)', async () => {
  cloud.seedProject('a2', 'Account two', 'ann', 1);
  await open();
  await signIn('ann');
  await settle(250);
  let go = () => {};
  cloud.ctl.beforeRead = (path) => (path === 'ganttapp_settings/ann' ? new Promise<void>((r) => { go = r; }) : undefined);
  await act(async () => { window.dispatchEvent(new CustomEvent('spert:models-changed', { detail: {} })); });
  await settle(10); // its projects have been read, a2 among them
  const { onSnapshot } = cloud.firestore;
  cloud.firestore.onSnapshot = (r, ...rest) => (/a2/.test(r.path) ? () => {} : onSnapshot(r, ...rest));
  try {
    cloud.docs.delete('ganttapp_projects/a2');
    await act(async () => { cloud.refuseListeners('a2'); });
    cloud.ctl.beforeRead = null;
    await act(async () => { go(); });
    await settle(300);
    expect(names()).toEqual(['Account one']);
    // A load that began after it and holds the project, the owner having added this person back, shows it.
    cloud.seedProject('a2', 'Shared again', 'zoe', 1, [], { ann: 'editor' });
    await act(async () => { window.dispatchEvent(new CustomEvent('spert:models-changed', { detail: {} })); });
    await settle(300);
    expect(names()).toEqual(['Account one', 'Shared again']);
  } finally {
    cloud.firestore.onSnapshot = onSnapshot;
  }
});

it('renders the Account dialog from the chip\'s state', async () => {
  await open();
  await waitFor(() => expect(getSession().status).toBe('signedOut'));
});
