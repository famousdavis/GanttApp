// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The first visits after v0.40.0 replaces an older release (T12). `fixtures/old-releases.json` is what each release left
// in a browser, captured by running that release's own providers and services (v2.1: its page) from an export of its tag.
// The last group's values are made up here, and say so.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { act, cleanup, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.setConfig({ testTimeout: 30_000 }); // whole pages, under a loaded machine
vi.mock('firebase/firestore', async () => (await import('../../../test/account/fakeCloud')).cloud.firestore);
vi.mock('firebase/auth', async () => (await import('../../../test/account/fakeCloud')).cloud.firebaseAuth);
vi.mock('../../../lib/firebase', async () => (await import('../../../test/account/firebaseModule')).firebaseModule);

import { cloud, fakeUser } from '../../../test/account/fakeCloud';
import { live, names, open, seed, settle } from '../../../test/account/accountPage';
import { TOS_VERSION } from '../../../lib/version';
import { runBoot } from '../lib/boot';
import { getAccountState } from '../lib/phase';
import { getSession } from '../lib/sessionStore';

type Left = { releases: string[]; state: string; local: Record<string, string>; session: Record<string, string> };
const FILE = 'src/features/account/__tests__/fixtures/old-releases.json';
const bytes = readFileSync(FILE);
const LEFT = JSON.parse(bytes.toString()) as Left[];
const find = (release: string, state: string) => LEFT.find((l) => l.releases.includes(release) && l.state === state)!;
const title = (l: Left) => `${l.releases.join(', ')}: ${l.state}`;

const projectsIn = (l: Left) => (l.local.ganttAppData ? (JSON.parse(l.local.ganttAppData).projects as { name: string }[]).map((p) => p.name) : []);
const wasSignedIn = (l: Left) => 'spert_tos_accepted_version' in l.local;
const PROJECT_KEYS = ['ganttAppData', 'ganttAppSnapshots', 'gantt_app_data'];
/** The stored bytes of each project value a capture holds. (An empty browser is given an empty list, as ever.) */
const projectBytes = (l: Pick<Left, 'local'>) => PROJECT_KEYS.filter((k) => k in l.local).map((k) => localStorage.getItem(k));

/** A browser as that release left it, on the day of the release: the boot, and then the page. */
async function releaseDay(l: Pick<Left, 'local' | 'session'>, user: string | null) {
  localStorage.clear();
  sessionStorage.clear();
  Object.entries(l.local).forEach(([k, v]) => localStorage.setItem(k, v));
  Object.entries(l.session).forEach(([k, v]) => sessionStorage.setItem(k, v));
  const before = projectBytes(l);
  cloud.auth.currentUser = user ? fakeUser(user) : null;
  runBoot();
  await open(undefined, { report: false });
  return before;
}
const report = async () => {
  await act(async () => { cloud.report(cloud.auth.currentUser); });
  await settle(50);
};

beforeEach(() => {
  seed();
  // What the account has: the project of the captures, under its name there, and the Terms already agreed to.
  cloud.seedProject('p1', 'Cloud Plan', 'ann', 1, [{ id: 'c1', name: 'Cloud Release' }]);
  cloud.docs.set('users/ann', { tosVersion: TOS_VERSION });
});
afterEach(cleanup);

it('the captures are the ones that were taken', () => {
  expect(createHash('md5').update(bytes).digest('hex')).toBe('5dcba1d850adbd9c7dc4645a1bf9543b');
  expect(new Set(LEFT.flatMap((l) => l.releases))).toEqual(new Set(['v0.39.3', 'v0.39.2', 'v0.39.1', 'v0.30.0', 'v0.22.1', 'v16.5', 'v15.3', 'v2.1']));
});

describe('nobody signed in', () => {
  it.each(LEFT.map((l) => [title(l), l] as const))('%s: shows what is in this browser, and changes none of it', async (_t, l) => {
    const before = await releaseDay(l, null);
    await report();
    expect(getSession().status).toBe('signedOut');
    expect(names()).toEqual(projectsIn(l));
    expect(projectBytes(l)).toEqual(before);
    expect(localStorage.getItem('spert_tos_accepted_version')).toBeNull(); // a session that had ended
  });
});

describe('still signed in', () => {
  it.each(LEFT.filter(wasSignedIn).map((l) => [title(l), l] as const))('%s: shows the account, never this browser\'s projects, and changes none of them', async (_t, l) => {
    // An older acceptance: the record in the account is what the Terms check reads.
    const before = await releaseDay(l, 'ann');
    expect(getSession().status).toBe('restoring');
    expect(screen.queryAllByRole('listitem')).toEqual([]);
    await report();
    expect(getSession().status).toBe('signedIn');
    expect(names()).toEqual(['Account one', 'Cloud Plan']);
    expect(projectBytes(l)).toEqual(before);
    expect(cloud.writes.filter((w) => /^ganttapp_(projects|settings)/.test(w.path))).toEqual([]); // nothing of it was sent
  });

  it('explains itself once, and only where that browser showed its own projects while signed in (D10)', async () => {
    const opened: string[] = [];
    for (const l of LEFT.filter(wasSignedIn)) {
      await releaseDay(l, 'ann');
      await report();
      if (getAccountState().offer.open && getAccountState().offer.firstVisit) opened.push(title(l));
      await open(); // the next visit
      expect(getAccountState().offer.open).toBe(false);
    }
    // Not a browser on cloud storage, and not a copy the account still holds just so.
    expect(opened).toEqual(LEFT.filter((l) => l.state === 'signed-in local').map(title));
    expect(opened).toHaveLength(3);
  });

  it('signs out a person whose account has not agreed to these Terms, over an untouched list', async () => {
    const l = find('v0.22.1', 'cloud to local, Keep Local Copy');
    expect(l.local.spert_tos_accepted_version).not.toBe(TOS_VERSION);
    cloud.docs.set('users/ann', { tosVersion: l.local.spert_tos_accepted_version });
    const before = await releaseDay(l, 'ann');
    await report();
    expect(getSession()).toMatchObject({ status: 'signedOut', notice: { kind: 'terms', held: false, lost: false } });
    expect(names()).toEqual(['Cloud Plan']);
    expect(projectBytes(l)).toEqual(before);
  });
});

describe('the boot', () => {
  const PREFIX = 'ganttapp_acct:';
  const written = () => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).sort().map((k) => [k.slice(PREFIX.length), localStorage.getItem(k)]));
  const from = (local: Record<string, string>) => {
    localStorage.clear();
    Object.entries(local).forEach(([k, v]) => localStorage.setItem(k, v));
  };

  it('records what each release left', () => {
    const oldMode = (l: Left) => { from(l.local); runBoot(); return written(); };
    LEFT.forEach((l) => {
      const signedIn = wasSignedIn(l);
      const mode = !signedIn ? 'signed-out' : l.local['ganttapp-storage-mode'] === 'cloud' ? 'cloud' : 'local-signed-in';
      expect([title(l), oldMode(l)]).toEqual([title(l), { boot: '1', ...(signedIn ? { hint: '1' } : {}), oldMode: mode }]);
    });
  });

  it('takes the Terms flag for a live session, and the acceptance it goes with for one that may still owe its record', () => {
    from({ spert_tos_write_pending: 'true' });
    runBoot();
    expect(written()).toEqual({ boot: '1', hint: '1', oldMode: 'local-signed-in' });
    from({ spert_tos_write_pending: 'true', spert_tos_accepted_version: TOS_VERSION, 'ganttapp-storage-mode': 'cloud' });
    runBoot();
    expect(written()).toEqual({ boot: '1', hint: '1', oldMode: 'cloud', tosPending: '"*"' });
  });

  it('runs once, and takes the retired flags away at the next load', () => {
    from({ ...find('v16.5', 'cloud, with a copy kept after an upload').local, spert_tos_write_pending: 'true' });
    runBoot();
    expect(localStorage.getItem('ganttapp-has-uploaded-to-cloud')).not.toBeNull();
    expect(localStorage.getItem('spert_tos_write_pending')).toBe('true');
    const once = written();
    localStorage.removeItem('spert_tos_accepted_version'); // signed out since
    localStorage.removeItem(`${PREFIX}hint`);
    runBoot();
    expect(written()).toEqual({ boot: '1', oldMode: once.oldMode });
    expect(localStorage.getItem('ganttapp-has-uploaded-to-cloud')).toBeNull();
    expect(localStorage.getItem('spert_tos_write_pending')).toBeNull();
    expect(localStorage.getItem('ganttapp-storage-mode')).toBe('cloud'); // kept, for an older tab
  });

  it('finishes what a page that died part way began, without writing over it', () => {
    from({ spert_tos_accepted_version: TOS_VERSION, [`${PREFIX}oldMode`]: 'cloud' });
    runBoot();
    expect(written()).toEqual({ boot: '1', hint: '1', oldMode: 'cloud' });
  });

  it('writes its mark last, and only when everything else was stored', () => {
    const order: string[] = [];
    let refuse = '';
    const real = Storage.prototype.setItem;
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function set(this: Storage, k: string, v: string) {
      if (k === refuse) throw new DOMException('full', 'QuotaExceededError');
      order.push(k.slice(PREFIX.length));
      real.call(this, k, v);
    });
    try {
      from({ spert_tos_accepted_version: TOS_VERSION, spert_tos_write_pending: 'true' });
      order.length = 0;
      runBoot();
      expect(order).toEqual(['oldMode', 'hint', 'tosPending', 'boot']);
      for (const key of ['oldMode', 'hint', 'tosPending']) {
        from({ spert_tos_accepted_version: TOS_VERSION, spert_tos_write_pending: 'true' });
        refuse = PREFIX + key;
        expect(() => runBoot()).not.toThrow();
        expect(written()).not.toHaveProperty('boot');
        refuse = '';
        runBoot();
        expect(written()).toEqual({ boot: '1', hint: '1', oldMode: 'local-signed-in', tosPending: '"*"' });
      }
    } finally {
      spy.mockRestore();
    }
  });

  it('an acceptance that names nobody is checked once, writes the record its person owes, and passes nobody', async () => {
    cloud.docs.delete('users/ann');
    const l = find('v0.39.3', 'signed-in local');
    await releaseDay({ local: { ...l.local, spert_tos_accepted_version: TOS_VERSION, spert_tos_write_pending: 'true' }, session: {} }, 'ann');
    expect(written().tosPending).toBe('"*"');
    await report();
    expect(written()).not.toHaveProperty('tosPending');
    expect(getSession().status).toBe('signedIn');
    expect(cloud.data('users/ann')).toMatchObject({ tosVersion: TOS_VERSION, appId: 'ganttapp' });
  });
});

describe('values no release wrote (made up here)', () => {
  it('a list that cannot be read is left as it is, and set aside exactly before anything is written over it', async () => {
    const broken = '{"projects":[{"id":"p1","name":"Half a pl';
    await releaseDay({ local: { ganttAppData: broken, ganttAppSnapshots: '{"not":"a list"}' }, session: {} }, null);
    await report();
    expect(names()).toEqual([]);
    const aside = () => Object.keys(localStorage).filter((k) => k.startsWith('ganttapp_acct:unreadable:')).map((k) => localStorage.getItem(k));
    await act(async () => { live.page.updateData((d) => ({ ...d, projects: [{ id: 'n1', name: 'New one' }] })); });
    await settle(20);
    expect(JSON.parse(localStorage.getItem('ganttAppData')!).projects).toEqual([{ id: 'n1', name: 'New one' }]);
    expect(aside()).toContain(broken);
  });

  it('the Firestore cache keys of an older SDK are nobody\'s to delete', async () => {
    const local = { 'firestore_clients_firestore/[DEFAULT]/spert-suite/_x': '{"activeTargetIds":[]}', firestore_online_state: '{}' };
    await releaseDay({ local, session: {} }, null);
    await report();
    await open();
    Object.entries(local).forEach(([k, v]) => expect(localStorage.getItem(k)).toBe(v));
  });
});
