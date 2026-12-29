// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// A Leave whose answer comes after its session has ended (v0.40.6), through the app's own pages over the in-memory cloud.
// The server has answered; only the answer is slow. Meanwhile the person signs out, and someone else signs in. While the
// Leave's dialog covers the page they sign out in another tab; once the project's listener has been refused, which in
// production can come before the answer, the dialog is gone and they can in this one. In v0.40.5 a late "yes" took the
// project off the next person's page, and if they owned it their next save deleted it from the account.

import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../../../test/account/fakeCloud')).cloud.firestore);
vi.mock('firebase/auth', async () => (await import('../../../test/account/fakeCloud')).cloud.firebaseAuth);
vi.mock('../../../lib/firebase', async () => (await import('../../../test/account/firebaseModule')).firebaseModule);

import Home from '../../../../pages/index';
import { cloud, fakeUser } from '../../../test/account/fakeCloud';
import { build, claims } from '../../../test/account/firebaseModule';
import { signedInBefore } from '../../../test/account/newPage';
import { names, openPage, seed, settle } from '../../../test/account/accountPage';
import { SIGN_OUT } from '../../../lib/spert-account';
import { TOS_VERSION } from '../../../lib/version';
import { getSession } from '../lib/sessionStore';

const SHARED = 'ganttapp_projects/s1';
/** Longer than a save waits for more changes, so the next person's save, if there is one, has been made. */
const A_SAVE = 400;

const click = async (el: HTMLElement) => { await act(async () => { fireEvent.click(el); }); await settle(20); };
const tab = (name: string) => click(within(document.querySelector<HTMLElement>('[data-sf="nav"]')!).getByRole('button', { name }));
const heading = () => document.querySelector('main h1')!.textContent;
const leaveDialog = () => screen.queryByRole('dialog', { name: 'Leave this project?' });
const members = () => Object.keys(cloud.data(SHARED)!.members as Record<string, string>);
const inCloud = () => Array.from(cloud.docs.keys()).filter((path) => path.startsWith(SHARED)).sort();
const aboutLeaving = () => /You (left|couldn’t leave)/.test(document.body.textContent!);

/** The sign-in changes in another tab: this one only hears of it. */
async function nowSignedIn(uid: string | null) {
  localStorage.setItem('spert_tos_accepted_version', TOS_VERSION);
  await act(async () => { cloud.report(uid ? fakeUser(uid) : null); });
  await settle(A_SAVE);
  expect(getSession().status).toBe(uid ? 'signedIn' : 'signedOut');
}

/** Ann, in the project Bob shared with her, chooses Leave. `answer` gives the server's answer when called. */
async function annLeaves({ refused = false } = {}) {
  signedInBefore();
  cloud.auth.currentUser = fakeUser('ann');
  await openPage(Home);
  await settle(A_SAVE);
  await click(screen.getByRole('button', { name: 'Open releases for Shared plan' }));
  expect(heading()).toContain('Shared plan');
  await tab('Projects');
  let answer!: () => void;
  const answered = new Promise<void>((resolve) => { answer = resolve; });
  cloud.ctl.beforeTransactionAnswer = () => answered;
  if (refused) cloud.ctl.failCommits = 'permission-denied';
  await click(screen.getByRole('button', { name: 'Leave project' }));
  await click(within(leaveDialog()!).getByRole('button', { name: 'Leave project' }));
  await settle(50);
  // The server has answered, and the page does not know.
  expect(members().includes('ann')).toBe(refused);
  expect(leaveDialog()).toBeInTheDocument();
  cloud.ctl.beforeTransactionAnswer = null;
  cloud.ctl.failCommits = null;
  return () => act(async () => { answer(); });
}

beforeEach(() => {
  seed();
  build.firebase = true;
  claims.answer = null;
  window.history.replaceState(null, '', '/');
  cloud.seedProject('s1', 'Shared plan', 'bob', 1, [{ id: 'rs', name: 'Release S' }], { ann: 'editor', cat: 'editor' });
  cloud.seedProject('b9', 'Bob’s own', 'bob', 0, []); // first, so it is what a lost selection falls back to
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('a Leave answered after its session has ended', () => {
  it.each([['made', false], ['refused', true]])('%s: the owner, signed in by then, keeps the project, here and in the account', async (_how, refused) => {
    const answer = await annLeaves({ refused });
    await nowSignedIn(null);
    await nowSignedIn('bob');
    expect(leaveDialog()).toBeNull();
    await click(screen.getByRole('button', { name: 'Open releases for Shared plan' }));
    await answer();
    await settle(A_SAVE);
    expect(names()).toEqual(['Bob’s own', 'Shared plan']);
    expect(inCloud()).toEqual([SHARED, `${SHARED}/releases/rs`]);
    expect(heading()).toContain('Shared plan'); // still the project open on Bob's page
    await tab('Projects');
    expect(aboutLeaving()).toBe(false);
  });

  it('made, after the project’s listener was refused and a sign-out in this tab: the owner keeps the project', async () => {
    const answer = await annLeaves();
    await act(async () => { cloud.refuseListeners('s1'); });
    await settle(20);
    expect(leaveDialog()).toBeNull();
    expect(names()).toEqual(['Account one']);
    await click(document.querySelector<HTMLElement>('[data-sf="chip"]')!);
    await click(screen.getByRole('button', { name: SIGN_OUT }));
    // The sign-out waits for the Leave, but not for long.
    await waitFor(() => expect(getSession().status).toBe('signedOut'), { timeout: 15_000 });
    await nowSignedIn('bob');
    await answer();
    await settle(A_SAVE);
    expect(names()).toEqual(['Bob’s own', 'Shared plan']);
    expect(inCloud()).toEqual([SHARED, `${SHARED}/releases/rs`]);
    expect(aboutLeaving()).toBe(false);
  });

  it('made: another member, signed in by then, keeps the project on their page', async () => {
    const answer = await annLeaves();
    await nowSignedIn('cat'); // a change of person, with no sign-out between
    await answer();
    await settle(A_SAVE);
    expect(names()).toEqual(['Shared plan']);
    expect(inCloud()).toEqual([SHARED, `${SHARED}/releases/rs`]);
    expect(aboutLeaving()).toBe(false);
  });

  it('made: signed out, this browser’s projects stay, and nothing is said', async () => {
    const answer = await annLeaves();
    await nowSignedIn(null);
    expect(leaveDialog()).toBeNull();
    await answer();
    await settle(A_SAVE);
    expect(names()).toEqual(['Browser one', 'Browser two']);
    expect(aboutLeaving()).toBe(false);
  });
});

describe('a Leave answered late, but in its own session', () => {
  it('made: the project goes, and the page says so', async () => {
    const answer = await annLeaves();
    await answer();
    await settle(A_SAVE);
    expect(names()).toEqual(['Account one']);
    expect(document.body.textContent).toContain('You left “Shared plan”.');
    expect(leaveDialog()).toBeNull();
    expect(inCloud()).toEqual([SHARED, `${SHARED}/releases/rs`]);
  });

  it('refused: the project stays, and the page says why', async () => {
    const answer = await annLeaves({ refused: true });
    await answer();
    await settle(A_SAVE);
    expect(names()).toEqual(['Account one', 'Shared plan']);
    expect(document.body.textContent).toContain('You couldn’t leave “Shared plan”: the server refused it. Nothing was changed.');
    expect(leaveDialog()).toBeNull();
  });
});
