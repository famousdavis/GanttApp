// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The move offer and the notices about it (v0.40.0; T5): when it opens by itself, what it lists, and every word and
// button of it, through the app's page.

import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../../../test/account/fakeCloud')).cloud.firestore);
vi.mock('firebase/auth', async () => (await import('../../../test/account/fakeCloud')).cloud.firebaseAuth);
vi.mock('../../../lib/firebase', async () => (await import('../../../test/account/firebaseModule')).firebaseModule);

import Home from '../../../../pages/index';
import { cloud, fakeUser } from '../../../test/account/fakeCloud';
import { claims } from '../../../test/account/firebaseModule';
import { signedInBefore } from '../../../test/account/newPage';
import {
  BROWSER, live, movedPaths, names, openPage, release, rename, seed, settle, signIn, storedNames, uploadKeys,
} from '../../../test/account/accountPage';
import { TOS_VERSION } from '../../../lib/version';
import {
  ACCOUNT_SIGNED_IN_TITLE, CLOSE, DONT_SHOW_AGAIN, GOT_IT, KEEP_A_COPY, KEEP_A_COPY_NOTE, KEPT_COPY_MARKER,
  MAY_ALREADY_BE_IN_ACCOUNT, MOVING, NOT_NOW, REASON_FAILED, REASON_UNREACHABLE, REASON_UNREADABLE, REVIEW, SELECT_ALL, SIGN_OUT,
  candidatesText, couldNotMoveText, firstVisitText, fromSharedItem, moveButton, movedLine, movedText, plainText,
  unsentChangesTo, uploadText, uploadTitle,
} from '../../../lib/spert-account';
import { signOutByChoice } from '../lib/controller';
import { hold } from '../lib/holds';
import { recordsFor } from '../lib/records';
import { getSession } from '../lib/sessionStore';
import { GA_WORDS } from '../lib/words';

const INVITE = 'ganttapp_pending_invite_token';
const OLD_MODE = 'ganttapp_acct:oldMode';
const chip = () => document.querySelector<HTMLButtonElement>('[data-sf="chip"]')!;
const offer = () => screen.queryByRole('dialog', { name: uploadTitle(GA_WORDS) });
const button = (name: string | RegExp, inside: HTMLElement = document.body) => within(inside).getByRole('button', { name });
const click = async (el: HTMLElement) => { await act(async () => { fireEvent.click(el); }); await settle(30); };
const tick = (name: string | RegExp) => click(within(offer()!).getByRole('checkbox', { name }));
const notices = () => document.querySelector<HTMLElement>('[data-sf="notices"]')!;
/** What "Moving…" waits for, and the read after it. */
const moveDone = async () => { for (let i = 0; i < 100 && screen.queryByRole('button', { name: MOVING }); i++) await settle(20); await settle(30); };
const move = async (n: number) => { await click(button(moveButton(n, GA_WORDS), offer()!)); await moveDone(); };
async function restoreAs(uid: string) {
  signedInBefore();
  cloud.auth.currentUser = fakeUser(uid);
  await openPage(Home);
  await settle(30);
}
const review = () => click(button(REVIEW, notices()));
const setBrowser = (data: object) => localStorage.setItem('ganttAppData', JSON.stringify(data));

beforeEach(() => {
  seed();
  claims.answer = null;
  window.history.replaceState(null, '', '/');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('when it opens by itself (T5)', () => {
  it('after a sign-in here, for a project this person just worked on, in place of the Account dialog', async () => {
    await openPage(Home);
    await rename('b1', 'Mine, just now');
    await click(chip());
    await signIn('ann');
    await settle(50);
    expect(offer()).toBeInTheDocument();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(document.activeElement).toBe(within(offer()!).getByRole('heading'));
    expect(offer()).toHaveTextContent('Mine, just now');
    expect(offer()).not.toHaveTextContent(plainText(firstVisitText(GA_WORDS)));
  });

  it('not for what others left here: the Account dialog and the line say how many', async () => {
    await openPage(Home);
    await click(chip());
    await signIn('ann');
    await settle(50);
    expect(offer()).toBeNull();
    const account = screen.getByRole('dialog', { name: ACCOUNT_SIGNED_IN_TITLE });
    expect(account).toHaveTextContent(candidatesText(2, GA_WORDS));
    expect(notices()).toHaveTextContent(candidatesText(2, GA_WORDS));
    await click(button(REVIEW, account));
    expect(screen.getAllByRole('dialog')).toEqual([offer()]);
    expect(document.activeElement).toBe(within(offer()!).getByRole('heading'));
    await click(button(NOT_NOW));
    expect(document.activeElement).toBe(chip());
  });

  it('not for one person\'s work after the next person signs in, nor after a sign-out', async () => {
    await openPage(Home);
    await rename('b1', 'Ann worked here');
    await signIn('ann');
    await settle(50);
    await click(button(NOT_NOW));
    await settle(250);
    await act(async () => { await signOutByChoice(); });
    await settle(30);
    await signIn('bob');
    await settle(50);
    expect(getSession().user?.uid).toBe('bob');
    expect(offer()).toBeNull();
    expect(notices()).toHaveTextContent(candidatesText(2, GA_WORDS));
  });

  it('for unsent changes held for this account, and for no other', async () => {
    const held = { project: { id: 'a1', name: 'Held for ann' }, releases: [release('x1', 'a1')], shared: true };
    setBrowser({ projects: [], releases: [] });
    expect(hold('ann', held)).not.toBeNull();
    await openPage(Home);
    await signIn('bob');
    await settle(50);
    expect(offer()).toBeNull();
    expect(document.body).not.toHaveTextContent('Held for ann');
    await settle(250);
    await act(async () => { await signOutByChoice(); });
    await settle(30);
    expect(names()).toEqual([]); // nor is it shown signed out
    await signIn('ann');
    await settle(50);
    expect(offer()).toHaveTextContent(`${unsentChangesTo('Held for ann')}${fromSharedItem(GA_WORDS)}`);
  });

  it('not when a session is only restored, even with unsent changes held for it', async () => {
    hold('ann', { project: { id: 'a1', name: 'Held for ann' }, releases: [], shared: false });
    await restoreAs('ann');
    expect(offer()).toBeNull();
    expect(notices()).toHaveTextContent(candidatesText(3, GA_WORDS));
  });

  it('not after a sign-in the Terms ended, for the next person', async () => {
    await openPage(Home);
    await rename('b1', 'Worked on before the first sign-in');
    cloud.docs.set('users/ann', { tosVersion: '01-01-2020' });
    await act(async () => { cloud.report(fakeUser('ann')); }); // in another tab, before the new Terms
    await settle(30);
    expect(getSession()).toMatchObject({ status: 'signedOut', notice: { kind: 'terms' } });
    await signIn('bob');
    await settle(50);
    expect(getSession().user?.uid).toBe('bob');
    expect(offer()).toBeNull();
  });
});

describe('the first visit after the release (D10)', () => {
  const oldMode = (mode: string) => { signedInBefore(); localStorage.setItem(OLD_MODE, mode); };

  it('opens once, and explains what changed', async () => {
    oldMode('local-signed-in');
    cloud.auth.currentUser = fakeUser('ann');
    await openPage(Home);
    await settle(50);
    expect(offer()).toHaveTextContent(plainText(firstVisitText(GA_WORDS)));
    await click(button(NOT_NOW));
    await openPage(Home);
    await settle(50);
    expect(offer()).toBeNull();
  });

  it('is used up by a first visit with nothing to move', async () => {
    const all = localStorage.getItem('ganttAppData')!;
    setBrowser({ projects: [], releases: [] });
    oldMode('local-signed-in');
    cloud.auth.currentUser = fakeUser('ann');
    await openPage(Home);
    await settle(50);
    localStorage.setItem('ganttAppData', all);
    await openPage(Home);
    await settle(50);
    expect(offer()).toBeNull();
  });

  it('is not for a browser that was on cloud storage, nor for a person who signs in by hand', async () => {
    oldMode('cloud');
    cloud.auth.currentUser = fakeUser('ann');
    await openPage(Home);
    await settle(50);
    expect(offer()).toBeNull();
    cleanup();
    seed();
    localStorage.setItem(OLD_MODE, 'local-signed-in');
    await openPage(Home);
    await signIn('ann');
    await settle(50);
    expect(offer()).toBeNull();
  });

  it('waits for a visit with no invitation, and is not used up by one', async () => {
    oldMode('local-signed-in');
    sessionStorage.setItem(INVITE, 'tok');
    claims.answer = async () => [];
    cloud.auth.currentUser = fakeUser('ann');
    await openPage(Home);
    await settle(80);
    expect(offer()).toBeNull();
    expect(localStorage.getItem(OLD_MODE)).toBe('local-signed-in');
    expect(sessionStorage.getItem(INVITE)).toBeNull();
    await openPage(Home);
    await settle(50);
    expect(offer()).toHaveTextContent(plainText(firstVisitText(GA_WORDS)));
  });

  it('a sign-in from an invitation shows what was claimed first, and then the offer', async () => {
    let answer: (rows: { modelId: string; modelName: string; appId: string }[]) => void = () => {};
    claims.answer = () => new Promise((resolve) => { answer = resolve; });
    sessionStorage.setItem(INVITE, 'tok');
    await openPage(Home);
    await rename('b1', 'Mine, just now');
    await signIn('ann');
    await settle(50);
    expect(offer()).toBeNull();
    cloud.seedProject('c1', 'Claimed', 'zoe', 0, [], { ann: 'editor' });
    await act(async () => { answer([{ modelId: 'c1', modelName: 'Claimed', appId: 'ganttapp' }]); });
    await settle(400);
    expect(notices()).toHaveTextContent('You\'ve been added to: Claimed');
    expect(offer()).toBeInTheDocument();
  });
});

describe('choosing', () => {
  it('lists every project unticked, names the account, and moves only what is ticked', async () => {
    await restoreAs('ann');
    await review();
    expect(offer()).toHaveTextContent(uploadText('ann@example.test', GA_WORDS, false));
    within(offer()!).getAllByRole('checkbox').forEach((box) => {
      expect(box).not.toBeChecked();
      expect(box).toHaveAttribute('name');
    });
    expect(button(moveButton(0, GA_WORDS), offer()!)).toBeDisabled();
    await tick(SELECT_ALL);
    expect(button(moveButton(2, GA_WORDS), offer()!)).toBeEnabled();
    await tick('Browser one');
    expect(within(offer()!).getByRole('checkbox', { name: SELECT_ALL })).not.toBeChecked();
    await move(1);
    expect(offer()).toHaveTextContent(movedText(1, 'ann@example.test', GA_WORDS));
    expect(names()).toEqual(['Account one', 'Browser two']);
    expect(storedNames()).toEqual(['Browser one', 'Browser two']); // until Close
    expect(within(offer()!).getByRole('checkbox', { name: new RegExp(`^${KEEP_A_COPY}`) })).not.toBeChecked();
    expect(offer()).toHaveTextContent(KEEP_A_COPY_NOTE);
    await click(button(CLOSE, offer()!.querySelector<HTMLElement>('button:last-child')!.parentElement!));
  });

  it('marks a project the account may already have, and leaves it out of the count', async () => {
    cloud.seedProject('b1', 'Another under its id', 'ann', 1);
    await restoreAs('ann');
    expect(notices()).toHaveTextContent(candidatesText(1, GA_WORDS));
    await review();
    expect(within(offer()!).getAllByRole('checkbox')).toHaveLength(3);
    const item = within(offer()!).getByText('Browser one').closest('li')!;
    expect(item).toHaveTextContent(MAY_ALREADY_BE_IN_ACCOUNT);
    expect(within(offer()!).getByText('Browser two').closest('li')).not.toHaveTextContent(MAY_ALREADY_BE_IN_ACCOUNT);
  });

  it('"Don\'t show again" takes the line away for this account alone, and "Review…" in the dialog still lists them', async () => {
    await restoreAs('ann');
    await click(button(DONT_SHOW_AGAIN, notices()));
    expect(notices()).not.toHaveTextContent(candidatesText(2, GA_WORDS));
    await openPage(Home);
    await settle(50);
    expect(notices()).not.toHaveTextContent(candidatesText(2, GA_WORDS));
    await click(chip());
    await click(button(REVIEW));
    expect(offer()).toHaveTextContent('Browser one');
    cleanup();
    cloud.auth.currentUser = fakeUser('bob');
    await openPage(Home);
    await settle(50);
    expect(notices()).toHaveTextContent(candidatesText(2, GA_WORDS));
  });

  it('cannot be closed while it is moving', async () => {
    await restoreAs('ann');
    await review();
    await tick('Browser one');
    let go = () => {};
    cloud.ctl.beforeWrite = (paths) => (paths.some((p) => movedPaths().indexOf(p) < 0 && /^ganttapp_projects\/[^/]+$/.test(p) && !p.endsWith('/a1'))
      ? new Promise<void>((r) => { go = r; }) : undefined);
    await click(button(moveButton(1, GA_WORDS), offer()!));
    expect(button(MOVING)).toBeDisabled();
    fireEvent.keyDown(offer()!, { key: 'Escape' });
    fireEvent.mouseDown(screen.getByTestId('account-backdrop'));
    await settle(10);
    expect(offer()).toBeInTheDocument();
    expect(button(NOT_NOW)).toBeDisabled();
    cloud.ctl.beforeWrite = null;
    await act(async () => { go(); });
    await moveDone();
    expect(offer()).toHaveTextContent(movedText(1, 'ann@example.test', GA_WORDS));
  });
});

describe('the result', () => {
  const closeButton = () => within(offer()!).getAllByRole('button', { name: CLOSE }).pop()!; // not the ×
  async function moveOne(name = 'Browser one') {
    await restoreAs('ann');
    await review();
    await tick(name);
    await move(1);
  }

  it('Close takes the copy away and says so signed out, until "Got it"', async () => {
    await moveOne();
    await click(closeButton());
    await settle(50);
    expect(storedNames()).toEqual(['Browser two']);
    expect(uploadKeys()).toEqual([]);
    expect(document.activeElement).toBe(chip());
    await settle(250);
    await click(chip());
    await click(button(SIGN_OUT));
    const line = movedLine(1, new Date().toLocaleDateString(), GA_WORDS);
    expect(notices()).toHaveTextContent(line);
    const notice = within(notices()).getByText(line).closest<HTMLElement>('[role="status"]')!;
    expect(notice).toHaveClass('sf-notice--info');
    await click(button(GOT_IT, notice));
    expect(notices()).not.toHaveTextContent(line);
    await openPage(Home);
    expect(notices()).not.toHaveTextContent(line);
  });

  it('× closes it as Close does, without a copy', async () => {
    await moveOne();
    await click(within(offer()!).getAllByRole('button', { name: CLOSE })[0]);
    await settle(50);
    expect(storedNames()).toEqual(['Browser two']);
  });

  // L-3: the box's state goes with every way of closing, and each result screen starts with it unticked (D21).
  const ways: [string, () => Promise<void>][] = [
    ['Close', () => click(closeButton())],
    ['×', () => click(within(offer()!).getAllByRole('button', { name: CLOSE })[0])],
    ['Escape', async () => { await act(async () => { fireEvent.keyDown(offer()!, { key: 'Escape' }); }); await settle(30); }],
    ['the backdrop', async () => { await act(async () => { fireEvent.mouseDown(screen.getByTestId('account-backdrop')); }); await settle(30); }],
  ];
  const keepBox = () => within(offer()!).getByRole('checkbox', { name: new RegExp(`^${KEEP_A_COPY}`) });

  it.each(ways)('"Keep a copy" ticked, closed by %s: both copies stay here, marked kept (L-3)', async (_, close) => {
    await restoreAs('ann');
    await review();
    await tick(SELECT_ALL);
    await move(2);
    await tick(new RegExp(`^${KEEP_A_COPY}`));
    await close();
    await settle(50);
    expect(offer()).toBeNull();
    expect(storedNames()).toEqual(['Browser one', 'Browser two']);
    expect(recordsFor('ann').map((r) => [r.id, r.record.state])).toEqual([['b1', 'kept'], ['b2', 'kept']]);
  });

  it.each(ways)('"Keep a copy" not ticked, closed by %s: both copies leave this browser (L-3)', async (_, close) => {
    await restoreAs('ann');
    await review();
    await tick(SELECT_ALL);
    await move(2);
    expect(keepBox()).not.toBeChecked();
    await close();
    await settle(50);
    expect(offer()).toBeNull();
    expect(storedNames()).toEqual([]);
    expect(uploadKeys()).toEqual([]);
  });

  it('a second move after a first one kept starts with the box unticked (L-3, D21)', async () => {
    await moveOne('Browser one');
    await tick(new RegExp(`^${KEEP_A_COPY}`));
    await click(closeButton());
    await settle(50);
    await review();
    await tick('Browser two');
    await move(1);
    expect(keepBox()).not.toBeChecked();
    await click(closeButton());
    await settle(50);
    expect(storedNames()).toEqual(['Browser one']);
  });

  it('"Keep a copy" leaves it here, marked signed out', async () => {
    await moveOne('Browser two');
    await tick(new RegExp(`^${KEEP_A_COPY}`));
    await click(closeButton());
    await settle(50);
    expect(storedNames()).toEqual(['Browser one', 'Browser two']);
    expect(notices()).toHaveTextContent(candidatesText(1, GA_WORDS));
    await settle(250);
    await click(chip());
    await click(button(SIGN_OUT));
    expect(screen.getAllByText(KEPT_COPY_MARKER)).toHaveLength(1);
    expect(notices()).not.toHaveTextContent('moved from this browser');
  });

  it('says which did not move, and why', async () => {
    await restoreAs('ann');
    await review();
    await tick(SELECT_ALL);
    const { writeBatch } = cloud.firestore;
    let n = 0;
    cloud.firestore.writeBatch = (i) => {
      const b = writeBatch(i);
      return { ...b, commit: () => { n += 1; return n === 1 ? Promise.reject(Object.assign(new Error('x'), { code: 'permission-denied' })) : b.commit(); } };
    };
    try {
      await move(2);
    } finally {
      cloud.firestore.writeBatch = writeBatch;
    }
    expect(offer()).toHaveTextContent(movedText(1, 'ann@example.test', GA_WORDS));
    expect(offer()).toHaveTextContent(`${couldNotMoveText(1, GA_WORDS)}Browser one: ${REASON_FAILED}`);
    await click(closeButton());
    await settle(50);
    expect(storedNames()).toEqual(['Browser one']);
    expect(notices()).toHaveTextContent(candidatesText(1, GA_WORDS)); // it can be chosen again
  });

  it('with no answer from the account, the first says so and the rest at once (R4-09)', async () => {
    await restoreAs('ann');
    await review();
    await tick(SELECT_ALL);
    await settle(250);
    cloud.ctl.online = false;
    await move(2);
    expect(offer()).not.toHaveTextContent(movedText(1, 'ann@example.test', GA_WORDS));
    expect(offer()).toHaveTextContent(
      `${couldNotMoveText(2, GA_WORDS)}Browser one: ${REASON_UNREACHABLE}Browser two: ${REASON_UNREACHABLE}`,
    );
    expect(within(offer()!).queryByRole('checkbox')).toBeNull();
    await click(closeButton());
    expect(storedNames()).toEqual(BROWSER.projects.map((p) => p.name));
  });

  it('a project that can no longer be read here says so', async () => {
    await restoreAs('ann');
    await review();
    await tick('Browser one');
    localStorage.setItem('ganttAppData', '{"projects":[');
    await move(1);
    expect(offer()).toHaveTextContent(`Browser one: ${REASON_UNREADABLE}`);
  });

  it('stays through a reload of the account, with its answer (1f)', async () => {
    await moveOne();
    await tick(new RegExp(`^${KEEP_A_COPY}`));
    const before = offer()!;
    cloud.seedProject('c1', 'Claimed', 'zoe', 0, [], { ann: 'editor' });
    await settle(250);
    await act(async () => { window.dispatchEvent(new CustomEvent('spert:models-changed', { detail: { claimed: [{ modelId: 'c1', modelName: 'Claimed', appId: 'ganttapp' }] } })); });
    await settle(300);
    expect(live.page.data.projects.map((p) => p.name)).toContain('Claimed');
    expect(offer()).toBe(before);
    expect(within(offer()!).getByRole('checkbox')).toBeChecked();
  });
});

it('the line shows on Projects only, and not while the account cannot be reached', async () => {
  await restoreAs('ann');
  expect(notices()).toHaveTextContent(candidatesText(2, GA_WORDS));
  await click(within(document.querySelector<HTMLElement>('[data-sf="nav"]')!).getByRole('button', { name: 'Settings' }));
  expect(notices()).not.toHaveTextContent(candidatesText(2, GA_WORDS));
  cleanup();
  cloud.ctl.online = false;
  localStorage.setItem('spert_tos_accepted_version', TOS_VERSION);
  await openPage(Home);
  await settle(50);
  expect(live.page.unreachable).toBe(true);
  expect(notices()).not.toHaveTextContent(candidatesText(2, GA_WORDS));
});
