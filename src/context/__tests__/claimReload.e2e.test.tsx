// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// v0.39.3: the invitation-claim reload must not lose work that has not reached the account.
//
// Until v0.39.3 `spert:models-changed` reloaded the account at once. A save not yet landed (in its debounce, waiting
// for a retry, or a focused field's draft committed at the reload's unmount) then ran with the data read from the
// screen before the reload. That data lacked the claimed project, so its diff deleted it, the rules refused the whole
// save, and the change was lost (L1, L2, L5, L6). A save in flight whose answer arrived after the reload installed that
// data as the baseline, and every later save of the session was refused (L3, L4b). A claim of another app's rows
// reloaded too, and lost the same changes without any refusal (O1, O2, O5, O6). Each case was first reproduced with the
// real SDK against the Firestore emulator and the deployed rules (the release's report); here it runs against the
// repository's in-memory Firestore with this app's rules.
//
// What runs: the real AppDataProvider, FirestoreGanttStorageServiceImpl, its save executor, and useBufferedField. Only
// firebase/firestore (the fake below), lib/firebase and StorageContext (which hands the provider the service) are
// replaced. The fake is cloudProjectSync.e2e.test.tsx's at 6237818 (:55-:298), copied, with one addition: a commit's
// answer can reach the client late (`answerDelayMs`, `answerDelayNext`). Its transaction is the repository's
// fakeRunTransaction (reads before writes, a changed read aborts and re-runs, transient codes retried 5 times), so a
// failed save here is a persistent failure, cleared by the test when the save should land.
//
// Every case passes with no claim (the controls), and every case but the controls fails against v0.39.2's
// AppDataContext.tsx and firestore-gantt-storage-service.ts (the release's falsification table).

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, act, cleanup, fireEvent } from '@testing-library/react';
import { useLayoutEffect } from 'react';

vi.setConfig({ testTimeout: 30000 });

const fake = vi.hoisted(() => {
  type Data = Record<string, unknown>;
  type Ref = { path: string };
  type Constraint = { field: string; op: string; value: unknown };
  type Op = { op: 'set' | 'delete'; path: string; data?: Data };
  type Write = Op & { t: number; by: 'app' | 'remote' };
  type Commit = { n: number; ops: string[]; start: number; end: number | null; ok: boolean | null; answerHeld?: boolean };
  type Listen = {
    path: string; project: string; openedAt: number; existed: boolean; closedAt: number | null; live: boolean;
    view: string | null; next: (snapshot: unknown) => void; error: (err: unknown) => void;
    timers: ReturnType<typeof setTimeout>[];
  };
  const UID = 'u1';
  const defaults = () => ({
    readDelayMs: 0,
    commitDelayMs: 0,
    listenerDenialMs: 0,
    snapshots: 'cache-first' as 'never' | 'cache-first',
    rules: true,
    f14: 'open' as 'open' | 'next',
    failCommits: null as unknown, // while set, every commit rejects with it
    failWhen: null as null | ((paths: string[]) => unknown), // a commit rejects with what this returns
    onRead: null as null | ((path: string) => void), // at the start of every getDoc
    onCommit: null as null | ((paths: string[]) => void), // at the start of every commit
    // v0.39.3: the next `answerDelayNext` commits that succeed are applied on the server at once, and their answer
    // reaches the client `answerDelayMs` later (a save in flight whose answer is late).
    answerDelayMs: 0,
    answerDelayNext: 0,
  });
  const config = defaults();
  const state = {
    docs: new Map<string, Data>(), writes: [] as Write[], commits: [] as Commit[], listens: [] as Listen[],
    pending: [] as Op[][], generation: 0, t0: 0,
  };
  const now = () => Math.round((performance.now() - state.t0) * 10) / 10;
  const denied = () => Object.assign(new Error('Missing or insufficient permissions.'), { code: 'permission-denied' });
  const unavailable = () => Object.assign(new Error('raw transport detail'), { code: 'unavailable' });
  const field = (data: Data, path: string) =>
    path.split('.').reduce<unknown>((obj, key) => (obj as Data | undefined)?.[key], data);
  const matches = (data: Data, c: Constraint) =>
    (c.op === 'in' ? (c.value as unknown[]).includes(field(data, c.field)) : field(data, c.field) === c.value);
  const childrenOf = (path: string, docs: Map<string, Data>) => {
    const depth = path.split('/').length + 1;
    return Array.from(docs.keys()).filter((p) => p.startsWith(`${path}/`) && p.split('/').length === depth).sort();
  };
  const parentOf = (path: string) => path.split('/').slice(0, -1).join('/');
  const projectOf = (path: string) => path.split('/').slice(0, 2).join('/');
  const roleOf = (project: Data | undefined) => (project?.members as Data | undefined)?.[UID] as string | undefined;
  const mayWrite = (project: Data | undefined) => ['owner', 'editor'].includes(roleOf(project) ?? '');
  /**
   * v0.38.3: the Leave statement (spert-landing-page firestore.rules at
   * c45ff63, A-01). The document after the write differs from the one before
   * only in `members`, which lost this user's key and nothing else.
   */
  const isOwnLeave = (project: Data, after: Data | undefined) => {
    if (!after) return false;
    const { members: before, ...rest } = project;
    const { members: now, ...restAfter } = after;
    const expected = { ...(before as Data) };
    delete expected[UID];
    return JSON.stringify(rest) === JSON.stringify(restAfter) && JSON.stringify(now) === JSON.stringify(expected);
  };
  /** The rules, for one write of this user's, against the state before its batch. */
  const allowed = (op: Op, pre: Map<string, Data>): boolean => {
    if (!config.rules) return true;
    if (op.path.startsWith('ganttapp_settings/')) return op.path === `ganttapp_settings/${UID}`;
    if (!op.path.startsWith('ganttapp_projects/')) return true;
    const project = pre.get(projectOf(op.path));
    if (op.path.split('/').length > 2) return mayWrite(project); // a release or a snapshot
    if (op.op === 'delete') return roleOf(project) === 'owner'; // refused for a missing document too
    if (!project) return op.data?.owner === UID && (op.data?.members as Data | undefined)?.[UID] === 'owner';
    if (roleOf(project) && roleOf(project) !== 'owner' && isOwnLeave(project, op.data)) return true;
    if (roleOf(project) === 'owner') return true;
    return roleOf(project) === 'editor' && op.data?.owner === project.owner
      && JSON.stringify(op.data?.members) === JSON.stringify(project.members);
  };
  // Every call waits its configured delay. A call left over from an earlier
  // test never settles, so it cannot reach the next test's documents.
  const pause = async (ms: number) => {
    const generation = state.generation;
    if (ms > 0) await new Promise((resolve) => { setTimeout(resolve, ms); });
    if (generation !== state.generation) await new Promise(() => {});
  };
  /** What a listener on `path` sees: the server's documents with this client's unacknowledged writes laid over them. */
  const viewOf = (path: string) => {
    const docs = new Map(state.docs);
    let hasPendingWrites = false;
    state.pending.forEach((ops) => ops.forEach((o) => {
      if (parentOf(o.path) !== path) return;
      hasPendingWrites = true;
      if (o.op === 'set') docs.set(o.path, o.data!); else docs.delete(o.path);
    }));
    const paths = childrenOf(path, docs);
    return { docs, paths, hasPendingWrites, key: JSON.stringify(paths.map((p) => [p, docs.get(p)])) };
  };
  /** A snapshot is raised when the documents a listener sees change, or as its first. */
  const emit = (l: Listen, first: boolean) => {
    if (!l.live) return;
    const v = viewOf(l.path);
    if (!first && v.key === l.view) return;
    l.view = v.key;
    l.next({
      docs: v.paths.map((p) => ({ id: p.split('/').pop()!, ref: { path: p }, data: () => structuredClone(v.docs.get(p)) })),
      metadata: { hasPendingWrites: v.hasPendingWrites, fromCache: first },
    });
  };
  const refuse = (l: Listen, ms: number) => {
    const generation = state.generation;
    l.timers.push(setTimeout(() => {
      if (generation !== state.generation || !l.live) return;
      l.live = false;
      l.closedAt = now();
      l.error(denied());
    }, ms));
  };
  /** This client's own writes, issued, acknowledged or rolled back. */
  const notifyLocal = (ops: Op[]) => {
    state.listens.forEach((l) => { if (ops.some((o) => parentOf(o.path) === l.path)) emit(l, false); });
  };
  const commit = async (ops: Op[]) => {
    const record: Commit = { n: state.commits.length + 1, ops: ops.map((o) => `${o.op} ${o.path}`), start: now(), end: null, ok: null };
    state.commits.push(record);
    config.onCommit?.(ops.map((o) => o.path));
    state.pending.push(ops);
    notifyLocal(ops);
    const generation = state.generation;
    try {
      await pause(config.commitDelayMs);
      const pre = new Map(state.docs);
      const refusal = config.failCommits ?? config.failWhen?.(ops.map((o) => o.path))
        ?? (ops.every((o) => allowed(o, pre)) ? null : denied());
      record.end = now();
      record.ok = !refusal;
      if (refusal) throw refusal;
      ops.forEach((o) => {
        state.writes.push({ ...o, t: now(), by: 'app' });
        if (o.op === 'set') state.docs.set(o.path, structuredClone(o.data!));
        else state.docs.delete(o.path);
      });
    } finally {
      state.pending = state.pending.filter((p) => p !== ops);
      // The SDK's rollback: its snapshot follows the rejection by about 1 ms.
      if (record.ok === false) setTimeout(() => { if (generation === state.generation) notifyLocal(ops); }, 1);
    }
    notifyLocal(ops);
    if (config.answerDelayNext > 0) {
      config.answerDelayNext -= 1;
      record.answerHeld = true;
      await pause(config.answerDelayMs);
    }
  };
  const api = {
    collection: (_db: unknown, path: string) => ({ path }),
    doc: (_db: unknown, path: string) => ({ path }),
    query: (ref: Ref, ...constraints: Constraint[]) => ({ path: ref.path, constraints }),
    where: (fieldPath: string, op: string, value: unknown) => ({ field: fieldPath, op, value }),
    getDocs: async (q: { path: string; constraints?: Constraint[] }) => {
      await pause(config.readDelayMs);
      if (/^ganttapp_projects\/[^/]+\/(releases|snapshots)$/.test(q.path) && !roleOf(state.docs.get(projectOf(q.path)))) {
        throw denied();
      }
      const docs = childrenOf(q.path, state.docs)
        .filter((p) => (q.constraints ?? []).every((c) => matches(state.docs.get(p)!, c)))
        .map((p) => ({ id: p.split('/').pop()!, ref: { path: p }, data: () => structuredClone(state.docs.get(p)) }));
      return { docs };
    },
    getDoc: async (ref: Ref) => {
      config.onRead?.(ref.path);
      await pause(config.readDelayMs);
      const data = state.docs.get(ref.path);
      // The rules refuse to read a project document this user is not a member of, or that does not exist.
      if (/^ganttapp_projects\/[^/]+$/.test(ref.path) && !roleOf(data)) throw denied();
      return { exists: () => !!data, data: () => (data ? structuredClone(data) : undefined) };
    },
    setDoc: async (ref: Ref, data: Data, options?: { merge?: boolean }) =>
      commit([{ op: 'set', path: ref.path, data: options?.merge ? { ...state.docs.get(ref.path), ...data } : structuredClone(data) }]),
    deleteDoc: async (ref: Ref) => commit([{ op: 'delete', path: ref.path }]),
    writeBatch: () => {
      const ops: Op[] = [];
      return {
        set: (ref: Ref, data: Data, options?: { merge?: boolean }) => {
          ops.push({ op: 'set', path: ref.path, data: structuredClone(options?.merge ? { ...state.docs.get(ref.path), ...data } : data) });
        },
        delete: (ref: Ref) => { ops.push({ op: 'delete', path: ref.path }); },
        commit: () => commit(ops),
      };
    },
    // Release listeners. One on a project this user cannot read is refused;
    // otherwise, in 'cache-first' mode, its first snapshot comes from the cache.
    onSnapshot: (q: Ref, next: (snapshot: unknown) => void, error: (err: unknown) => void) => {
      const project = q.path.replace(/\/releases$/, '');
      const l: Listen = {
        path: q.path, project, openedAt: now(), existed: state.docs.has(project), closedAt: null, live: true,
        view: null, next, error, timers: [],
      };
      state.listens.push(l);
      const generation = state.generation;
      if (!roleOf(state.docs.get(project))) refuse(l, config.listenerDenialMs);
      else if (config.snapshots === 'cache-first') {
        l.timers.push(setTimeout(() => { if (generation === state.generation) emit(l, true); }, 5));
      }
      return () => {
        if (l.live) { l.live = false; l.closedAt = now(); }
        l.timers.forEach((t) => clearTimeout(t));
      };
    },
    serverTimestamp: () => 'server-timestamp',
    deleteField: () => ({ deleteField: true }),
    Timestamp: class Timestamp { toMillis() { return 0; } },
  };
  /** A write by another device or user, committed; it reaches this client's listeners a moment later. */
  const push = (path: string, data: Data | null) => {
    if (data) state.docs.set(path, structuredClone(data)); else state.docs.delete(path);
    state.writes.push({ op: data ? 'set' : 'delete', path, ...(data ? { data } : {}), t: now(), by: 'remote' });
    const generation = state.generation;
    setTimeout(() => {
      if (generation !== state.generation) return;
      state.listens.forEach((l) => {
        if (!l.live || parentOf(path) !== l.path) return;
        // The emulator checks the rules again before it pushes a change.
        if (!roleOf(state.docs.get(l.project))) refuse(l, 0); else emit(l, false);
      });
    }, 1);
  };
  /** The owner removes this user from a project, or the project is deleted elsewhere. */
  const revoke = (projectId: string, how: 'remove' | 'delete') => {
    const path = `ganttapp_projects/${projectId}`;
    const doc = state.docs.get(path)!;
    if (how === 'delete') {
      state.docs.delete(path);
      state.writes.push({ op: 'delete', path, t: now(), by: 'remote' });
    } else {
      const members = { ...(doc.members as Data) };
      delete members[UID];
      state.docs.set(path, { ...doc, members });
      state.writes.push({ op: 'set', path, data: { ...doc, members }, t: now(), by: 'remote' });
    }
    if (config.f14 === 'open') {
      state.listens.forEach((l) => { if (l.live && l.project === path) refuse(l, config.listenerDenialMs); });
    }
  };
  const reset = () => {
    state.generation += 1;
    state.docs.clear();
    state.writes.length = 0;
    state.commits.length = 0;
    state.listens.length = 0;
    state.pending = [];
    state.t0 = performance.now();
    Object.assign(config, defaults());
  };
  return { state, config, api, reset, push, revoke, now, denied, unavailable };
});

// A real transaction over this fake: the save's phase 2 runs in one.
vi.mock('firebase/firestore', async () => {
  const { transactionOverFake } = await import('../../test/fakeRunTransaction');
  return { ...fake.api, runTransaction: transactionOverFake(fake.api, fake.state.docs) };
});

vi.mock('../../lib/firebase', () => ({
  auth: { currentUser: { uid: 'u1' } },
  db: {},
  isFirebaseAvailable: true,
  getSendInvitationEmail: () => null,
  getClaimPendingInvitations: () => null,
  getRevokeInvite: () => null,
  getResendInvite: () => null,
}));

const holder = vi.hoisted(() => ({ svc: null as unknown, ctx: null as unknown, errors: [] as string[], reads: 0, namesRead: [] as unknown[] }));
vi.mock('../StorageContext', () => ({ useStorage: () => ({ storage: holder.svc }) }));

import { AppDataProvider, useAppData } from '../AppDataContext';
import { FirestoreGanttStorageServiceImpl } from '../../shared/storage/firestore-gantt-storage-service';
import { useBufferedField } from '../../shared/hooks/useBufferedField';
import type { AppData } from '../../shared/types/app';

type Ctx = ReturnType<typeof useAppData>;
const ctx = () => holder.ctx as Ctx;
const svc = () => holder.svc as FirestoreGanttStorageServiceImpl;
const PERMISSION_DENIED_SHOWN = 'Permission denied. Please check your account access.';

const STAMP = '2026-01-01T00:00:00.000Z';
const releaseDoc = (name: string, order: number) =>
  ({ name, startDate: '2027-01-04', earlyFinishDate: '2027-02-01', lateFinishDate: '2027-03-01', order });
const projectDoc = (name: string, owner: string, members: Record<string, string>, order: number) => ({
  name, owner, members, finishDate: null, order, schemaVersion: 1, _originRef: `uid:${owner}`,
  createdAt: STAMP, updatedAt: STAMP, _changeLog: [],
});

/** This user's project A "Alpha" (release r1), and S "Shared plan" (release s1), owned by u2, not yet shared. */
function seed() {
  const docs = fake.state.docs;
  docs.set('ganttapp_projects/A', projectDoc('Alpha', 'u1', { u1: 'owner' }, 0));
  docs.set('ganttapp_projects/A/releases/r1', releaseDoc('Release one', 0));
  docs.set('ganttapp_projects/S', projectDoc('Shared plan', 'u2', { u2: 'owner' }, 1));
  docs.set('ganttapp_projects/S/releases/s1', releaseDoc('Their release', 0));
  docs.set('ganttapp_settings/u1', { schemaVersion: 1, showTodayLine: true, showMonths: false, preparedBy: '', showPreparedBy: false });
}

function Probe() {
  const c = useAppData();
  useLayoutEffect(() => { holder.ctx = c; });
  return null;
}
/** Project A's name through the app's own buffered field, mounted only while not loading (pages/index.tsx). */
function NameField() {
  const c = useAppData();
  const a = c.data.projects.find(p => p.id === 'A');
  const f = useBufferedField({
    storeValue: a?.name ?? '',
    onCommit: (v) => c.updateData(d => ({ ...d, projects: d.projects.map(p => (p.id === 'A' ? { ...p, name: v } : p)) })),
  });
  return <input aria-label="name" value={f.draft} onChange={f.handleChange} onFocus={f.handleFocus} onBlur={f.handleBlur} onKeyDown={f.handleKeyDown} />;
}
function Page() { const c = useAppData(); return c.loading ? <p>Loading...</p> : <NameField />; }

const sleep = (ms: number) => act(async () => { await new Promise((r) => { setTimeout(r, ms); }); });
async function until(check: () => boolean, ms = 12000) {
  for (let waited = 0; waited < ms && !check(); waited += 50) await sleep(50);
}
const onScreen = (id: string) => ctx().data.projects.find(p => p.id === id);
const inAccount = (path: string) => fake.state.docs.get(path) as Record<string, unknown> | undefined;
const rename = (name: string) =>
  act(() => { ctx().updateData(d => ({ ...d, projects: d.projects.map(p => (p.id === 'A' ? { ...p, name } : p)) })); });
const addProjectN = () => act(() => {
  ctx().updateData(d => ({
    ...d,
    projects: [...d.projects, { id: 'N', name: 'New plan', owner: 'u1' }],
    releases: [...d.releases, { id: 'n1', projectId: 'N', name: 'N release', startDate: '2027-01-04', earlyFinishDate: '2027-02-01', lateFinishDate: '2027-03-01' }],
  } as AppData));
});
const saveFailed = () => fake.state.commits.some(c => c.ok === false);

async function mount() {
  holder.svc = new FirestoreGanttStorageServiceImpl({} as never, 'u1', (e) => { if (e) holder.errors.push(e); });
  render(<AppDataProvider><Probe /><Page /></AppDataProvider>);
  await until(() => !ctx().loading && !!onScreen('A'));
  await sleep(400); // the listeners' first deliveries, and their save
  holder.reads = 0;
  holder.namesRead = [];
}

type Rows = 'ganttapp' | 'other';
/**
 * The claim. A GanttApp row: the server has added u1 to S (as the claim callable does), then the dispatcher's event
 * with the callable's row shape. Another app's rows only: no change here, the same event.
 */
function claim(rows: Rows) {
  if (rows === 'ganttapp') {
    fake.state.docs.set('ganttapp_projects/S', projectDoc('Shared plan', 'u2', { u2: 'owner', u1: 'editor' }, 1));
  }
  const claimed = rows === 'ganttapp'
    ? [{ appId: 'ganttapp', modelId: 'S', modelName: 'Shared plan' }]
    : [{ appId: 'spertahp', modelId: 'M1', modelName: 'Their model' }];
  act(() => { window.dispatchEvent(new CustomEvent('spert:models-changed', { detail: { claimed } })); });
}
/** Until the claim's outcome is on screen: S (a GanttApp row), or a while (another app's rows). */
async function afterClaim(rows: Rows | null) {
  if (rows === 'ganttapp') await until(() => !ctx().loading && !!onScreen('S'));
  else await sleep(800);
}
/** A later edit, then what every case expects: it was saved, S is intact, and no save was refused. */
async function laterEditSaved(rows: Rows | null) {
  act(() => { ctx().setShowMonths(true); });
  await sleep(600);
  expect(inAccount('ganttapp_settings/u1')?.showMonths).toBe(true);
  expect(inAccount('ganttapp_projects/S')?.name).toBe('Shared plan');
  expect(!!onScreen('S')).toBe(rows === 'ganttapp');
  expect(holder.errors).not.toContain(PERMISSION_DENIED_SHOWN);
}

beforeEach(() => {
  fake.reset();
  seed();
  holder.errors = [];
  holder.reads = 0;
  holder.namesRead = [];
  // Each account read ends with the settings document: count it, and note A's name in the account at that moment.
  fake.config.onRead = (path) => {
    if (!path.startsWith('ganttapp_settings/')) return;
    holder.reads += 1;
    holder.namesRead.push(fake.state.docs.get('ganttapp_projects/A')?.name);
  };
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  svc()?.dispose();
  vi.restoreAllMocks();
});

describe.each([
  ['a GanttApp invitation is claimed', 'ganttapp'],
  ["only another app's invitation is claimed", 'other'],
  ['control: no claim', null],
] as const)('the claim reload keeps unsaved work: %s', (_label, rows) => {
  it('L1: a rename whose save failed and waits for its retry is kept', async () => {
    await mount();
    fake.config.failCommits = fake.unavailable();
    await rename('Alpha renamed');
    await until(saveFailed);
    fake.config.failCommits = null; // its 2 s retry will land
    if (rows) claim(rows);
    await afterClaim(rows);
    await until(() => inAccount('ganttapp_projects/A')?.name === 'Alpha renamed', 4000);
    await sleep(300);
    expect(onScreen('A')?.name).toBe('Alpha renamed');
    expect(inAccount('ganttapp_projects/A')?.name).toBe('Alpha renamed');
    await laterEditSaved(rows);
    expect(inAccount('ganttapp_projects/A')?.name).toBe('Alpha renamed');
  });

  it('L2: a new project, with a release, whose first save failed is created', async () => {
    await mount();
    fake.config.failCommits = fake.unavailable();
    await addProjectN();
    await until(saveFailed);
    fake.config.failCommits = null;
    if (rows) claim(rows);
    await afterClaim(rows);
    await until(() => !!inAccount('ganttapp_projects/N/releases/n1'), 4000);
    await sleep(300);
    expect(onScreen('N')?.name).toBe('New plan');
    await laterEditSaved(rows);
    expect(inAccount('ganttapp_projects/N')?.name).toBe('New plan');
    expect(inAccount('ganttapp_projects/N/releases/n1')?.name).toBe('N release');
  });

  it('L3: a save in flight whose answer comes after the claim leaves later saves working', async () => {
    await mount();
    fake.config.answerDelayMs = 1200;
    fake.config.answerDelayNext = 1;
    await rename('Alpha 2');
    await until(() => fake.state.commits.some(c => c.answerHeld));
    if (rows) claim(rows);
    await afterClaim(rows);
    await sleep(1500); // the answer has arrived
    await rename('Alpha 3');
    await sleep(600);
    expect(inAccount('ganttapp_projects/A')?.name).toBe('Alpha 3');
    await laterEditSaved(rows);
  });

  it("L4b: the listeners' automatic save in flight at the claim leaves later saves working", async () => {
    fake.config.answerDelayMs = 1200;
    fake.config.answerDelayNext = 1;
    holder.svc = new FirestoreGanttStorageServiceImpl({} as never, 'u1', (e) => { if (e) holder.errors.push(e); });
    render(<AppDataProvider><Probe /><Page /></AppDataProvider>);
    await until(() => fake.state.commits.some(c => c.answerHeld));
    expect(fake.state.commits.some(c => c.answerHeld)).toBe(true); // the automatic save is in flight
    if (rows) claim(rows);
    await afterClaim(rows);
    await sleep(1500);
    await rename('Alpha edited');
    await sleep(600);
    expect(inAccount('ganttapp_projects/A')?.name).toBe('Alpha edited');
    await laterEditSaved(rows);
  });

  it('L5: a rename still in its 200 ms debounce is kept', async () => {
    await mount();
    await rename('Alpha typed');
    if (rows) claim(rows);
    await afterClaim(rows);
    await sleep(300);
    expect(onScreen('A')?.name).toBe('Alpha typed');
    await laterEditSaved(rows);
    expect(inAccount('ganttapp_projects/A')?.name).toBe('Alpha typed');
  });

  it("L6: a focused field's draft is kept", async () => {
    await mount();
    const field = document.querySelector('input[aria-label="name"]') as HTMLInputElement;
    act(() => { field.focus(); fireEvent.change(field, { target: { value: 'Alpha focused' } }); });
    if (rows) claim(rows);
    await afterClaim(rows);
    await sleep(300);
    // The person leaves the field, if it is still the focused one (with no reload, it is), and so commits it.
    const now = document.querySelector('input[aria-label="name"]') as HTMLInputElement | null;
    if (now && document.activeElement === now) act(() => { now.blur(); });
    await sleep(300);
    expect(onScreen('A')?.name).toBe('Alpha focused');
    // The draft was committed and saved before the account was read, as a blur would have done.
    if (rows === 'ganttapp') expect(holder.namesRead[0]).toBe('Alpha focused');
    await laterEditSaved(rows);
    expect(inAccount('ganttapp_projects/A')?.name).toBe('Alpha focused');
  });
});

describe('the claim reload, around its read', () => {
  it("another app's rows only: the account is not read again", async () => {
    await mount();
    claim('other');
    await sleep(800);
    expect(holder.reads).toBe(0);
  });

  it('R1: a change made while the reload reads is made again on the loaded data, and saved', async () => {
    await mount();
    fake.config.readDelayMs = 300;
    claim('ganttapp');
    await until(() => holder.reads > 0 || ctx().loading, 2000);
    await sleep(450); // the project list has been read; the reload is still reading
    expect(ctx().loading).toBe(true);
    await rename('Alpha during the read'); // as an awaited action finishing now would
    await until(() => !ctx().loading && !!onScreen('S'));
    fake.config.readDelayMs = 0;
    await sleep(600);
    expect(onScreen('A')?.name).toBe('Alpha during the read');
    expect(inAccount('ganttapp_projects/A')?.name).toBe('Alpha during the read');
    await laterEditSaved('ganttapp');
    expect(inAccount('ganttapp_projects/A')?.name).toBe('Alpha during the read');
  });

  it('R1b: the same, for a change given as whole data built from the screen before the reload', async () => {
    await mount();
    fake.config.readDelayMs = 300;
    claim('ganttapp');
    await until(() => ctx().loading, 2000);
    await sleep(450);
    expect(ctx().loading).toBe(true);
    const shown = ctx().data; // as a handler holding the rendered data would build it
    act(() => { ctx().updateData({ ...shown, projects: shown.projects.map(p => (p.id === 'A' ? { ...p, name: 'Alpha whole' } : p)) }); });
    await until(() => !ctx().loading && !!onScreen('S'));
    fake.config.readDelayMs = 0;
    await sleep(600);
    expect(onScreen('A')?.name).toBe('Alpha whole');
    expect(inAccount('ganttapp_projects/A')?.name).toBe('Alpha whole');
    await laterEditSaved('ganttapp');
  });

  it('R2: a setting changed while the reload reads keeps its value, and is saved', async () => {
    await mount();
    fake.config.readDelayMs = 300;
    claim('ganttapp');
    await until(() => ctx().loading, 2000);
    await sleep(450);
    expect(ctx().loading).toBe(true);
    act(() => { ctx().setPreparedBy('Bob'); });
    await until(() => !ctx().loading && !!onScreen('S'));
    fake.config.readDelayMs = 0;
    await sleep(600);
    expect(ctx().preparedBy).toBe('Bob');
    expect(inAccount('ganttapp_settings/u1')?.preparedBy).toBe('Bob');
  });

  it('W1: while a save keeps failing, the reload waits, and at its bound is not applied', async () => {
    await mount();
    fake.config.failCommits = fake.unavailable();
    await rename('Alpha offline');
    await until(saveFailed);
    claim('ganttapp');
    await sleep(10_600); // past the 10 s bound
    expect(holder.reads).toBe(0);
    expect(onScreen('S')).toBeUndefined();
    expect(onScreen('A')?.name).toBe('Alpha offline');
    fake.config.failCommits = null; // back online: the queued save's retry lands
    await until(() => inAccount('ganttapp_projects/A')?.name === 'Alpha offline', 20000);
    expect(inAccount('ganttapp_projects/A')?.name).toBe('Alpha offline');
    expect(inAccount('ganttapp_projects/S')?.name).toBe('Shared plan');
  }, 45000);
});

describe("the service's baseline", () => {
  it('E1: a save whose answer arrives after a later load was adopted does not become the baseline', async () => {
    const service = new FirestoreGanttStorageServiceImpl({} as never, 'u1', (e) => { if (e) holder.errors.push(e); });
    holder.svc = service;
    const first = (await service.loadAppData())!;
    fake.config.answerDelayMs = 600;
    fake.config.answerDelayNext = 1;
    await service.saveAppData({ ...first, projects: first.projects.map(p => ({ ...p, name: 'Alpha 2' })) });
    await until(() => fake.state.commits.some(c => c.answerHeld));
    fake.state.docs.set('ganttapp_projects/S', projectDoc('Shared plan', 'u2', { u2: 'owner', u1: 'editor' }, 1));
    const second = (await service.loadAppData())!; // adopted while the save is in flight
    expect(second.projects.map(p => p.id)).toEqual(['A', 'S']);
    await sleep(900); // the answer arrives
    await service.saveAppData({ ...second, showMonths: true });
    await sleep(500);
    expect(inAccount('ganttapp_settings/u1')?.showMonths).toBe(true);
    expect(inAccount('ganttapp_projects/S')?.members).toEqual({ u2: 'owner', u1: 'editor' });
    expect(holder.errors).not.toContain(PERMISSION_DENIED_SHOWN);
  });

  it('S1: a save made during a Leave is sent when the Leave ends, so the claim reload need not wait for its bound', async () => {
    fake.state.docs.set('ganttapp_projects/S', projectDoc('Shared plan', 'u2', { u2: 'owner', u1: 'editor' }, 1));
    const service = new FirestoreGanttStorageServiceImpl({} as never, 'u1', (e) => { if (e) holder.errors.push(e); });
    holder.svc = service;
    const loaded = (await service.loadAppData())!;
    fake.config.commitDelayMs = 500;
    const leaving = service.leaveProject('S');
    await service.saveAppData({ ...loaded, projects: loaded.projects.map(p => (p.id === 'A' ? { ...p, name: 'Alpha meanwhile' } : p)) });
    await sleep(300); // its 200 ms debounce runs out while the Leave is in flight
    await act(async () => { await leaving; });
    fake.config.commitDelayMs = 0;
    expect(await service.whenSaved(3000)).toBe(true);
    expect(inAccount('ganttapp_projects/A')?.name).toBe('Alpha meanwhile');
  });

  it("U1: a successful load leaves a failed save's message in place", async () => {
    // Moved here from cloudNotLoaded.e2e.test.tsx at v0.39.3, where a claim reload reached it over a queued failed
    // save; the claim reload now waits for that save. Fails if a load starts clearing every message, not only its own.
    const reports: (string | null)[] = [];
    const service = new FirestoreGanttStorageServiceImpl({} as never, 'u1', (e) => { reports.push(e); });
    holder.svc = service;
    const first = (await service.loadAppData())!;
    fake.config.failCommits = fake.unavailable();
    await service.saveAppData({ ...first, showMonths: true });
    await until(() => reports.some(r => r !== null));
    service.cancelPendingSaves();
    fake.config.failCommits = null;
    await service.loadAppData();
    expect(reports[reports.length - 1]).toBe('Service temporarily unavailable. Please try again later.');
  });
});
