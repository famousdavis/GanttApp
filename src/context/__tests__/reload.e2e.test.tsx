// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Every reload of the account, under the open page (v0.40.0): a claimed invitation's, a finished move's, a resumed
// move's. The real page data, reload driver and cloud service; only the account is replaced (src/test/account/
// reloadEnv.ts), so the same file also runs on the Firestore emulator. A test's label (BB, L6C, X02a…) is its row in
// the design's probes. What each asserts: what the page shows, what the account holds, and whether the page was ever
// taken away from the person.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The tests here do not wait what a failed transaction waits before it runs again (cloud-transaction.test.ts does).
vi.mock('../../shared/storage/cloud-transaction-wait', () => ({ waitToRunAgain: async () => {} }));
vi.mock('firebase/firestore', async (original) => (await import('../../test/account/reloadEnv')).env.firestoreModule(original));
vi.mock('../../lib/firebase', async () => {
  const { env } = await import('../../test/account/reloadEnv');
  return {
    get db() { return env.db; }, get auth() { return env.auth; }, isFirebaseAvailable: true,
    getRevokeInvite: () => null, getResendInvite: () => null, getClaimPendingInvitations: () => null,
  };
});
const holder = vi.hoisted(() => ({ service: null as unknown }));
vi.mock('../StorageContext', () => ({ useStorage: () => ({ storage: holder.service, mode: 'cloud' }) }));

import { env } from '../../test/account/reloadEnv';
import { AppDataProvider, useAppData } from '../AppDataContext';
import { pageData } from '../../features/account/lib/pageBridge';
import {
  FirestoreGanttStorageServiceImpl, withMovedProject, type MovedProject,
} from '../../shared/storage/firestore-gantt-storage-service';
import { useBufferedField } from '../../shared/hooks/useBufferedField';
import type { AppData } from '../../shared/types/app';
import { hasUnsent } from '../../test/account/unsent';

vi.setConfig({ testTimeout: 60_000 });

// ---- The page

const page = {} as { now: ReturnType<typeof useAppData>; unmounts: number; formText: string | null };

function Probe() {
  const now = useAppData();
  useLayoutEffect(() => { page.now = now; });
  return null;
}
/** A settings-like field on a project's name, and one on a setting: the app's own buffered field. */
function Field({ label, value, onCommit }: { label: string; value: string; onCommit: (v: string) => void }) {
  const f = useBufferedField({ storeValue: value, onCommit });
  return <input aria-label={label} value={f.draft} onChange={f.handleChange} onFocus={f.handleFocus} onBlur={f.handleBlur} onKeyDown={f.handleKeyDown} />;
}
/** A form whose text is its own until Save, as the project dialog's is. */
function Form() {
  const [text, setText] = useState('');
  const latest = useRef(text);
  useEffect(() => { latest.current = text; page.formText = text; });
  useEffect(() => () => { page.unmounts += 1; page.formText = null; }, []);
  return <input aria-label="form" value={text} onChange={(e) => setText(e.target.value)} />;
}
function Body() {
  const { data, updateData, loading, preparedBy, setPreparedBy } = useAppData();
  if (loading) return <p>Loading...</p>;
  return (
    <>
      <Field
        label="name" value={data.projects.find((p) => p.id === 'A')?.name ?? ''}
        onCommit={(name) => updateData((d) => ({ ...d, projects: d.projects.map((p) => (p.id === 'A' ? { ...p, name } : p)) }))}
      />
      <Field label="prepared by" value={preparedBy} onCommit={setPreparedBy} />
      <Form />
    </>
  );
}

const field = (label: string) => document.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`)!;
const wait = async (ms: number) => {
  const end = Date.now() + ms;
  while (Date.now() < end) await act(async () => { await new Promise((r) => { setTimeout(r, 20); }); });
};
const until = async (ready: () => boolean, ms = 10_000) => {
  const end = Date.now() + ms;
  while (!ready() && Date.now() < end) await wait(20);
  expect(ready()).toBe(true);
};
const untilSaved = () => until(() => !hasUnsent(service()));
const service = () => holder.service as FirestoreGanttStorageServiceImpl;
const shown = () => page.now.data.projects.map((p) => `${p.id}:${p.name}`).sort();
const showsS = () => shown().includes('S:Shared plan') && !page.now.reloading;
const edit = (change: (d: AppData) => AppData) => act(async () => { page.now.updateData(change); });
const rename = (name: string, id = 'A') => edit((d) => ({ ...d, projects: d.projects.map((p) => (p.id === id ? { ...p, name } : p)) }));
const type = (label: string, value: string) => act(async () => { field(label).focus(); fireEvent.change(field(label), { target: { value } }); });
const leaveField = () => act(async () => { (document.activeElement as HTMLElement).blur(); });
const claim = () => act(async () => { window.dispatchEvent(new CustomEvent('spert:models-changed', { detail: { claimed: [{ appId: 'ganttapp' }] } })); });
const acceptS = async () => { await env.share(); await claim(); };
const close = () => act(async () => { window.dispatchEvent(new Event('pagehide')); });
const release = (id: string, projectId: string) =>
  ({ id, projectId, name: id, startDate: '2026-01-01', earlyFinishDate: '2026-02-01', lateFinishDate: '2026-03-01' });

let reports: (string | null)[];
async function mount() {
  holder.service = new FirestoreGanttStorageServiceImpl(env.db as never, 'ann', (m) => reports.push(m));
  render(<AppDataProvider><Probe /><Body /></AppDataProvider>);
  await until(() => !page.now.loading && page.now.data.projects.length > 0);
  await wait(300);
  await untilSaved(); // what the listeners' first delivery queued
  page.unmounts = 0;
}

const P: MovedProject = {
  project: { id: 'P', name: 'Moved plan', owner: 'ann' }, releases: [release('p1', 'P')], pref: { color: 'purple', archived: true },
};
/** A move of P, as the account's phase runs one. Resolves when its reload has been applied, through `applied`. */
async function moveP(during?: () => Promise<unknown>, { show = true } = {}) {
  await act(async () => { await service().beginMove(10_000); });
  try {
    await env.put('P', 'Moved plan', 'ann', ['p1']);
    await env.setSetting('projectPrefs', { P: P.pref });
    await during?.();
    service().endMove(P);
    if (show) await edit((d) => withMovedProject(d, P));
  } finally {
    service().finishMove();
  }
  const state = { applied: false };
  void pageData()!.requestReload().then(() => { state.applied = true; });
  return state;
}

beforeEach(async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  reports = [];
  await env.start();
});
afterEach(async () => {
  cleanup();
  (holder.service as FirestoreGanttStorageServiceImpl | null)?.dispose();
  env.failSaves(null);
  env.setOnline(true);
  vi.restoreAllMocks();
  await env.stop();
});

// ---------------------------------------------------------------------------

describe('changes made while a reload reads', () => {
  it('BB: a second claim during the read starts it again under the same hold, and keeps every one of them', async () => {
    await mount();
    await type('name', 'Alpha typed');
    const lists = env.holdLists();
    await acceptS();
    await until(lists.seen);
    await act(async () => { page.now.setShowMonths(true); });
    await edit((d) => ({
      ...d, projects: [...d.projects, { id: 'N', name: 'New plan', owner: 'ann' }], releases: [...d.releases, release('n1', 'N')],
    }));
    await claim();
    await wait(200);
    lists.release();
    await until(showsS);
    await leaveField();
    await wait(300);
    await untilSaved();
    expect(shown()).toEqual(['A:Alpha typed', 'N:New plan', 'S:Shared plan']);
    expect([await env.nameOf('A'), await env.nameOf('N'), await env.releasesOf('N'), await env.setting('showMonths')])
      .toEqual(['Alpha typed', 'New plan', ['n1'], true]);
    expect(page.unmounts).toBe(0);
  });

  it('BBG: a request that arrives as a result is applied waits for that result to be saved', async () => {
    await mount();
    await env.share();
    const before = env.listReads();
    const lists = env.holdLists();
    const request = () => pageData()!.requestReload();
    void request().then(() => { void request(); });
    await until(lists.seen);
    await act(async () => { page.now.setShowMonths(true); });
    await rename('Alpha during the read');
    lists.release();
    await until(showsS);
    await until(() => env.listReads() - before >= 2);
    await until(showsS);
    await untilSaved();
    expect(shown()).toEqual(['A:Alpha during the read', 'S:Shared plan']);
    expect([await env.nameOf('A'), await env.setting('showMonths')]).toEqual(['Alpha during the read', true]);
  });

  it('BB2: a claim during a finished move\'s reload keeps a focused draft', async () => {
    await mount();
    await type('name', 'Alpha typed');
    const lists = env.holdLists();
    await moveP();
    await until(lists.seen);
    await acceptS();
    await wait(200);
    lists.release();
    await until(showsS);
    expect(field('name').value).toBe('Alpha typed');
    await leaveField();
    await wait(300);
    await untilSaved();
    expect(shown()).toEqual(['A:Alpha typed', 'P:Moved plan', 'S:Shared plan']);
    expect(await env.nameOf('A')).toBe('Alpha typed');
    expect(page.unmounts).toBe(0);
  });

  it('HC: are sent when the page closes before the read ends', async () => {
    await mount();
    const lists = env.holdLists();
    await acceptS();
    await until(lists.seen);
    await rename('Alpha during the read');
    await close();
    await wait(300);
    expect(await env.nameOf('A')).toBe('Alpha during the read');
    lists.release();
  });

  it.each([['L6C', 'name', 'Alpha focused'], ['L6CS', 'prepared by', 'Bob']])(
    '%s: a focused draft (%s) is sent too', async (_id, label, value) => {
      await mount();
      await type(label, value);
      const lists = env.holdLists();
      await acceptS();
      await until(lists.seen);
      await close();
      await wait(300);
      expect(label === 'name' ? await env.nameOf('A') : await env.setting('preparedBy')).toBe(value);
      lists.release();
    });

  it('SO: count as unsent, and a sign-out\'s flush sends them', async () => {
    await mount();
    await type('name', 'Alpha at sign-out');
    const lists = env.holdLists();
    await acceptS();
    await until(lists.seen);
    expect(hasUnsent(service())).toBe(false);
    await act(async () => { pageData()!.commitFocusedField(); });
    await wait(20);
    expect(hasUnsent(service())).toBe(true);
    expect(service().unsentChanges().projects.map((p) => p.project.name)).toEqual(['Alpha at sign-out']);
    await act(async () => { await service().flush(5_000); });
    expect(await env.nameOf('A')).toBe('Alpha at sign-out');
    lists.release();
  });

  it('J3D: a setting kept through the reload is written alone, with no settings document before it', async () => {
    await env.start({ settings: false });
    await mount();
    const lists = env.holdLists();
    await acceptS();
    await until(lists.seen);
    await act(async () => { page.now.setShowMonths(true); });
    lists.release();
    await until(showsS);
    await env.setSetting('preparedBy', 'Ann Lee'); // another tab, before this page's save
    await wait(300);
    await untilSaved();
    expect([await env.setting('showMonths'), await env.setting('preparedBy'), await env.setting('showTodayLine')])
      .toEqual([true, 'Ann Lee', undefined]);
  });
});

describe('a field the person is in', () => {
  it('RVREV: focused and not typed in, takes the newer value when it is left, and writes nothing over it (E1)', async () => {
    await mount();
    await act(async () => { field('name').focus(); });
    await env.put('A', 'Alpha elsewhere', 'ann', ['r1']);
    await acceptS();
    await until(showsS);
    expect(field('name').value).toBe('Alpha'); // not changed under the person
    await leaveField();
    await wait(400);
    await untilSaved();
    expect(field('name').value).toBe('Alpha elsewhere');
    expect(shown()).toContain('A:Alpha elsewhere');
    expect(await env.nameOf('A')).toBe('Alpha elsewhere');
  });

  it('typed in, then Enter, then the first value typed back: the last one is what stays (R-G1)', async () => {
    await mount();
    await type('name', 'Beta');
    await act(async () => { fireEvent.keyDown(field('name'), { key: 'Enter' }); });
    await wait(300);
    await untilSaved();
    expect(await env.nameOf('A')).toBe('Beta');
    await act(async () => { fireEvent.change(field('name'), { target: { value: 'Alpha' } }); });
    await leaveField();
    await wait(300);
    await untilSaved();
    expect(field('name').value).toBe('Alpha');
    expect(await env.nameOf('A')).toBe('Alpha');
  });

  it.each([['F2', 'name', 'Alpha half'], ['L6s', 'prepared by', 'Bo']])(
    '%s: keeps its focus and its draft (%s) while the reload waits, reads and is applied', async (_id, label, value) => {
      await mount();
      env.failSaves('unavailable');
      await act(async () => { page.now.setShowMonths(true); });
      await type(label, value);
      await acceptS();
      await wait(1_000);
      expect(page.now.claimReload).toBe('waiting');
      expect([document.activeElement === field(label), field(label).value]).toEqual([true, value]);
      env.failSaves(null);
      await until(showsS, 15_000);
      expect([document.activeElement === field(label), field(label).value]).toEqual([true, value]);
      await leaveField();
      await wait(300);
      await untilSaved();
      expect(label === 'name' ? await env.nameOf('A') : await env.setting('preparedBy')).toBe(value);
    });

  it('X02a: keeps its draft over a finished move\'s reload', async () => {
    await mount();
    await type('name', 'Alpha typed');
    const state = await moveP();
    await until(() => state.applied && !page.now.reloading);
    expect(field('name').value).toBe('Alpha typed');
    await leaveField();
    await wait(300);
    await untilSaved();
    expect(await env.nameOf('A')).toBe('Alpha typed');
    expect(shown()).toEqual(['A:Alpha typed', 'P:Moved plan']);
  });

  it('X02b: a draft typed on the result screen, while the reload still waits for a failing save, is kept', async () => {
    await mount();
    env.failSaves('unavailable');
    await rename('Alpha offline');
    await wait(400);
    const state = await moveP();
    await wait(500);
    expect(state.applied).toBe(false);
    await type('name', 'Alpha on the result screen');
    env.failSaves(null);
    await until(() => state.applied && !page.now.reloading, 15_000);
    await leaveField();
    await wait(300);
    await untilSaved();
    expect(await env.nameOf('A')).toBe('Alpha on the result screen');
    expect(shown()).toEqual(['A:Alpha on the result screen', 'P:Moved plan']);
  });
});

describe('what a reload waits for', () => {
  it('E4, F1a: a failing save, for as long as it fails. The open form is never taken away', async () => {
    await mount();
    const before = env.listReads();
    env.failSaves('unavailable');
    await rename('Alpha offline');
    await wait(400);
    await acceptS();
    await wait(11_000); // past v0.39.3's 10 s bound
    expect([env.listReads() - before, page.now.reloading, page.now.claimReload]).toEqual([0, false, 'waiting']);
    await act(async () => { fireEvent.change(field('form'), { target: { value: 'notes' } }); });
    env.failSaves(null);
    await until(showsS, 35_000);
    expect([page.formText, page.unmounts]).toEqual(['notes', 0]);
    expect(await env.nameOf('A')).toBe('Alpha offline');
    expect(page.now.claimReload).toBe('none');
  });

  it('F3: a save the account refused, which it sends again once. Refused again, the next change lets it go', async () => {
    await mount();
    env.failSaves('failed-precondition');
    await rename('Alpha refused');
    await wait(600);
    const once = env.failedSaves();
    await acceptS();
    await until(() => page.now.claimReload === 'refused');
    expect(env.failedSaves()).toBe(2 * once); // one more save, however often the SDK tries each
    expect(shown()).toEqual(['A:Alpha refused']);
    env.failSaves(null);
    await wait(500);
    expect(await env.nameOf('A')).toBe('Alpha'); // not sent by itself a second time
    await rename('Alpha next');
    await until(showsS);
    expect(await env.nameOf('A')).toBe('Alpha next');
  });

  it('F3: refused once only, it goes by itself', async () => {
    await mount();
    env.failSaves('failed-precondition');
    await rename('Alpha refused once');
    await wait(600);
    env.failSaves(null);
    await acceptS();
    await until(showsS);
    expect(await env.nameOf('A')).toBe('Alpha refused once');
  });

  it('V02: not for a retry whose data another save has landed', async () => {
    await mount();
    env.failSaves('unavailable');
    await rename('Alpha 1');
    await wait(3_000); // failed twice: the next try is seconds away
    env.failSaves(null);
    await rename('Alpha 2');
    await wait(400);
    await untilSaved();
    const started = Date.now();
    await acceptS();
    await until(showsS);
    expect(Date.now() - started).toBeLessThan(2_000);
  });

  it('CM: a move. The claim reads nothing until it has finished, then both are read at once', async () => {
    await mount();
    const before = env.listReads();
    const state = await moveP(async () => {
      await acceptS();
      await wait(500);
      expect(env.listReads()).toBe(before);
    });
    await until(() => state.applied && showsS());
    expect(env.listReads() - before).toBe(1);
    expect(shown()).toEqual(['A:Alpha', 'P:Moved plan', 'S:Shared plan']);
  });

  it('R404: a save queued during the move, in flight when the move\'s reload is asked for', async () => {
    await mount();
    let open: () => void = () => {};
    const state = await moveP(async () => {
      await rename('Alpha during the move');
      open = env.holdNextSave();
    });
    await wait(800);
    expect(state.applied).toBe(false);
    open();
    await until(() => state.applied && !page.now.reloading);
    await untilSaved();
    expect([await env.nameOf('A'), await env.nameOf('P')]).toEqual(['Alpha during the move', 'Moved plan']);
    expect(shown()).toEqual(['A:Alpha during the move', 'P:Moved plan']);
  });

  it('V01: a save queued early in a move goes when it ends, with no change on the page', async () => {
    await mount();
    const state = await moveP(async () => {
      await rename('Alpha during the move');
      await wait(400);
    }, { show: false });
    await until(() => state.applied);
    expect(await env.nameOf('A')).toBe('Alpha during the move');
    expect(await env.nameOf('P')).toBe('Moved plan');
  });

  it('E4 (the erratum): a queue dropped with no baseline, or for another person, lets a waiting reload go', async () => {
    const s = new FirestoreGanttStorageServiceImpl(env.db as never, 'ann', () => {});
    const loaded = (await s.loadAppData())!;
    const settledAfterDrop = async () => {
      let settled = false;
      void s.whenSettled().then((v) => { settled = v; });
      await new Promise((r) => { setTimeout(r, 20); });
      expect(settled).toBe(false);
      await new Promise((r) => { setTimeout(r, 300); });
      return settled;
    };
    await s.saveAppData({ ...loaded, showMonths: true });
    s.setAsideLoad(loaded); // the load it was queued against is set aside: there is no baseline
    expect(await settledAfterDrop()).toBe(true);

    const again = (await s.loadAppData())!;
    await s.saveAppData({ ...again, showMonths: true });
    const auth = env.auth as { currentUser: unknown };
    const ann = auth.currentUser;
    auth.currentUser = { uid: 'someone else' };
    expect(await settledAfterDrop()).toBe(true);
    auth.currentUser = ann;
    expect(await env.setting('showMonths')).toBe(false);
    s.dispose();
  });

  it('G5: a Leave. A refused one lets the read go at once', async () => {
    await env.put('L', 'Left plan', 'bob', [], { ann: 'editor' });
    await mount();
    const before = env.listReads();
    let open = env.holdNextSave();
    let left: Promise<unknown> = service().leaveProject('L');
    await acceptS();
    await wait(300);
    expect(env.listReads()).toBe(before);
    open();
    await act(async () => { await left; });
    await until(showsS);
    expect(shown()).toEqual(['A:Alpha', 'S:Shared plan']);

    await wait(400);
    await untilSaved(); // what S's listener queued
    const again = env.listReads();
    await env.put('M', 'Not left', 'bob', [], { ann: 'editor' });
    env.failSaves('permission-denied');
    left = service().leaveProject('M').catch((e: unknown) => e);
    open = () => {};
    await claim();
    expect(await left).toBeInstanceOf(Error);
    await until(() => env.listReads() > again, 2_000);
    env.failSaves(null);
    await until(() => shown().includes('M:Not left'));
  });
});

describe('a claim while the first load reads', () => {
  it('E6: replaces it. One loading, no second reading, and nothing left on', async () => {
    const lists = env.holdLists();
    holder.service = new FirestoreGanttStorageServiceImpl(env.db as never, 'ann', (m) => reports.push(m));
    const states: string[] = [];
    function Watch() {
      const { loading, reloading } = useAppData();
      const now = loading ? 'loading' : reloading ? 'reloading' : 'ready';
      useEffect(() => { states.push(now); }, [now]);
      return null;
    }
    render(<AppDataProvider><Probe /><Watch /><Body /></AppDataProvider>);
    await until(lists.seen);
    await acceptS();
    await wait(200);
    lists.release();
    await until(showsS);
    await wait(500);
    expect(states).toEqual(['loading', 'ready']);
    expect(env.listReads()).toBe(2);
  });
});

describe('a read that fails', () => {
  it('F1b: is tried again by itself once, and the page stays as it was meanwhile', async () => {
    await mount();
    const before = env.listReads();
    env.failNextRead();
    await acceptS();
    await wait(600);
    expect([shown(), page.now.reloading, page.now.unreachable, env.listReads() - before]).toEqual([['A:Alpha'], false, false, 1]);
    await until(showsS, 5_000);
    expect([env.listReads() - before, page.unmounts]).toEqual([2, 0]);
  });

  it('keeps what was changed during it, on the page and in the account', async () => {
    await mount();
    const lists = env.holdLists();
    await acceptS();
    await until(lists.seen);
    await rename('Alpha during the read');
    await act(async () => { page.now.setPreparedBy('Bob'); });
    env.failNextRead();
    lists.release();
    await wait(500);
    await untilSaved();
    expect(shown()).toEqual(['A:Alpha during the read']);
    expect([await env.nameOf('A'), await env.setting('preparedBy')]).toEqual(['Alpha during the read', 'Bob']);
    await until(showsS, 5_000);
    expect([shown()[0], page.now.preparedBy]).toEqual(['A:Alpha during the read', 'Bob']);
  });

  it('OFF: offline, is not repeated by the clock, never shows the list the cache holds, and goes when the browser is online again', async () => {
    await mount();
    await type('form', 'typed offline');
    const before = env.listReads();
    let blurs = 0;
    const onBlur = () => { blurs += 1; };
    document.addEventListener('focusout', onBlur);
    const lists = env.holdLists();
    await env.share();
    await claim();
    await until(lists.seen);
    env.setOnline(false);
    lists.release();
    await wait(8_000);
    expect(env.listReads() - before).toBe(2); // the read, and the one repeat 2 s later
    expect([shown(), page.formText, page.unmounts, blurs, page.now.reloading]).toEqual([['A:Alpha'], 'typed offline', 0, 0, false]);
    env.setOnline(true);
    await act(async () => { window.dispatchEvent(new Event('online')); });
    await until(showsS, 100_000);
    expect([page.formText, page.unmounts, blurs]).toEqual(['typed offline', 0, 0]);
    document.removeEventListener('focusout', onBlur);
  }, 130_000);

  it('is tried again when a save lands', async () => {
    await mount();
    env.setOnline(false);
    await env.share();
    await claim();
    await wait(3_000);
    env.setOnline(true); // and no `online` event
    await rename('Alpha back');
    await until(showsS, 30_000);
    await untilSaved(); // a rename made while the read was still waiting is sent after it
    expect(await env.nameOf('A')).toBe('Alpha back');
  });

  it('is tried again when another person\'s change arrives from the server', async () => {
    await mount();
    env.setOnline(false);
    await env.share();
    await claim();
    await wait(3_000);
    env.setOnline(true); // no `online` event, and no save
    await env.renameElsewhere('A', 'Alpha elsewhere');
    await until(showsS, 30_000);
  });

  it('that finds no projects while some are on the page changes nothing, and does not stop the next reload (R-G12)', async () => {
    await mount();
    await env.put('A', 'Alpha', 'bob'); // ann is no longer in it, and nothing has said so
    await claim();
    await wait(500);
    expect([shown(), page.now.reloading]).toEqual([['A:Alpha'], false]);
    await env.put('A', 'Alpha', 'ann', ['r1']);
    await acceptS();
    await until(showsS);
  });
});

it('a reload that changes nothing lets the next one go, with nothing on the page to save', async () => {
  await env.remove('A');
  holder.service = new FirestoreGanttStorageServiceImpl(env.db as never, 'ann', (m) => reports.push(m));
  render(<AppDataProvider><Probe /><Body /></AppDataProvider>);
  await until(() => !page.now.loading);
  const before = env.listReads();
  await claim(); // the project claimed has gone already
  await until(() => env.listReads() > before && !page.now.reloading);
  await wait(50);
  expect(shown()).toEqual([]);
  await acceptS();
  await until(showsS);
});

describe('a moved project', () => {
  it('RB, G6: is on the page with its releases, colour and archive while its reload still waits', async () => {
    await mount();
    env.failSaves('unavailable');
    await rename('Alpha offline');
    await wait(400);
    const before = env.listReads();
    const state = await moveP();
    await wait(1_000);
    expect([state.applied, env.listReads() - before]).toEqual([false, 0]);
    expect(shown()).toEqual(['A:Alpha offline', 'P:Moved plan']);
    expect(page.now.data.releases.filter((r) => r.projectId === 'P').map((r) => r.id)).toEqual(['p1']);
    expect(page.now.data.projectPrefs?.P).toEqual(P.pref);
    env.failSaves(null);
    await until(() => state.applied, 15_000);
    await untilSaved();
    expect([await env.nameOf('A'), await env.nameOf('P'), await env.releasesOf('P')]).toEqual(['Alpha offline', 'Moved plan', ['p1']]);
  });

  it('N1B2: begun while a save is failing, neither the move nor the save loses the other\'s work', async () => {
    await mount();
    env.failSaves('unavailable');
    await edit((d) => ({
      ...d, projects: [...d.projects.map((p) => ({ ...p, name: 'Alpha renamed' })), { id: 'N', name: 'New plan', owner: 'ann' }],
      releases: [...d.releases, release('n1', 'N')],
    }));
    await wait(400);
    const state = await moveP(async () => { setTimeout(() => env.failSaves(null), 500); });
    await until(() => state.applied && !page.now.reloading, 15_000);
    await untilSaved();
    expect(shown()).toEqual(['A:Alpha renamed', 'N:New plan', 'P:Moved plan']);
    expect([await env.nameOf('A'), await env.nameOf('N'), await env.releasesOf('N'), await env.nameOf('P'), await env.releasesOf('P')])
      .toEqual(['Alpha renamed', 'New plan', ['n1'], 'Moved plan', ['p1']]);
  });

  it.each([['skips', false], ['saves', true]])(
    'H1: is not deleted by a save from a page that does not show it yet, and protection ends with the load (the first save effect %s)',
    async (_what, changed) => {
      await mount();
      const loaded = (await service().loadAppData())!; // the page never hears of the move: the worst case
      service().endMove(P);
      await env.put('P', 'Moved plan', 'ann', ['p1']);
      await service().saveAppData({ ...loaded, showMonths: true });
      await wait(400);
      await untilSaved();
      expect([await env.nameOf('P'), await env.releasesOf('P')]).toEqual(['Moved plan', ['p1']]);

      // Deleted elsewhere since: once a load without it has been applied, no save creates it again.
      service().endMove({ ...P, project: { ...P.project, id: 'Q' } });
      const lists = env.holdLists();
      const applied = pageData()!.requestReload();
      await until(lists.seen);
      if (changed) await rename('Alpha meanwhile');
      lists.release();
      await act(async () => { await applied; });
      await wait(300);
      await rename('Alpha later');
      await wait(300);
      await untilSaved();
      expect(await env.nameOf('Q')).toBeUndefined();
      expect(await env.nameOf('A')).toBe('Alpha later');
    });

  it('a queued save that lacks it gets it as the load has it, not as the move wrote it', async () => {
    const s = new FirestoreGanttStorageServiceImpl(env.db as never, 'ann', () => {});
    const loaded = (await s.loadAppData())!;
    await env.put('P', 'Moved plan', 'ann', ['p1']);
    s.endMove(P);
    await env.put('P', 'Renamed elsewhere', 'ann', ['p1']);
    const reload = (await s.loadAppData())!;
    await s.beginMove(1_000);
    await s.saveAppData({ ...loaded, showMonths: true });
    s.noteApplied(reload);
    s.finishMove();
    await new Promise((r) => { setTimeout(r, 400); });
    expect(await env.nameOf('P')).toBe('Renamed elsewhere');
    expect(await env.setting('showMonths')).toBe(true);
    s.dispose();
  });

  it('deleted on the page after its reload stays deleted (1f §1.5)', async () => {
    await mount();
    const move = await moveP();
    await until(() => move.applied);
    await untilSaved();
    await edit((d) => ({ ...d, projects: d.projects.filter((p) => p.id !== 'P'), releases: d.releases.filter((r) => r.projectId !== 'P') }));
    await wait(400);
    await untilSaved();
    expect(shown()).toEqual(['A:Alpha']);
    expect(await env.nameOf('P')).toBeUndefined();
  });

  it('deleted on the page after its reload, and not yet in the account: the page knows something is unsent', async () => {
    await mount();
    const move = await moveP();
    await until(() => move.applied);
    await untilSaved();
    env.failSaves('failed-precondition');
    await edit((d) => ({ ...d, projects: d.projects.filter((p) => p.id !== 'P'), releases: d.releases.filter((r) => r.projectId !== 'P') }));
    await wait(400);
    expect(service().unsentChanges()).toEqual({ projects: [], other: true });
  });

  it('two in one move: nothing of the page is sent between them, and a move that throws lets saves go (H2)', async () => {
    await mount();
    const reportsBefore = reports.length;
    await act(async () => { await service().beginMove(5_000); });
    for (const id of ['P', 'Q']) {
      await env.put(id, id, 'ann', []);
      service().endMove({ project: { id, name: id, owner: 'ann' }, releases: [] });
      await rename(`Alpha, after ${id}`);
      await wait(300);
      expect([await env.nameOf('A'), reports.length]).toEqual(['Alpha', reportsBefore]);
    }
    service().finishMove();
    await wait(300);
    await untilSaved();
    expect([await env.nameOf('A'), await env.nameOf('P'), await env.nameOf('Q')]).toEqual(['Alpha, after Q', 'P', 'Q']);
    await expect(moveP(async () => { throw new Error('the account refused'); })).rejects.toThrow();
    await rename('Alpha, after the failure');
    await wait(300);
    await untilSaved();
    expect(await env.nameOf('A')).toBe('Alpha, after the failure');
  });
});
