// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Rules the proof review (Rev-ACCT-GAPR-P) could remove with no test failing (fix round 1b, P2). Each test names its row
// in that review's table and fails with the row's removal. P-G, P-H, P-I and P-J are the reviewer's own tests.

import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../../../test/account/fakeCloud')).cloud.firestore);
vi.mock('firebase/auth', async () => (await import('../../../test/account/fakeCloud')).cloud.firebaseAuth);
vi.mock('../../../lib/firebase', async () => (await import('../../../test/account/firebaseModule')).firebaseModule);

import Home from '../../../../pages/index';
import { cloud, fakeUser } from '../../../test/account/fakeCloud';
import { build, claims } from '../../../test/account/firebaseModule';
import { signedInBefore } from '../../../test/account/newPage';
import { live, names, openPage, rename, seed, settle, signIn } from '../../../test/account/accountPage';
import { TOS_VERSION } from '../../../lib/version';
import {
  ACCOUNT_SIGNED_IN_TITLE, ACCOUNT_SIGNED_OUT_TITLE, CLOSE, REVIEW, SETUP_FAILED, SIGNING_IN, SIGN_IN_WITH_GOOGLE, SIGN_IN_WITH_MICROSOFT, STAY_SIGNED_IN,
  UNSENT_KEPT_ADDENDUM, moveButton, movedLine, plainText, signInErrorMessage, uploadText, uploadTitle,
} from '../../../lib/spert-account';
import { GA_WORDS, noRoomText, prefsNotMovedText } from '../lib/words';
import { hold } from '../lib/holds';
import { moveTicked, reviewCandidates } from '../lib/phase';
import { readMovedLine } from '../lib/records';
import { answerUnsent, signInWith, signOutByChoice } from '../lib/controller';
import { heldFor } from '../lib/holds';
import { getSaveNotice } from '../../../shared/storage/save-notice';
import { LocalGanttStorageService } from '../../../shared/storage/local-gantt-storage-service';
import { getSession } from '../lib/sessionStore';
import { accountService } from '../lib/storageHolder';

const click = async (el: HTMLElement) => { await act(async () => { fireEvent.click(el); }); await settle(20); };
const nav = () => document.querySelector<HTMLElement>('[data-sf="nav"]')!;
const OWED = 'ganttapp_acct:tosPending';

beforeEach(() => {
  seed();
  build.firebase = true;
  claims.answer = null;
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.useRealTimers(); });

/** The person comes back to a page whose session was kept, the Terms current in the account. */
async function restoreAs(uid: string) {
  cloud.docs.set(`users/${uid}`, { tosVersion: TOS_VERSION });
  signedInBefore();
  cloud.auth.currentUser = fakeUser(uid);
  await openPage(Home);
  await settle(300);
}

describe('the account\'s first load (G5a, E12b, E12c, C17a)', () => {
  it('P-G (G5a, I11): a claim while the first load reads, and the account then cannot be read: never an empty list', async () => {
    signedInBefore();
    cloud.docs.set('users/ann', { tosVersion: TOS_VERSION });
    cloud.auth.currentUser = fakeUser('ann');
    let go: () => void = () => {};
    const until = new Promise<void>((r) => { go = r; });
    cloud.ctl.beforeRead = (p) => (p === 'ganttapp_projects' ? until : undefined);
    await openPage(Home);
    expect(live.page.loading).toBe(true);
    await act(async () => { window.dispatchEvent(new CustomEvent('spert:models-changed', { detail: {} })); });
    await settle(30);
    cloud.ctl.online = false; // the replacing read finds no connection
    cloud.ctl.beforeRead = null;
    await act(async () => { go(); });
    await settle(300);
    expect(live.page.unreachable || live.page.loading).toBe(true);
  });

  /** A first visit that reads the account into the cache, then a new page whose reads answer as `fromServer` says. */
  async function reopenWith(fromServer: (path: string) => boolean) {
    await restoreAs('ann');
    expect(names()).toEqual(['Account one']);
    cleanup();
    cloud.ctl.online = false;
    cloud.ctl.beforeRead = (p) => { cloud.ctl.online = fromServer(p); };
    cloud.auth.currentUser = fakeUser('ann');
    await openPage(Home);
    await settle(300);
  }

  it('E12c: a list of the account\'s projects answered from the cache is not the account', async () => {
    await reopenWith((p) => p !== 'ganttapp_projects');
    expect(live.page.unreachable).toBe(true);
  });

  it('E12b: releases answered from the cache, after a list from the server, are not the account', async () => {
    await reopenWith((p) => !p.endsWith('/releases'));
    expect(live.page.unreachable).toBe(true);
  });

  it('C17a (R3): with the browser still "online", the first load is tried again every 15 s', async () => {
    cloud.docs.set('users/ann', { tosVersion: TOS_VERSION });
    signedInBefore();
    cloud.auth.currentUser = fakeUser('ann');
    cloud.ctl.online = false;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const opening = openPage(Home, { report: false });
    await vi.advanceTimersByTimeAsync(10);
    await opening;
    await act(async () => { cloud.report(fakeUser('ann')); });
    await act(async () => { await vi.advanceTimersByTimeAsync(500); });
    expect(live.page.unreachable).toBe(true);
    cloud.ctl.online = true; // no `online` event: the line came back, the browser never said it went
    await act(async () => { await vi.advanceTimersByTimeAsync(14_000); });
    expect(live.page.unreachable).toBe(true);
    await act(async () => { await vi.advanceTimersByTimeAsync(1_500); });
    vi.useRealTimers();
    await settle(50);
    expect(live.page.unreachable).toBe(false);
    expect(names()).toEqual(['Account one']);
  });
});

describe('a field, at a reload (F3, F6)', () => {
  async function settingsFieldAt(value: string) {
    cloud.docs.set('ganttapp_settings/ann', { schemaVersion: 1, legendLabels: { solidBar: value } });
    await restoreAs('ann');
    await click(within(nav()).getByRole('button', { name: 'Settings' }));
    return document.querySelector<HTMLInputElement>('input[name="legendLabel-solidBar"]')!;
  }
  async function reloadWith(value: string) {
    cloud.docs.set('ganttapp_settings/ann', { schemaVersion: 1, legendLabels: { solidBar: value } });
    await act(async () => { window.dispatchEvent(new CustomEvent('spert:models-changed', { detail: {} })); });
    await settle(400);
  }
  const account = () => (cloud.data('ganttapp_settings/ann')?.legendLabels as { solidBar?: string } | undefined)?.solidBar;

  it('P-H (F6, E1): focused and not typed in, then its tab left: nothing written over the newer value', async () => {
    const input = await settingsFieldAt('Old');
    expect(input.value).toBe('Old');
    await act(async () => { input.focus(); fireEvent.focus(input); });
    await reloadWith('New');
    expect(live.page.solidBarLabel).toBe('New');
    await click(within(nav()).getByRole('button', { name: 'Projects' }));
    await settle(500);
    expect(account()).toBe('New');
  });

  it('P-J (F3, G1): Escape takes the newer value, so the old value typed back is the person\'s and is saved', async () => {
    const input = await settingsFieldAt('Old');
    await act(async () => { input.focus(); fireEvent.focus(input); });
    await reloadWith('New');
    await act(async () => { fireEvent.keyDown(input, { key: 'Escape' }); });
    expect(input.value).toBe('New');
    await act(async () => { fireEvent.change(input, { target: { value: 'Old' } }); });
    await act(async () => { fireEvent.blur(input); });
    await settle(500);
    expect(account()).toBe('Old');
  });
});

describe('the Terms and the profiles (C8, R1–R5, R8, R9, C4d)', () => {
  it('P-I (C8, O8): a Terms read that fails lets the person through', async () => {
    localStorage.setItem('ganttapp_acct:boot', '1');
    localStorage.setItem('ganttapp_acct:hint', '1');
    cloud.auth.currentUser = fakeUser('ann');
    cloud.ctl.beforeRead = (p) => { if (p === 'users/ann') throw Object.assign(new Error('x'), { code: 'unavailable' }); };
    await openPage(Home);
    await settle(100);
    expect(getSession()).toMatchObject({ status: 'signedIn', notice: null });
  });

  /** A sign-in in this page, with `user` as the provider gives it. */
  async function signInAs(user: object) {
    await openPage(Home);
    cloud.nextUser({ ...fakeUser('ann'), ...user } as never);
    localStorage.setItem('spert_tos_accepted_version', TOS_VERSION);
    await act(async () => { await signInWith('google'); });
    await settle(100);
  }

  it('P-I (R1, R2, R3): both profiles, the email lower-cased, "Last, First" in reading order', async () => {
    await signInAs({ email: 'Ann.Person@Example.TEST', displayName: 'Person, Ann' });
    const suite = cloud.data('spertsuite_profiles/ann') as { email?: string; displayName?: string } | undefined;
    expect(suite?.email).toBe('ann.person@example.test');
    expect(suite?.displayName).toBe('Ann Person');
    expect(cloud.data('ganttapp_profiles/ann')).toMatchObject({ email: 'ann.person@example.test', displayName: 'Ann Person' });
  });

  it('R4: a profile is merged, not replaced: what another app wrote there stays', async () => {
    cloud.docs.set('spertsuite_profiles/ann', { email: 'ann@example.test', locale: 'en-GB' });
    await signInAs({});
    expect(cloud.data('spertsuite_profiles/ann')).toMatchObject({ locale: 'en-GB', email: 'ann@example.test' });
  });

  it('R5: the first acceptance record names this app and both editions', async () => {
    await signInAs({});
    expect(cloud.data('users/ann')).toMatchObject({ tosVersion: TOS_VERSION, privacyPolicyVersion: TOS_VERSION, appId: 'ganttapp' });
  });

  it('R8: a later acceptance keeps the appId of the app first agreed in', async () => {
    cloud.docs.set('users/ann', { tosVersion: 'older', appId: 'spertscheduler' });
    await signInAs({});
    expect(cloud.data('users/ann')).toMatchObject({ tosVersion: TOS_VERSION, appId: 'spertscheduler' });
  });

  it('R9: a current record is not written again', async () => {
    cloud.docs.set('users/ann', { tosVersion: TOS_VERSION, privacyPolicyVersion: TOS_VERSION, acceptedAt: 'first time', appId: 'ganttapp' });
    await signInAs({});
    expect(cloud.data('users/ann')).toMatchObject({ acceptedAt: 'first time' });
    expect(cloud.writes.filter((w) => w.path === 'users/ann')).toEqual([]);
  });

  it('C4d (§8.4): the record still owed is forgotten at a sign-out', async () => {
    await openPage(Home);
    cloud.ctl.failCommits = 'unavailable';
    await signIn('ann');
    await settle(50);
    expect(localStorage.getItem(OWED)).not.toBeNull();
    cloud.ctl.failCommits = null;
    await act(async () => { await signOutByChoice(); });
    await settle(30);
    expect(getSession().status).toBe('signedOut');
    expect(localStorage.getItem(OWED)).toBeNull();
  });
});

describe('the end of a session (C6)', () => {
  it('C6 (§8 step 2): the Firestore instance in use is ended, and a new one takes its place', async () => {
    await restoreAs('ann');
    const before = cloud.db as { ended: boolean };
    expect(before.ended).toBe(false);
    await act(async () => { await signOutByChoice(); });
    await settle(30);
    expect(getSession().status).toBe('signedOut');
    expect(before.ended).toBe(true);
    expect(cloud.db).not.toBe(before);
  });
});

describe('storage that throws (R18)', () => {
  it('R18: storage that refuses to read the account\'s keys does not stop the page or a sign-in', async () => {
    // Only the account module's keys and the Terms key: the rest of the app reads storage its own way.
    const real = Storage.prototype.getItem;
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(function get(this: Storage, k: string) {
      if (k.startsWith('ganttapp_acct:') || k === 'spert_tos_accepted_version') throw new DOMException('denied', 'SecurityError');
      return real.call(this, k);
    });
    cloud.docs.set('users/ann', { tosVersion: TOS_VERSION }); // agreed before: the record says so, as this browser cannot
    await openPage(Home);
    await signIn('ann');
    await settle(100);
    expect(getSession().status).toBe('signedIn');
    expect(screen.queryByText(/Something went wrong/i)).toBeNull();
    expect(accountService()).not.toBeNull();
  });
});

describe('what a sign-out says, and keeps (G27a, G6c, G6d, G33b, G20e, C22c)', () => {
  const LOST = "Some changes in this tab weren't saved.";
  const report = async (uid: string | null) => { await act(async () => { cloud.report(uid ? fakeUser(uid) : null); }); await settle(20); };
  const snapshot = { id: 'q1', projectId: 'a1', name: 'Snap', timestamp: '2026-01-02T00:00:00.000Z', releases: [] };
  /** A snapshot write that the account never answers. */
  function snapshotWriteUnanswered() {
    cloud.ctl.beforeWrite = (paths) => (paths.some((p) => p.includes('/snapshots/')) ? new Promise<void>(() => {}) : undefined);
    void accountService()!.saveSnapshots([snapshot as never]).catch(() => {});
  }
  /** Holds of unsent changes find room for `room` of them. */
  function roomFor(room: number) {
    let stored = 0;
    const real = Storage.prototype.setItem;
    return vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function set(this: Storage, k: string, v: string) {
      if (k.startsWith('ganttapp_acct:unsent:') && (stored += 1) > room) throw new DOMException('full', 'QuotaExceededError');
      real.call(this, k, v);
    });
  }

  it('G27a: a snapshot write with no answer is something unsent, beside a change made and undone', async () => {
    await restoreAs('ann');
    snapshotWriteUnanswered();
    // Queued, and the same as the account: the page has data to send and nothing in it differs.
    await rename('a1', 'Briefly');
    await rename('a1', 'Account one');
    await report(null); // signed out elsewhere before the queue goes
    expect(getSession()).toMatchObject({ status: 'signedOut', notice: { kind: 'elsewhere', held: false, lost: true } });
  });

  it('G6c: "Keep them" that keeps every project but not a setting says something was not saved', async () => {
    await restoreAs('ann');
    cloud.ctl.failCommits = 'permission-denied';
    await rename('a1', 'Unsent');
    await act(async () => { live.page.setShowMonths(true); });
    await settle(300);
    await act(async () => { await signOutByChoice(); });
    expect(getSession().unsent).toEqual({ canKeep: true, room: null });
    await act(async () => { await answerUnsent('keep'); });
    await settle(30);
    expect(getSession()).toMatchObject({ status: 'signedOut', notice: { kind: 'choice', held: false, lost: true } });
    expect(document.body.textContent).toContain(LOST);
    expect(heldFor('ann').map((h) => h.held.name)).toEqual(['Unsent']);
  });

  it('G6d: "Sign out anyway" after a refused "Keep them", with only a snapshot left, says something was not saved', async () => {
    await restoreAs('ann');
    snapshotWriteUnanswered();
    cloud.ctl.failCommits = 'permission-denied';
    await rename('a1', 'Unsent');
    await settle(300);
    await act(async () => { await signOutByChoice(); });
    expect(getSession().unsent).toEqual({ canKeep: true, room: null });
    const full = roomFor(0);
    await act(async () => { await answerUnsent('keep'); });
    expect(getSession().unsent).toEqual({ canKeep: false, room: 0 });
    full.mockRestore();
    cloud.ctl.failCommits = null;
    await rename('a1', 'Landed');
    await settle(400);
    expect(cloud.data('ganttapp_projects/a1')!.name).toBe('Landed');
    await act(async () => { await answerUnsent('anyway'); });
    await settle(30);
    expect(getSession()).toMatchObject({ status: 'signedOut', notice: { kind: 'choice', lost: true } });
    expect(document.body.textContent).toContain(LOST);
  });

  it('G33b: a hold whose change has landed since is not kept when the session ends elsewhere', async () => {
    cloud.seedProject('a2', 'Account two', 'ann', 1);
    await restoreAs('ann');
    cloud.ctl.failCommits = 'permission-denied';
    await rename('a1', 'One, unsent');
    await rename('a2', 'Two, unsent');
    await settle(300);
    await act(async () => { await signOutByChoice(); });
    const full = roomFor(1);
    await act(async () => { await answerUnsent('keep'); });
    expect(getSession().unsent).toEqual({ canKeep: false, room: 1 });
    expect(heldFor('ann')).toHaveLength(1);
    full.mockRestore();
    cloud.ctl.failCommits = null;
    await rename('a1', 'One, landed');
    await rename('a2', 'Two, landed');
    await settle(400);
    expect(cloud.names('ann')).toEqual(['One, landed', 'Two, landed']);
    await report(null); // signed out in another tab
    expect(getSession().status).toBe('signedOut');
    expect(heldFor('ann')).toEqual([]);
  });

  it('G20e: a change whose save is still in flight at "Sign out" is waited for, not asked about', async () => {
    await restoreAs('ann');
    let open: () => void = () => {};
    let first = true;
    cloud.ctl.beforeTransactionCommit = () => {
      if (!first) return undefined;
      first = false;
      return new Promise<void>((r) => { open = r; setTimeout(r, 400); });
    };
    await rename('a1', 'One');
    await settle(250); // its save is in flight
    await rename('a1', 'Two'); // queued behind it
    await act(async () => { await signOutByChoice(); });
    void open;
    await settle(30);
    expect(getSession()).toMatchObject({ status: 'signedOut', unsent: null });
    expect(cloud.data('ganttapp_projects/a1')!.name).toBe('Two');
  });

  it('C22c (W6): a save error of the session does not stay after it', async () => {
    await restoreAs('ann');
    cloud.ctl.failCommits = 'permission-denied';
    await rename('a1', 'Refused');
    await settle(400);
    expect(getSaveNotice()).not.toBeNull();
    await act(async () => { await signOutByChoice(); });
    await act(async () => { await answerUnsent('anyway'); });
    await settle(30);
    expect(getSession().status).toBe('signedOut');
    expect(getSaveNotice()).toBeNull();
  });
});

describe('auth reports and the page (U36)', () => {
  it('U36: reports are handled one at a time: a sign-out elsewhere during a Terms read ends signed out', async () => {
    localStorage.setItem('ganttapp_acct:hint', '1');
    cloud.docs.set('users/ann', { tosVersion: TOS_VERSION });
    let answer: () => void = () => {};
    cloud.ctl.beforeRead = (p) => (p === 'users/ann' ? new Promise<void>((r) => { answer = r; }) : undefined);
    await openPage(Home, { report: false });
    await act(async () => { cloud.report(fakeUser('ann')); }); // the Terms read starts, and waits
    await act(async () => { cloud.report(null); }); // then another tab signs out
    cloud.ctl.beforeRead = null;
    await act(async () => { answer(); });
    await settle(50);
    expect(getSession()).toMatchObject({ status: 'signedOut', user: null });
  });
});

describe('a close and a change in the same task (S6, S39)', () => {
  it('S6 (6.1.3): a change made while a reload reads is staged at once, so a close in the same task sends it', async () => {
    await restoreAs('ann');
    let go: () => void = () => {};
    const until = new Promise<void>((r) => { go = r; });
    cloud.ctl.beforeRead = (p) => (p === 'ganttapp_projects' ? until : undefined);
    await act(async () => { window.dispatchEvent(new CustomEvent('spert:models-changed', { detail: {} })); });
    await settle(20);
    expect(live.page.reloading).toBe(true);
    await act(async () => {
      live.page.updateData((d) => ({ ...d, projects: d.projects.map((p) => (p.id === 'a1' ? { ...p, name: 'Then closed' } : p)) }));
      window.dispatchEvent(new Event('pagehide'));
      accountService()!.dispose(); // the page ends here: nothing later in it runs
    });
    await settle(300);
    expect(cloud.data('ganttapp_projects/a1')!.name).toBe('Then closed');
    cloud.ctl.beforeRead = null;
    await act(async () => { go(); });
  });

  it('S39 (5.3a): a close while leaving a shared project sends nothing', async () => {
    cloud.seedProject('s1', 'Shared', 'bob', 1, [], { ann: 'editor' });
    await restoreAs('ann');
    let commit = 0;
    cloud.ctl.beforeTransactionCommit = () => ((commit += 1) === 1 ? new Promise<void>(() => {}) : undefined); // the leave waits
    void accountService()!.leaveProject('s1').catch(() => {});
    await settle(30);
    await rename('a1', 'Closed while leaving');
    await act(async () => { window.dispatchEvent(new Event('pagehide')); });
    await settle(100);
    expect(cloud.data('ganttapp_projects/a1')!.name).toBe('Account one');
  });
});

describe('this browser\'s snapshots (C24b)', () => {
  it('C24b (G13): snapshots this release cannot read are set aside before a write over them', async () => {
    localStorage.setItem('ganttAppSnapshots', '{"not":"a list"}');
    await new LocalGanttStorageService().saveSnapshots([]);
    const aside = Object.keys(localStorage).filter((k) => k.startsWith('ganttapp_acct:unreadable:ganttAppSnapshots:'));
    expect(aside.map((k) => localStorage.getItem(k))).toEqual(['{"not":"a list"}']);
  });
});

describe('the dialogs and notices, as rendered (U3, U5, U6, R16, U8–U11, U14, U17, U18, U24, G17, S37, R10)', () => {
  const chip = () => document.querySelector<HTMLButtonElement>('[data-sf="chip"]')!;
  const notices = () => document.querySelector<HTMLElement>('[data-sf="notices"]')!;
  const dialog = () => screen.queryByRole('dialog', { name: ACCOUNT_SIGNED_OUT_TITLE }) ?? screen.getByRole('dialog', { name: ACCOUNT_SIGNED_IN_TITLE });
  const plain = (v: string | Parameters<typeof plainText>[0]) => (typeof v === 'string' ? v : plainText(v));
  const offer = () => screen.queryByRole('dialog', { name: uploadTitle(GA_WORDS) });
  const button = (name: string | RegExp, inside: HTMLElement = document.body) => within(inside).getByRole('button', { name });
  const text = () => document.body.textContent!;
  const words = (code: string) => plainText(signInErrorMessage(code, 'google', GA_WORDS)!);
  const report = async (uid: string | null) => { await act(async () => { cloud.report(uid ? fakeUser(uid) : null); }); await settle(20); };
  /** Holds reads of `path` until the function returned is called. */
  function holdReads(path: RegExp) {
    let go: () => void = () => {};
    const until = new Promise<void>((r) => { go = r; });
    cloud.ctl.beforeRead = (p) => (path.test(p) ? until : undefined);
    return () => { cloud.ctl.beforeRead = null; go(); };
  }
  const reloadHeld = async () => {
    const release = holdReads(/^ganttapp_projects$/);
    await act(async () => { window.dispatchEvent(new CustomEvent('spert:models-changed', { detail: {} })); });
    await settle(20);
    expect(live.page.reloading).toBe(true);
    return release;
  };

  it('U3, U5, U6 (§5, §6.3): a failure clears at the next attempt; while a window is open, both buttons wait, one says so', async () => {
    await openPage(Home);
    const agreed = () => localStorage.setItem('spert_tos_accepted_version', TOS_VERSION); // a signed-out boot clears it
    await click(chip());
    cloud.failPopup('auth/network-request-failed');
    agreed();
    await click(button(SIGN_IN_WITH_GOOGLE, dialog()));
    expect(within(dialog()).getByRole('alert')).toBeInTheDocument();
    const popup = cloud.firebaseAuth.signInWithPopup;
    cloud.firebaseAuth.signInWithPopup = () => new Promise(() => {}); // the window stays open
    try {
      agreed();
      await click(button(SIGN_IN_WITH_GOOGLE, dialog()));
      expect(within(dialog()).queryByRole('alert')).toBeNull();
      expect(button(SIGNING_IN, dialog())).toBeDisabled();
      expect(button(SIGN_IN_WITH_MICROSOFT, dialog())).toBeDisabled();
    } finally {
      cloud.firebaseAuth.signInWithPopup = popup;
    }
  });

  it('R16: the backdrop closes the Account dialog', async () => {
    await openPage(Home);
    await click(chip());
    expect(dialog()).toBeInTheDocument();
    await act(async () => { fireEvent.mouseDown(screen.getByTestId('account-backdrop')); });
    await settle(20);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('U8 (§6.3): a restored session whose owed record fails says nothing of setup; only a sign-in here does', async () => {
    // Owed, and the account holds no record yet: the write is tried after the settle, and refused.
    signedInBefore();
    localStorage.setItem('ganttapp_acct:tosPending', JSON.stringify({ uid: 'ann', version: TOS_VERSION }));
    cloud.ctl.failCommits = 'unavailable';
    cloud.auth.currentUser = fakeUser('ann');
    await openPage(Home);
    await settle(300);
    expect(cloud.data('users/ann')).toBeUndefined();
    expect(localStorage.getItem('ganttapp_acct:tosPending')).not.toBeNull(); // still owed: the write was tried and failed
    expect(getSession()).toMatchObject({ status: 'signedIn', setupFailed: false });
    await click(chip());
    expect(dialog().textContent).not.toContain(words(SETUP_FAILED));
  });

  /** The Account dialog open on the §8.1 question: a1 renamed, and its save refused. */
  async function question() {
    await restoreAs('ann');
    cloud.ctl.failCommits = 'permission-denied';
    await rename('a1', 'Unsent');
    await settle(300);
    await click(chip());
    await act(async () => { await signOutByChoice(); });
    await settle(20);
    expect(getSession().unsent).toEqual({ canKeep: true, room: null });
  }

  it('U10 (§8.1): "Stay signed in" has the focus: it is the default', async () => {
    await question();
    expect(document.activeElement).toBe(button(STAY_SIGNED_IN, dialog()));
  });

  it('U9 (§8.1): closing the question is "Stay signed in"', async () => {
    await question();
    await act(async () => { fireEvent.keyDown(dialog(), { key: 'Escape' }); });
    await settle(20);
    expect(getSession()).toMatchObject({ status: 'signedIn', unsent: null, dialogOpen: false });
  });

  it('U11 (W3/W4): with no room to keep the changes, the question says so on screen', async () => {
    await question();
    let stored = 0;
    const real = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function set(this: Storage, k: string, v: string) {
      if (k.startsWith('ganttapp_acct:unsent:') && (stored += 1) > 0) throw new DOMException('full', 'QuotaExceededError');
      real.call(this, k, v);
    });
    await act(async () => { await answerUnsent('keep'); });
    await settle(20);
    expect(dialog().textContent).toContain(plain(noRoomText(0)));
  });

  it('U24 (§8.3): signed out elsewhere with changes kept, the notice says they were kept', async () => {
    await restoreAs('ann');
    cloud.ctl.failCommits = 'unavailable';
    await rename('a1', 'Unsent');
    await settle(300);
    await report(null);
    expect(notices().textContent).toContain(plain(UNSENT_KEPT_ADDENDUM));
  });

  it('U17 (§11.1): the session-end notice comes before the browser-storage warning', async () => {
    await restoreAs('ann');
    await report(null);
    const all = notices().textContent!;
    const end = all.indexOf('signed out');
    const warning = all.indexOf('Your data exists only in this browser');
    expect(end).toBeGreaterThanOrEqual(0);
    expect(warning).toBeGreaterThan(end);
  });

  it('U18 (§7.4): the moved line shows signed out only', async () => {
    await restoreAs('ann');
    await act(async () => { reviewCandidates(); });
    await act(async () => { await moveTicked('ann', ['b1']); });
    await settle(30);
    await click(within(offer()!).getAllByRole('button', { name: CLOSE }).pop()!);
    await settle(60);
    expect(readMovedLine()?.n).toBe(1);
    const line = plain(movedLine(1, new Date().toLocaleDateString(), GA_WORDS));
    // Read at a render: the page is opened again, still signed in.
    cleanup();
    cloud.auth.currentUser = fakeUser('ann');
    await openPage(Home);
    await settle(300);
    expect(getSession().status).toBe('signedIn');
    expect(notices().textContent).not.toContain(line);
    await act(async () => { await signOutByChoice(); });
    await settle(30);
    expect(notices().textContent).toContain(line);
  });

  it('U14 (W5): the result says a colour or archive was left behind', async () => {
    cloud.docs.set('ganttapp_settings/ann', { schemaVersion: 1, projectPrefs: Object.fromEntries(Array.from({ length: 1000 }, (_, i) => [`p${i}`, { archived: true }])) });
    await restoreAs('ann');
    await act(async () => { reviewCandidates(); });
    await act(async () => { await moveTicked('ann', ['b1']); });
    await settle(30);
    expect(offer()!.textContent).toContain(plain(prefsNotMovedText(1)));
  });

  it('G17: the move offer reads its default text, even when it lists only kept changes', async () => {
    localStorage.setItem('ganttAppData', JSON.stringify({ projects: [], releases: [] }));
    hold('ann', { project: { id: 'a1', name: 'Held', owner: 'ann' }, releases: [], shared: false });
    await restoreAs('ann');
    await act(async () => { reviewCandidates(); });
    await settle(20);
    expect(offer()!.textContent).toContain(plain(uploadText('ann@example.test', GA_WORDS, false)));
  });

  it('S37 (§7.3): Move cannot be pressed while the account is read again', async () => {
    await restoreAs('ann');
    await act(async () => { reviewCandidates(); });
    await click(within(offer()!).getByRole('checkbox', { name: 'Browser one' }));
    expect(button(moveButton(1, GA_WORDS), offer()!)).toBeEnabled();
    const release = await reloadHeld();
    expect(button(moveButton(1, GA_WORDS), offer()!)).toBeDisabled();
    await act(async () => { release(); });
  });

  it('R10: the chip\'s initial is upper-cased', async () => {
    await restoreAs('ann'); // "ann Person"
    expect(chip().querySelector('[aria-hidden="true"]')!.textContent).toBe('A');
  });

  void REVIEW;
});

describe('Import while the account is read or a move runs (G21h–l)', () => {
  const importInput = () => document.querySelector<HTMLInputElement>('input[name="importJson"]')!;
  const button = (name: string | RegExp) => screen.getByRole('button', { name });
  function holdReads(path: RegExp) {
    let go: () => void = () => {};
    const until = new Promise<void>((r) => { go = r; });
    cloud.ctl.beforeRead = (p) => (path.test(p) ? until : undefined);
    return () => { cloud.ctl.beforeRead = null; go(); };
  }
  const reloadHeld = async () => {
    const release = holdReads(/^ganttapp_projects$/);
    await act(async () => { window.dispatchEvent(new CustomEvent('spert:models-changed', { detail: {} })); });
    await settle(20);
    expect(live.page.reloading).toBe(true);
    return release;
  };
  const pick = async (body: object) => {
    const file = new File([JSON.stringify(body)], 'x.json', { type: 'application/json' });
    await act(async () => { fireEvent.change(importInput(), { target: { files: [file] } }); });
    await settle(50);
  };
  const release = (id: string, projectId: string) => ({ id, projectId, name: id, startDate: '2026-01-01', earlyFinishDate: '2026-02-01', lateFinishDate: '2026-03-01' });

  it('G21i, G21k: Import is unavailable while a reload reads', async () => {
    await restoreAs('ann');
    expect(importInput()).toBeEnabled();
    const go = await reloadHeld();
    expect(importInput()).toBeDisabled();
    await act(async () => { go(); });
  });

  it('G21i, G21j: Import is unavailable while a move runs', async () => {
    await restoreAs('ann');
    let go: () => void = () => {};
    cloud.ctl.beforeWrite = (paths) => (paths.some((p) => /^ganttapp_projects\/[^/]+$/.test(p) && !p.endsWith('/a1'))
      ? new Promise<void>((r) => { go = r; }) : undefined);
    await act(async () => { reviewCandidates(); });
    await act(async () => { void moveTicked('ann', ['b1']); });
    await settle(50);
    expect(importInput()).toBeDisabled();
    cloud.ctl.beforeWrite = null;
    await act(async () => { go(); });
  });

  it('G21h: a preview\'s Confirm is unavailable while a reload reads', async () => {
    await restoreAs('ann');
    await pick({ _exportType: 'ganttapp-project-export', projects: [{ id: 'imp', name: 'Imported' }], releases: [release('ir', 'imp')] });
    const confirm = button(/^Confirm (Import|Merge)$/);
    expect(confirm).toBeEnabled();
    const go = await reloadHeld();
    expect(button(/^Confirm (Import|Merge)$/)).toBeDisabled();
    await act(async () => { go(); });
  });

  it('G21l: Replace in the confirm dialog is unavailable while a reload reads', async () => {
    await restoreAs('ann');
    await pick({ _exportType: 'ganttapp-all-projects', projects: [{ id: 'imp', name: 'Imported' }], releases: [release('ir', 'imp')] });
    const replaceMode = screen.queryByRole('radio', { name: /Replace/ });
    if (replaceMode) await click(replaceMode);
    await click(button('Replace All Data'));
    expect(button('Replace')).toBeEnabled();
    const go = await reloadHeld();
    expect(button('Replace')).toBeDisabled();
    await act(async () => { go(); });
  });
});

describe('a sign-in from the invitation banner (P3, §6.3, T11)', () => {
  afterEach(() => { window.history.replaceState(null, '', '/'); });
  const banner = () => document.querySelector<HTMLElement>('[data-invitation-state]')!;
  const words = plainText(signInErrorMessage(SETUP_FAILED, 'google', GA_WORDS)!);

  it.each([[true, 'says'], [false, 'does not say']])('its acceptance record unwritten (%s): the banner %s that setup failed', async (fails) => {
    window.history.replaceState(null, '', '/?invite=tok-1');
    await openPage(Home);
    expect(banner().getAttribute('data-invitation-state')).toBe('invited');
    if (fails) cloud.ctl.failCommits = 'unavailable';
    cloud.nextUser(fakeUser('ann'));
    localStorage.setItem('spert_tos_accepted_version', TOS_VERSION);
    await click(within(banner()).getByRole('button', { name: SIGN_IN_WITH_GOOGLE }));
    await settle(100);
    expect(getSession()).toMatchObject({ status: 'signedIn', setupFailed: fails });
    if (fails) expect(within(banner()).getByRole('alert').textContent).toBe(words);
    else expect(within(banner()).queryByRole('alert')).toBeNull();
  });
});
