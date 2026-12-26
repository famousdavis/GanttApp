// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The December 31, 2026 editions of the Terms of Service and Privacy Policy (v0.40.3): who is asked to accept again, and
// who is not. The editions are written out here and never taken from `TOS_VERSION`, so a constant that did not move, or
// moved to another string, fails. At the next edition, change these strings together with the constant.

import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', async () => (await import('../../../test/account/fakeCloud')).cloud.firestore);
vi.mock('firebase/auth', async () => (await import('../../../test/account/fakeCloud')).cloud.firebaseAuth);
vi.mock('../../../lib/firebase', async () => (await import('../../../test/account/firebaseModule')).firebaseModule);

import Home from '../../../../pages/index';
import { cloud, fakeUser } from '../../../test/account/fakeCloud';
import { build, claims } from '../../../test/account/firebaseModule';
import { names, openPage, seed, settle } from '../../../test/account/accountPage';
import {
  ACCOUNT_SIGNED_OUT_TITLE, SIGN_IN_WITH_GOOGLE, TERMS_ACCEPT, TERMS_CHECKBOX, termsSignOutNotice,
} from '../../../lib/spert-account';
import { getSession } from '../lib/sessionStore';
import { GA_WORDS } from '../lib/words';

const LAST_EDITION = '10-26-2026';
const THIS_EDITION = '12-31-2026';
const ACCEPTED = 'spert_tos_accepted_version';
const RECORD = 'users/ann';

const chip = () => document.querySelector<HTMLButtonElement>('[data-sf="chip"]')!;
const notices = () => document.querySelector<HTMLElement>('[data-sf="notices"]')!;
const click = async (el: HTMLElement) => { await act(async () => { fireEvent.click(el); }); await settle(20); };
const recordWrites = () => cloud.writes.filter((w) => w.path === RECORD);

/** The acceptance record another SPERT app wrote, whole, so that any change to it shows. */
const recordOf = (edition: string) => ({
  acceptedAt: `accepted ${edition}`, tosVersion: edition, privacyPolicyVersion: edition, authProvider: 'google.com', appId: 'spertscheduler',
});

/** Ann comes back to a browser where she is still signed in, and which last stored `LAST_EDITION` as accepted. */
async function comeBackStillSignedIn() {
  localStorage.setItem('ganttapp_acct:boot', '1');
  localStorage.setItem('ganttapp_acct:hint', '1');
  localStorage.setItem(ACCEPTED, LAST_EDITION);
  cloud.auth.currentUser = fakeUser('ann');
  await openPage(Home);
  await settle(50);
}

/** The chip, then Google. The Terms are on screen, and no sign-in window has been opened. */
async function askToSignIn() {
  cloud.nextUser(fakeUser('ann'));
  await click(chip());
  const dialog = screen.getByRole('dialog', { name: ACCOUNT_SIGNED_OUT_TITLE });
  await click(within(dialog).getByRole('button', { name: SIGN_IN_WITH_GOOGLE }));
}
async function acceptTheTerms() {
  await click(screen.getByLabelText(TERMS_CHECKBOX));
  await click(screen.getByRole('button', { name: TERMS_ACCEPT }));
  await settle(50);
}

beforeEach(() => {
  seed();
  build.firebase = true;
  claims.answer = null;
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('a person whose record holds the October 26, 2026 editions', () => {
  it('is signed out at the next visit, told why, and asked again: the record then names the December 31, 2026 editions', async () => {
    cloud.docs.set(RECORD, recordOf(LAST_EDITION));
    await comeBackStillSignedIn();
    expect(getSession()).toMatchObject({ status: 'signedOut', notice: { kind: 'terms' } });
    expect(notices()).toHaveTextContent(termsSignOutNotice(GA_WORDS));
    expect(names()).toEqual(['Browser one', 'Browser two']);
    expect(cloud.auth.currentUser).toBeNull();
    expect(localStorage.getItem(ACCEPTED)).toBeNull();
    expect(cloud.data(RECORD)).toEqual(recordOf(LAST_EDITION)); // nothing is accepted for her

    await askToSignIn();
    expect(screen.getByLabelText(TERMS_CHECKBOX)).not.toBeChecked();
    expect(cloud.providers).toHaveLength(0);
    await acceptTheTerms();
    expect(getSession()).toMatchObject({ status: 'signedIn', user: { uid: 'ann' } });
    expect(localStorage.getItem(ACCEPTED)).toBe(THIS_EDITION);
    expect(cloud.data(RECORD)).toMatchObject({ tosVersion: THIS_EDITION, privacyPolicyVersion: THIS_EDITION, appId: 'spertscheduler' });
    expect(cloud.data(RECORD)!.acceptedAt).not.toBe(recordOf(LAST_EDITION).acceptedAt);
  }, 30_000);

  it('is asked at a sign-in even where this browser still holds that acceptance', async () => {
    cloud.docs.set(RECORD, recordOf(LAST_EDITION));
    await openPage(Home);
    localStorage.setItem(ACCEPTED, LAST_EDITION); // a tab still running an older release stored it
    await askToSignIn();
    expect(screen.getByLabelText(TERMS_CHECKBOX)).not.toBeChecked();
    expect(cloud.providers).toHaveLength(0);
    expect(getSession().status).toBe('signedOut');
  }, 30_000);
});

describe('a person who has accepted the December 31, 2026 editions in another SPERT app', () => {
  it('stays signed in at the next visit and is asked nothing, and that record is not written over', async () => {
    cloud.docs.set(RECORD, recordOf(THIS_EDITION));
    await comeBackStillSignedIn();
    expect(getSession()).toMatchObject({ status: 'signedIn', user: { uid: 'ann' }, notice: null });
    expect(names()).toEqual(['Account one']);
    expect(screen.queryByLabelText(TERMS_CHECKBOX)).toBeNull();
    expect(localStorage.getItem(ACCEPTED)).toBe(THIS_EDITION); // read from the record
    expect(cloud.data(RECORD)).toEqual(recordOf(THIS_EDITION));
    expect(recordWrites()).toEqual([]);
  }, 30_000);

  // Before the sign-in window nobody knows who is signing in, so the dialog is shown to everyone (T11).
  it('keeps that record as it is when they sign in here through the Terms dialog', async () => {
    cloud.docs.set(RECORD, recordOf(THIS_EDITION));
    await openPage(Home);
    await askToSignIn();
    await acceptTheTerms();
    expect(getSession()).toMatchObject({ status: 'signedIn', user: { uid: 'ann' } });
    expect(localStorage.getItem('ganttapp_acct:tosPending')).toBeNull(); // looked at, and nothing was owed
    expect(cloud.data(RECORD)).toEqual(recordOf(THIS_EDITION));
    expect(recordWrites()).toEqual([]);
  }, 30_000);
});
