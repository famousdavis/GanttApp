// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Every way a session begins and ends (v0.40.0; T2, T3, T6, T7, T9, T11, T13), through the app's own pages: the chip, the
// Account dialog, the Terms dialog and the invitation banner, over the in-memory cloud.

import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../../../test/account/fakeCloud')).cloud.firestore);
vi.mock('firebase/auth', async () => (await import('../../../test/account/fakeCloud')).cloud.firebaseAuth);
vi.mock('../../../lib/firebase', async () => (await import('../../../test/account/firebaseModule')).firebaseModule);

import Home from '../../../../pages/index';
import NotFoundPage from '../../../../pages/404';
import { cloud, fakeUser } from '../../../test/account/fakeCloud';
import { build, claims } from '../../../test/account/firebaseModule';
import { signedInBefore } from '../../../test/account/newPage';
import { BROWSER, live, names, openPage, rename, seed, settle, signIn, stored, storedNames } from '../../../test/account/accountPage';
import { TOS_VERSION } from '../../../lib/version';
import {
  ACCOUNT_SIGNED_IN_TITLE, ACCOUNT_SIGNED_OUT_TITLE, CONTINUE_WITHOUT_SIGNING_IN, GOT_IT, NO_FIREBASE_TEXT,
  RESTORE_TIMEOUT_TEXT, SIGN_IN_WITH_GOOGLE, SIGN_IN_WITH_MICROSOFT, SIGN_OUT, TERMS_ACCEPT, TERMS_CANCEL, TERMS_CHECKBOX,
  TRY_AGAIN, accountSavedText, accountSignedOutText, chipAccessibleName, invitationSignedOutText, plainText, signInErrorMessage,
  signedOutAnnouncement, signedOutElsewhereNotice, termsSignOutNotice, type Provider,
} from '../../../lib/spert-account';
import { getAccountState } from '../lib/phase';
import { sessionGeneration } from '../lib/sessionEnd';
import { getSession } from '../lib/sessionStore';
import { termsCheck } from '../lib/terms';
import { heldFor } from '../lib/holds';
import { GA_WORDS } from '../lib/words';

const ACCEPTED = 'spert_tos_accepted_version';
const INVITE = 'ganttapp_pending_invite_token';
const HINT = 'ganttapp_acct:hint';

const chip = () => document.querySelector<HTMLButtonElement>('[data-sf="chip"]')!;
const button = (name: string | RegExp, inside: HTMLElement = document.body) => within(inside).getByRole('button', { name });
const click = async (el: HTMLElement) => { await act(async () => { fireEvent.click(el); }); await settle(20); };
const dialog = (name: string) => screen.queryByRole('dialog', { name });
const text = () => document.body.textContent!;
const currentTab = () => document.querySelector('[data-sf="nav"] [aria-current="page"]')?.textContent;
const tab = (name: string) => click(within(document.querySelector<HTMLElement>('[data-sf="nav"]')!).getByRole('button', { name }));
const notices = () => document.querySelector<HTMLElement>('[data-sf="notices"]')!;
const report = async (uid: string | null) => {
  await act(async () => { cloud.report(uid ? fakeUser(uid) : null); });
  await settle(20);
};
/** The person comes back to a page whose session was kept. */
async function restoreAs(uid: string) {
  signedInBefore();
  cloud.auth.currentUser = fakeUser(uid);
  await openPage(Home);
  await settle(20);
}
/** What a person does: the chip, a button, and the Terms when the browser asks for them. */
async function signInByHand(uid: string, provider: Provider = 'google') {
  cloud.nextUser(fakeUser(uid));
  await click(chip());
  await click(button(provider === 'google' ? SIGN_IN_WITH_GOOGLE : SIGN_IN_WITH_MICROSOFT));
  if (!screen.queryByLabelText(TERMS_CHECKBOX)) return;
  await click(screen.getByLabelText(TERMS_CHECKBOX));
  await click(button(TERMS_ACCEPT));
}
async function signOutByHand() {
  await settle(250); // the save each listener's first delivery queues
  await click(chip());
  await click(button(SIGN_OUT));
}

// No step may reload the page or leave it (T9): the address's own functions are replaced for every test here.
const left = vi.fn();
beforeEach(() => {
  seed();
  build.firebase = true;
  claims.answer = null;
  left.mockClear();
  window.history.replaceState(null, '', '/');
  const here = window.location;
  vi.stubGlobal('location', {
    get href() { return here.href; }, get search() { return here.search; }, get pathname() { return here.pathname; },
    get hash() { return here.hash; }, get origin() { return here.origin; }, get protocol() { return here.protocol; }, get host() { return here.host; },
    reload: () => left('reload'), assign: (to: string) => left(to), replace: (to: string) => left(to),
  });
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  expect(left).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('the chip and its dialog (T7)', () => {
  it('signed out: says where the projects are, and opens the sign-in dialog', async () => {
    await openPage(Home);
    expect(chip()).toHaveTextContent('Local onlySign in');
    expect(chip()).toHaveAccessibleName(chipAccessibleName('signedOut', ''));
    await click(chip());
    expect(dialog(ACCOUNT_SIGNED_OUT_TITLE)).toBeInTheDocument();
    expect(text()).toContain(plainText(accountSignedOutText(GA_WORDS)));
    expect(getSession().status).toBe('signedOut');
  });

  it('signed in: names the person, and opens the Account dialog', async () => {
    await restoreAs('ann');
    expect(chip()).toHaveTextContent('ann');
    await click(chip());
    const d = dialog(ACCOUNT_SIGNED_IN_TITLE)!;
    expect(d).toHaveTextContent('ann Person');
    expect(d).toHaveTextContent('ann@example.test');
    expect(d).toHaveTextContent(accountSavedText(GA_WORDS));
  });

  it('while the sign-in is checked: is there, opens nothing, and the page shows neither place\'s projects', async () => {
    signedInBefore();
    cloud.auth.currentUser = fakeUser('ann');
    await openPage(Home, { report: false });
    expect(chip()).toHaveTextContent('Account');
    expect(chip()).toHaveAttribute('aria-disabled', 'true');
    await click(chip());
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(text()).toContain('Loading...');
    expect(text()).not.toContain('Browser one');
  });

  it('takes its whole look from the frame, in every state', async () => {
    const plain = () => {
      expect(chip()).toHaveClass('sf-chip');
      expect(chip()).toHaveAttribute('data-sf-account', '1');
      expect(chip()).not.toHaveAttribute('style');
    };
    signedInBefore();
    await openPage(Home, { report: false });
    plain();
    await report('ann');
    plain();
    await report(null);
    plain();
  });

  it('a build with no Firebase is signed out at once, even where a session had been, and says why', async () => {
    build.firebase = false;
    signedInBefore();
    await openPage(Home, { report: false });
    expect(names()).toEqual(['Browser one', 'Browser two']);
    await click(chip());
    expect(button(SIGN_IN_WITH_GOOGLE)).toBeDisabled();
    expect(button(SIGN_IN_WITH_MICROSOFT)).toBeDisabled();
    expect(text()).toContain(NO_FIREBASE_TEXT);
  });

  it('on the 404 page: opens the dialog there, and neither a sign-in nor a sign-out leaves the page', async () => {
    await openPage(NotFoundPage);
    await signInByHand('ann');
    expect(getSession().status).toBe('signedIn');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Page not found');
    expect(dialog(ACCOUNT_SIGNED_IN_TITLE)).toBeInTheDocument();
    await settle(250);
    await click(button(SIGN_OUT));
    expect(getSession().status).toBe('signedOut');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Page not found');
  });
});

describe('starting a sign-in (T11)', () => {
  const dialogPlace = async () => { await openPage(Home); await click(chip()); return dialog(ACCOUNT_SIGNED_OUT_TITLE)!; };
  const bannerPlace = async () => {
    window.history.replaceState(null, '', '/?invite=tok-1');
    await openPage(Home);
    expect(notices()).toHaveTextContent(plainText(invitationSignedOutText(GA_WORDS)));
    return notices();
  };

  describe.each([['the Account dialog', dialogPlace], ['the invitation banner', bannerPlace]] as const)('from %s', (_n, place) => {
    it('asks for the Terms first, and opens no window until they are accepted', async () => {
      cloud.nextUser(fakeUser('ann'));
      await place();
      await click(button(SIGN_IN_WITH_GOOGLE));
      expect(cloud.providers).toHaveLength(0);
      expect(button(TERMS_ACCEPT)).toBeDisabled();
      await click(button(TERMS_CANCEL));
      expect(localStorage.getItem(ACCEPTED)).toBeNull();
      expect(cloud.providers).toHaveLength(0);
      await click(button(SIGN_IN_WITH_GOOGLE));
      expect(screen.getByLabelText(TERMS_CHECKBOX)).not.toBeChecked(); // each time anew
      await click(screen.getByLabelText(TERMS_CHECKBOX));
      await click(button(TERMS_ACCEPT));
      expect(cloud.providers).toHaveLength(1);
      expect(getSession()).toMatchObject({ status: 'signedIn', user: { uid: 'ann' } });
      expect(cloud.data('users/ann')).toMatchObject({ tosVersion: TOS_VERSION, appId: 'ganttapp' });
    });

    it('always asks which account, with either provider', async () => {
      cloud.failPopup('auth/popup-blocked');
      const at = await place();
      localStorage.setItem(ACCEPTED, TOS_VERSION);
      await click(button(SIGN_IN_WITH_GOOGLE, at));
      localStorage.setItem(ACCEPTED, TOS_VERSION);
      await click(button(SIGN_IN_WITH_MICROSOFT, at));
      expect(cloud.providers.map((p) => p.params)).toEqual([{ prompt: 'select_account' }, { prompt: 'select_account' }]);
    });

    it.each([
      ['auth/popup-blocked', 'google'], ['auth/popup-closed-by-user', 'microsoft'], ['auth/account-exists-with-different-credential', 'google'],
      ['auth/network-request-failed', 'microsoft'], ['auth/something-new', 'google'],
    ] as const)('says what went wrong in the shared words, and asks for the Terms again (%s)', async (code, provider) => {
      cloud.failPopup(code);
      const at = await place();
      localStorage.setItem(ACCEPTED, TOS_VERSION);
      await click(button(provider === 'google' ? SIGN_IN_WITH_GOOGLE : SIGN_IN_WITH_MICROSOFT, at));
      expect(at).toHaveTextContent(plainText(signInErrorMessage(code, provider, GA_WORDS)!));
      expect(localStorage.getItem(ACCEPTED)).toBeNull();
      await click(button(SIGN_IN_WITH_GOOGLE, at));
      expect(screen.getByLabelText(TERMS_CHECKBOX)).toBeInTheDocument();
    });

    it('a window closed with Google says nothing', async () => {
      cloud.failPopup('auth/popup-closed-by-user');
      const at = await place();
      localStorage.setItem(ACCEPTED, TOS_VERSION);
      const before = at.textContent;
      await click(button(SIGN_IN_WITH_GOOGLE, at));
      expect(at.textContent).toBe(before);
    });
  });

  it('keeps the person signed in when the record of their agreement cannot be written, says so, and writes it next time', async () => {
    await openPage(Home);
    const set = cloud.firestore.setDoc;
    cloud.firestore.setDoc = (r, ...rest) => (r.path === 'users/ann' ? Promise.reject(Object.assign(new Error('x'), { code: 'unavailable' })) : set(r, ...rest));
    try {
      await signInByHand('ann');
      expect(dialog(ACCOUNT_SIGNED_IN_TITLE)).toHaveTextContent(plainText(signInErrorMessage('spert/setup-failed', 'google', GA_WORDS)!));
      expect(getSession().status).toBe('signedIn');
      expect(JSON.parse(localStorage.getItem('ganttapp_acct:tosPending')!)).toEqual({ uid: 'ann', version: TOS_VERSION });
    } finally {
      cloud.firestore.setDoc = set;
    }
    // The next visit: the owed record is this person's pass, though the stored acceptance has gone.
    localStorage.removeItem(ACCEPTED);
    cloud.auth.currentUser = fakeUser('ann');
    await openPage(Home);
    await settle(20);
    expect(getSession()).toMatchObject({ status: 'signedIn', setupFailed: false });
    expect(cloud.data('users/ann')).toMatchObject({ tosVersion: TOS_VERSION });
    expect(localStorage.getItem('ganttapp_acct:tosPending')).toBeNull();
  });

  it('an owed record is no pass for anyone else', async () => {
    signedInBefore();
    localStorage.removeItem(ACCEPTED);
    localStorage.setItem('ganttapp_acct:tosPending', JSON.stringify({ uid: 'ann', version: TOS_VERSION }));
    cloud.auth.currentUser = fakeUser('bob');
    await openPage(Home);
    await settle(20);
    expect(getSession()).toMatchObject({ status: 'signedOut', notice: { kind: 'terms' } });
    expect(cloud.data('users/bob')).toBeUndefined();
  });
});

describe('becoming signed in over this browser\'s projects (T13)', () => {
  it('goes to Projects from any tab, and back to Projects at the sign-out', async () => {
    await openPage(Home);
    await tab('Settings');
    expect(currentTab()).toBe('Settings');
    await signInByHand('ann');
    expect(currentTab()).toBe('Projects');
    await tab('Settings');
    await settle(250);
    await click(button(SIGN_OUT)); // the dialog is still open
    expect(currentTab()).toBe('Projects');
    expect(names()).toEqual(['Browser one', 'Browser two']);
  });

  it('saves an edit still in a field, and one just made, in this browser and nowhere else', async () => {
    await openPage(Home);
    localStorage.setItem(ACCEPTED, TOS_VERSION); // the other tab's
    await tab('Settings');
    const field = document.querySelector<HTMLInputElement>('input[name="exportAttributionName"], input[autocomplete="name"]')!;
    await act(async () => { field.focus(); fireEvent.change(field, { target: { value: 'Typed, not left' } }); });
    await act(async () => {
      live.page.updateData((d) => ({ ...d, projects: d.projects.map((p) => (p.id === 'b1' ? { ...p, name: 'Just renamed' } : p)) }));
      cloud.report(fakeUser('ann')); // signed in, in another tab
    });
    await settle(300);
    expect(getSession().status).toBe('signedIn');
    const here = JSON.parse(stored()!);
    expect(here.projects.map((p: { name: string }) => p.name)).toEqual(['Just renamed', 'Browser two']);
    expect(here.exportAttribution.name).toBe('Typed, not left');
    expect(names()).toEqual(['Account one']);
    expect(JSON.stringify(Array.from(cloud.docs))).not.toMatch(/Just renamed|Typed, not left|Browser/);
  });

  it('shows an empty account as empty, while its list is read and after', async () => {
    let answer = () => {};
    cloud.ctl.beforeRead = (path) => (path === 'ganttapp_projects' ? new Promise<void>((r) => { answer = r; }) : undefined);
    await openPage(Home);
    localStorage.setItem(ACCEPTED, TOS_VERSION);
    const before = stored();
    await report('bob'); // an account with no project
    expect(live.page.data.projects).toEqual([]);
    // Anything that changed the data now has no place to go.
    await act(async () => { live.page.updateData((d) => ({ ...d, projects: [{ id: 'stray', name: 'Stray' }] })); });
    await settle(300);
    await act(async () => { answer(); });
    await settle(300);
    expect(getSession().user?.uid).toBe('bob');
    expect(names()).toEqual([]);
    expect(text()).not.toContain('Browser one');
    expect(stored()).toBe(before);
    expect(cloud.names('bob')).toEqual([]);
  });
});

describe('the end of a session (T6)', () => {
  it('by choice: the dialog closes, focus is on the chip, it is announced, and the invitation goes', async () => {
    await restoreAs('ann');
    sessionStorage.setItem(INVITE, 'tok-2');
    await signOutByHand();
    expect(getSession()).toMatchObject({ status: 'signedOut', notice: null, dialogOpen: false });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(chip());
    expect(text()).toContain(signedOutAnnouncement(GA_WORDS));
    expect(sessionStorage.getItem(INVITE)).toBeNull();
    expect([localStorage.getItem(ACCEPTED), localStorage.getItem(HINT)]).toEqual([null, null]);
    expect(notices().textContent).not.toContain(GOT_IT + GOT_IT);
  });

  it('elsewhere: a notice, until "Got it", and the invitation stays', async () => {
    await restoreAs('ann');
    sessionStorage.setItem(INVITE, 'tok-2');
    await report(null);
    const notice = Array.from(notices().querySelectorAll<HTMLElement>('[role="status"]')).find((n) => n.textContent!.includes(signedOutElsewhereNotice(GA_WORDS)))!;
    expect(notice).toHaveClass('sf-notice--caution');
    expect(sessionStorage.getItem(INVITE)).toBe('tok-2');
    await click(button(GOT_IT, notice));
    expect(text()).not.toContain(signedOutElsewhereNotice(GA_WORDS));
  });

  it('because the Terms changed: a notice, and this browser\'s projects', async () => {
    localStorage.setItem(HINT, '1');
    cloud.docs.set('users/ann', { tosVersion: '01-01-2020' });
    cloud.auth.currentUser = fakeUser('ann');
    await openPage(Home);
    await settle(20);
    expect(notices()).toHaveTextContent(termsSignOutNotice(GA_WORDS));
    expect(names()).toEqual(['Browser one', 'Browser two']);
    expect(cloud.auth.currentUser).toBeNull();
  });

  it('a page that opens signed out says nothing about a session, though one had been here', async () => {
    signedInBefore();
    await openPage(Home);
    await settle(20);
    expect(getSession()).toMatchObject({ status: 'signedOut', notice: null });
    expect([localStorage.getItem(ACCEPTED), localStorage.getItem(HINT)]).toEqual([null, null]);
  });

  it('a change of person keeps the second person\'s acceptance and session, and drops only the first\'s owed record', async () => {
    await restoreAs('ann');
    sessionStorage.setItem(INVITE, 'tok-ann');
    localStorage.setItem('ganttapp_acct:tosPending', JSON.stringify({ uid: 'bob', version: TOS_VERSION }));
    await rename('a1', 'Ann\'s unsaved name');
    await report('bob');
    expect(getSession()).toMatchObject({ status: 'signedIn', user: { uid: 'bob' }, notice: null });
    expect([localStorage.getItem(ACCEPTED), localStorage.getItem(HINT)]).toEqual([TOS_VERSION, '1']);
    expect(cloud.data('users/bob')).toMatchObject({ tosVersion: TOS_VERSION }); // bob's owed record was kept, and written
    expect(sessionStorage.getItem(INVITE)).toBeNull();
    expect(heldFor('ann').map(({ held }) => held.name)).toEqual(['Ann\'s unsaved name']);
    expect(heldFor('bob')).toEqual([]);
    expect(cloud.names('ann')).toEqual(['Account one']);
    // …and the first person's does go.
    localStorage.setItem('ganttapp_acct:tosPending', JSON.stringify({ uid: 'bob', version: TOS_VERSION }));
    await report('cat');
    expect(JSON.parse(localStorage.getItem('ganttapp_acct:tosPending') ?? 'null')).toBeNull();
  });

  it('a person who leaves while their Terms are being read is never signed in (C1)', async () => {
    localStorage.setItem(HINT, '1');
    cloud.docs.set('users/ann', { tosVersion: TOS_VERSION });
    let answer = () => {};
    cloud.ctl.beforeRead = (path) => (path === 'users/ann' ? new Promise<void>((r) => { answer = r; }) : undefined);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const opening = openPage(Home, { report: false });
    await vi.advanceTimersByTimeAsync(10);
    await opening;
    await act(async () => { cloud.report(fakeUser('ann')); });
    await act(async () => { await vi.advanceTimersByTimeAsync(8_000); });
    vi.useRealTimers();
    await click(button(CONTINUE_WITHOUT_SIGNING_IN));
    await act(async () => { answer(); });
    await settle(50);
    expect(getSession()).toMatchObject({ status: 'signedOut', user: null });
    expect(localStorage.getItem(ACCEPTED)).toBeNull(); // nor is the late answer stored
    expect(names()).toEqual(['Browser one', 'Browser two']);
  });
});

it('a Terms answer for a session that has ended is not stored (C1)', async () => {
  cloud.docs.set('users/ann', { tosVersion: TOS_VERSION });
  await openPage(Home);
  cloud.auth.currentUser = fakeUser('ann');
  const user = fakeUser('ann') as unknown as Parameters<typeof termsCheck>[0];
  expect(await termsCheck(user, sessionGeneration() - 1)).toBe(true);
  expect(localStorage.getItem(ACCEPTED)).toBeNull();
  expect(await termsCheck(user, sessionGeneration())).toBe(true);
  expect(localStorage.getItem(ACCEPTED)).toBe(TOS_VERSION);
});

describe('a sign-in that cannot be checked', () => {
  const wait = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
  async function stalled() {
    signedInBefore();
    cloud.auth.currentUser = fakeUser('ann');
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const opening = openPage(Home, { report: false });
    await vi.advanceTimersByTimeAsync(10);
    await opening;
  }

  it('says so after 8 s, starts the 8 s again at "Try again", and a late answer still signs in', async () => {
    await stalled();
    await wait(7_900);
    expect(text()).not.toContain(RESTORE_TIMEOUT_TEXT);
    await wait(200);
    expect(text()).toContain(RESTORE_TIMEOUT_TEXT);
    fireEvent.click(button(TRY_AGAIN));
    await wait(7_900);
    expect(text()).toContain('Loading...');
    await wait(200);
    expect(text()).toContain(RESTORE_TIMEOUT_TEXT);
    vi.useRealTimers();
    await report('ann');
    expect(getSession().status).toBe('signedIn');
    expect(text()).not.toContain(RESTORE_TIMEOUT_TEXT);
  });

  it('"Continue without signing in" shows this browser, ends the session auth still has, and keeps the invitation', async () => {
    cloud.docs.set('users/ann', { tosVersion: TOS_VERSION }); // nothing but the click keeps her out
    await stalled();
    sessionStorage.setItem(INVITE, 'tok-3');
    await wait(8_000);
    vi.useRealTimers();
    await click(button(CONTINUE_WITHOUT_SIGNING_IN));
    expect(text()).toContain('Loading...'); // auth has not answered
    await report('ann'); // its answer: the stored session, which the click keeps out
    await settle(20);
    expect(getSession()).toMatchObject({ status: 'signedOut', notice: null });
    expect(names()).toEqual(['Browser one', 'Browser two']);
    expect(cloud.auth.currentUser).toBeNull();
    expect(sessionStorage.getItem(INVITE)).toBe('tok-3');
    // Inverted in fix round 1 (L-2), and run since 1b against a fake whose authStateReady() waits for auth's first
    // answer, as the SDK's does. That answer is the restore's, handled above; a report after it is a sign-in made since,
    // here or in another tab, and a signed-out page follows it. Pinned until then as "an answer that comes later still".
    await report('ann');
    expect(getSession()).toMatchObject({ status: 'signedIn', user: { uid: 'ann' } });
    expect(cloud.auth.currentUser?.uid).toBe('ann');
  });

  it('after "Continue without signing in", the restore answering before auth is ready still signs out (L-2)', async () => {
    cloud.docs.set('users/ann', { tosVersion: TOS_VERSION });
    const real = cloud.auth.authStateReady;
    try {
      let ready: () => void = () => {};
      cloud.auth.authStateReady = () => new Promise<void>((r) => { ready = r; });
      await stalled();
      await wait(8_000);
      vi.useRealTimers();
      await click(button(CONTINUE_WITHOUT_SIGNING_IN));
      await report('ann'); // the restore, as the SDK gives it: to the listeners first
      await act(async () => { ready(); });
      await settle(30);
      expect(getSession().status).toBe('signedOut');
      expect(cloud.auth.currentUser).toBeNull();
      await report('ann'); // then another tab signs in, and is followed
      expect(getSession()).toMatchObject({ status: 'signedIn', user: { uid: 'ann' } });
    } finally {
      cloud.auth.authStateReady = real;
    }
  });

  it('after "Continue without signing in" when auth could not answer, its restore can still come, and stays out (L-2)', async () => {
    cloud.docs.set('users/ann', { tosVersion: TOS_VERSION });
    const real = cloud.auth.authStateReady;
    try {
      cloud.auth.authStateReady = async () => { throw Object.assign(new Error('auth/internal-error'), { code: 'auth/internal-error' }); };
      await stalled();
      await wait(8_000);
      vi.useRealTimers();
      await click(button(CONTINUE_WITHOUT_SIGNING_IN));
      await settle(20);
      expect(getSession().status).toBe('signedOut');
      await report('ann');
      expect(getSession().status).toBe('signedOut');
      expect(cloud.auth.currentUser).toBeNull();
    } finally {
      cloud.auth.authStateReady = real;
    }
  });
});

describe('what a session leaves in this browser', () => {
  /** Every key whose name or value holds something of the account's. */
  const traces = () => {
    const out: string[] = [];
    [localStorage, sessionStorage].forEach((s) => Object.keys(s).forEach((k) => {
      if (/ann|a1|x1|Account one|Account Setting/.test(`${k}=${s.getItem(k)}`)) out.push(k);
    }));
    return out;
  };

  it('nothing of the account, after it was shown, edited and signed out of (T3)', async () => {
    cloud.docs.set('ganttapp_settings/ann', { preparedBy: 'Account Setting', schemaVersion: 1 });
    await restoreAs('ann');
    expect(live.page.preparedBy).toBe('Account Setting');
    await rename('a1', 'Account one, renamed');
    await settle(300);
    expect(cloud.names('ann')).toEqual(['Account one, renamed']);
    expect(traces()).toEqual([]);
    await signOutByHand();
    expect(traces()).toEqual([]);
    // The check can fail: an id of the account's in any value is found.
    localStorage.setItem('ganttapp-planted', '{"last":"a1"}');
    expect(traces()).toEqual(['ganttapp-planted']);
  });

  // Fix round 1b (P4): T3 at every kind of ending, and at a cold boot that settles signed out. Each ends with the same
  // positive control as the test above: the enumerator finds an id of the account's planted in any value.
  const planted = () => {
    localStorage.setItem('ganttapp-planted', '{"last":"a1"}');
    expect(traces()).toEqual(['ganttapp-planted']);
  };
  async function shownAndEdited() {
    cloud.docs.set('ganttapp_settings/ann', { preparedBy: 'Account Setting', schemaVersion: 1 });
    cloud.docs.set('users/ann', { tosVersion: TOS_VERSION });
    await restoreAs('ann');
    expect(live.page.preparedBy).toBe('Account Setting');
    await rename('a1', 'Account one, renamed');
    await settle(300);
    expect(cloud.names('ann')).toEqual(['Account one, renamed']);
  }

  it('nothing of the account after a sign-out elsewhere (T3)', async () => {
    await shownAndEdited();
    await report(null);
    expect(getSession().status).toBe('signedOut');
    expect(traces()).toEqual([]);
    planted();
  });

  it('nothing of the first account after a change of person (T3)', async () => {
    await shownAndEdited();
    cloud.docs.set('users/bob', { tosVersion: TOS_VERSION });
    await report('bob');
    await settle(100);
    expect(getSession().user?.uid).toBe('bob');
    expect(traces()).toEqual([]);
    planted();
  });

  it('nothing of the account after a sign-out for the Terms (T3)', async () => {
    cloud.docs.set('ganttapp_settings/ann', { preparedBy: 'Account Setting', schemaVersion: 1 });
    cloud.docs.set('users/ann', { tosVersion: 'older' });
    localStorage.setItem(HINT, '1');
    cloud.auth.currentUser = fakeUser('ann');
    await openPage(Home);
    await settle(100);
    expect(getSession()).toMatchObject({ status: 'signedOut', notice: { kind: 'terms' } });
    expect(traces()).toEqual([]);
    planted();
  });

  it('nothing of the account after a cold boot that settles signed out (T3)', async () => {
    signedInBefore();
    cloud.auth.currentUser = null;
    await openPage(Home);
    await settle(50);
    expect(getSession().status).toBe('signedOut');
    expect(traces()).toEqual([]);
    planted();
  });

  it.each(['by choice', 'elsewhere'])('a project another tab saved here meanwhile stays, and is shown after a sign-out (%s)', async (how) => {
    await restoreAs('ann');
    const other = { ...BROWSER, projects: [...BROWSER.projects, { id: 'b3', name: 'From the other tab' }] };
    localStorage.setItem('ganttAppData', JSON.stringify(other));
    await rename('a1', 'Account one, edited');
    if (how === 'by choice') await signOutByHand();
    else await report(null);
    expect(JSON.parse(stored()!)).toEqual(other);
    expect(names()).toEqual(['Browser one', 'Browser two', 'From the other tab']);
  });

  // R-GA-1: a tab opened before v0.39.2 deletes both values when it hears of a sign-out. Modelled here on what that
  // release was seen to do beside this one, with both trees in one window (the release's evidence).
  it('an older tab\'s deletion at the sign-out takes nothing off this page, and the next change puts it all back', async () => {
    await restoreAs('ann');
    cloud.firebaseAuth.onAuthStateChanged(null, (u) => {
      if (!u) ['ganttAppData', 'ganttAppSnapshots'].forEach((k) => localStorage.removeItem(k));
    });
    await signOutByHand();
    expect(stored()).toBeNull();
    expect(names()).toEqual(['Browser one', 'Browser two']);
    await rename('b1', 'Browser one, again');
    expect(storedNames()).toEqual(['Browser one, again', 'Browser two']);
  });

  it('this browser\'s projects, snapshots, settings, theme and caution, byte for byte, through every turn (T2)', async () => {
    const KEPT = { 'gantt-theme': 'dark', 'ganttapp-suppress-local-warning': 'true', spert_firstRun_seen: 'true', 'ganttapp-storage-mode': 'cloud' };
    Object.entries(KEPT).forEach(([k, v]) => localStorage.setItem(k, v));
    const all = ['ganttAppData', 'ganttAppSnapshots', ...Object.keys(KEPT)];
    // The account has a project under the same id as one here, with other content.
    cloud.seedProject('b1', 'The account\'s own b1', 'ann', 1);
    const kept = () => all.map((k) => localStorage.getItem(k));
    const before = kept();
    await openPage(Home);
    for (let turn = 0; turn < 2; turn++) {
      await signInByHand('ann');
      expect(names()).toEqual(['Account one', 'The account\'s own b1']);
      await rename('b1', 'The account\'s own b1');
      await act(async () => { live.page.setPreparedBy(`Account ${turn}`); });
      expect(kept()).toEqual(before);
      await settle(300);
      await click(button(SIGN_OUT));
      expect(names()).toEqual(BROWSER.projects.map((p) => p.name));
      expect(live.page.preparedBy).toBe('Browser person');
      expect(kept()).toEqual(before);
    }
    await signIn('ann');
    cloud.auth.currentUser = fakeUser('ann');
    await openPage(Home); // a reload, signed in
    await settle(50);
    expect(names()).toEqual(['Account one', 'The account\'s own b1']);
    expect(live.page.preparedBy).toBe('Account 1');
    expect(kept()).toEqual(before);
    await report(null);
    expect(storedNames()).toEqual(['Browser one', 'Browser two']);
    expect(kept()).toEqual(before);
    expect(getAccountState().candidates).toEqual([]);
  });
});

describe('Export All (E9)', () => {
  const exported = async () => {
    const files: Blob[] = [];
    Object.assign(URL, { createObjectURL: (file: Blob) => { files.push(file); return 'blob:test'; }, revokeObjectURL: () => {} });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    await click(await screen.findByRole('button', { name: /export all/i }));
    expect(files).toHaveLength(1);
    const reader = new FileReader();
    const read = new Promise((done) => { reader.onload = done; });
    reader.readAsText(files[0]);
    await read;
    return JSON.parse(reader.result as string);
  };

  it('signed in: the account\'s whole workspace, marked so, with no account id in it', async () => {
    cloud.docs.set('ganttapp_projects/a1/snapshots/s1', { name: 'Cloud snap', timestamp: '2026-01-02T00:00:00.000Z', releases: [] });
    await restoreAs('ann');
    const file = await exported();
    expect(file).toMatchObject({ _exportType: 'ganttapp-all-projects', projects: [{ id: 'a1', name: 'Account one' }] });
    expect(file.snapshots).toHaveLength(1);
    expect(typeof file._exportedAt).toBe('string');
    expect(file).not.toHaveProperty('_storageRef');
    expect(JSON.stringify(file)).not.toMatch(/ann|owner/);
  });

  it('signed out: as before, with no mark', async () => {
    await openPage(Home);
    const file = await exported();
    expect(file.projects.map((p: { name: string }) => p.name)).toEqual(['Browser one', 'Browser two']);
    expect(file).not.toHaveProperty('_exportType');
    expect(file).not.toHaveProperty('_storageRef');
  });
});
