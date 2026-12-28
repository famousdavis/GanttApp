// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Deleting a cloud project deletes its releases and saved snapshots with it: from the Delete button
// (service.deleteProject), and by a save whose data no longer holds a project, as an import that replaces one makes.
//
// The service and the save executor run for real, against an in-memory Firestore that applies the rules these deletes
// meet (spert-landing-page firestore.rules, ganttapp_projects): only the owner may delete a project; a release or a
// snapshot is read and written by a project's members, judged by the project as it was before the commit; and nothing
// under a project that is not there can be read or written.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { Firestore } from 'firebase/firestore';
import type { AppData } from '../../types/app';

const fake = vi.hoisted(() => {
  type Data = Record<string, unknown>;
  type Op = { op: 'set' | 'delete'; path: string; data?: Data; update?: boolean };
  type Ref = { path: string };
  type Constraint = { field: string; op: string; value: unknown };
  const state = {
    docs: new Map<string, Data>(),
    /** Each commit that landed, as its writes. */
    commits: [] as Op[][],
    listeners: [] as { path: string; error: (e: unknown) => void }[],
    /** What a list or a document read of a path rejects with. */
    failRead: null as null | ((path: string) => unknown),
    /** What a commit rejects with. */
    failCommit: null as null | ((ops: Op[]) => unknown),
    /** Awaited at the start of every commit. */
    beforeCommit: null as null | ((ops: Op[]) => Promise<void> | void),
    /** Lists are answered from the browser's cache, as when offline. */
    fromCache: false,
    auth: { currentUser: { uid: 'u1' } as { uid: string } | null },
  };
  const denied = () => Object.assign(new Error('raw'), { code: 'permission-denied' });
  const projectPath = (path: string) => path.split('/').slice(0, 2).join('/');
  const roleOn = (path: string) => (state.docs.get(projectPath(path))?.members as Data | undefined)?.u1;
  const isProject = (path: string) => path.startsWith('ganttapp_projects/') && path.split('/').length === 2;
  const isContent = (path: string) => path.startsWith('ganttapp_projects/') && path.split('/').length > 2;
  const mayRead = (path: string) => !path.startsWith('ganttapp_projects/') || !!roleOn(path);
  const mayWrite = (o: Op) => {
    if (isContent(o.path)) return ['owner', 'editor'].includes(roleOn(o.path) as string);
    if (!isProject(o.path)) return true;
    if (o.op === 'delete') return roleOn(o.path) === 'owner';
    return !state.docs.has(o.path) || ['owner', 'editor'].includes(roleOn(o.path) as string);
  };
  const commit = async (ops: Op[]) => {
    await state.beforeCommit?.(ops);
    const failure = state.failCommit?.(ops);
    if (failure) throw failure;
    if (!ops.every(mayWrite)) throw denied();
    state.commits.push(ops);
    ops.forEach((o) => { if (o.op === 'set') state.docs.set(o.path, structuredClone(o.data!)); else state.docs.delete(o.path); });
  };
  const checkRead = (path: string) => {
    const failure = state.failRead?.(path);
    if (failure) throw failure;
    if (!mayRead(path)) throw denied();
  };
  const field = (data: Data, path: string) => path.split('.').reduce<unknown>((o, k) => (o as Data | undefined)?.[k], data);
  const api = {
    collection: (_db: unknown, path: string) => ({ path }),
    doc: (_db: unknown, path: string) => ({ path }),
    query: (ref: Ref, ...constraints: Constraint[]) => ({ path: ref.path, constraints }),
    where: (f: string, op: string, value: unknown) => ({ field: f, op, value }),
    getDocs: async (q: { path: string; constraints?: Constraint[] }) => {
      if (q.path !== 'ganttapp_projects') checkRead(q.path);
      const depth = q.path.split('/').length + 1;
      const docs = Array.from(state.docs.keys())
        .filter((p) => p.startsWith(`${q.path}/`) && p.split('/').length === depth)
        .filter((p) => (q.constraints ?? []).every((c) => (c.value as unknown[]).includes(field(state.docs.get(p)!, c.field))))
        .map((path) => ({ id: path.split('/').pop()!, ref: { path }, data: () => structuredClone(state.docs.get(path)) }));
      return { docs, metadata: { fromCache: state.fromCache } };
    },
    getDoc: async (ref: Ref) => ({ exists: () => state.docs.has(ref.path), data: () => structuredClone(state.docs.get(ref.path)) }),
    setDoc: async (ref: Ref, data: Data) => commit([{ op: 'set', path: ref.path, data }]),
    deleteDoc: async (ref: Ref) => commit([{ op: 'delete', path: ref.path }]),
    writeBatch: () => {
      const ops: Op[] = [];
      return {
        set: (ref: Ref, data: Data) => { ops.push({ op: 'set', path: ref.path, data }); },
        delete: (ref: Ref) => { ops.push({ op: 'delete', path: ref.path }); },
        commit: () => commit(ops),
      };
    },
    onSnapshot: (q: Ref, _next: unknown, error: (e: unknown) => void) => {
      state.listeners.push({ path: q.path, error });
      return () => {};
    },
    deleteField: () => ({ deleteField: true }),
  };
  return { state, api, commit, checkRead, denied };
});

vi.mock('../cloud-transaction-wait', () => ({ waitToRunAgain: async () => {} }));
vi.mock('firebase/firestore', async () => {
  const { fakeRunTransaction } = await import('../../../test/fakeRunTransaction');
  const { state } = fake;
  return {
    ...fake.api,
    runTransaction: fakeRunTransaction({
      read: async (path) => { fake.checkRead(path); return state.docs.has(path) ? structuredClone(state.docs.get(path)) : undefined; },
      current: (path) => state.docs.get(path),
      commit: (ops) => fake.commit(ops),
      isDeleteField: (v) => !!v && typeof v === 'object' && (v as { deleteField?: unknown }).deleteField === true,
    }),
  };
});
vi.mock('../../../lib/firebase', () => ({
  auth: fake.state.auth, db: {}, isFirebaseAvailable: true, getRevokeInvite: () => null, getResendInvite: () => null,
}));

import { FirestoreGanttStorageServiceImpl } from '../firestore-gantt-storage-service';

const s = fake.state;
const P = 'ganttapp_projects';
const coded = (code: string) => Object.assign(new Error(`raw ${code}`), { code });
const seed = (id: string, releases: string[], snapshots: string[], role = 'owner') => {
  s.docs.set(`${P}/${id}`, { name: id, owner: role === 'owner' ? 'u1' : 'u2', members: { u1: role }, order: s.docs.size, schemaVersion: 1, _changeLog: [] });
  releases.forEach((r, order) => s.docs.set(`${P}/${id}/releases/${r}`, {
    name: r, startDate: '2026-01-01', earlyFinishDate: '2026-02-01', lateFinishDate: '2026-03-01', order,
  }));
  snapshots.forEach((x) => s.docs.set(`${P}/${id}/snapshots/${x}`, { name: x, timestamp: '2026-01-01T00:00:00.000Z', releases: [] }));
};
const under = (id: string) => Array.from(s.docs.keys()).filter((p) => p === `${P}/${id}` || p.startsWith(`${P}/${id}/`)).sort();
const paths = (ops: { op: string; path: string }[]) => ops.map((o) => `${o.op} ${o.path}`);
/** The commits that deleted something of this project, each as its writes. */
const deletesOf = (id: string) => s.commits.filter((c) => c.some((o) => o.op === 'delete' && o.path.startsWith(`${P}/${id}`))).map(paths);
const without = (data: AppData, id: string): AppData =>
  ({ ...data, projects: data.projects.filter((p) => p.id !== id), releases: data.releases.filter((r) => r.projectId !== id) });
const tick = (ms = 200) => vi.advanceTimersByTimeAsync(ms);

describe('deleting a cloud project', () => {
  let service: FirestoreGanttStorageServiceImpl;
  let onSaveResult: ReturnType<typeof vi.fn<(error: string | null) => void>>;
  const revoked: string[] = [];
  const onRevoked = (e: Event) => revoked.push((e as CustomEvent<{ projectId: string }>).detail.projectId);

  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    s.docs.clear();
    s.commits.length = 0;
    s.listeners.length = 0;
    s.failRead = null;
    s.failCommit = null;
    s.beforeCommit = null;
    s.fromCache = false;
    s.auth.currentUser = { uid: 'u1' };
    revoked.length = 0;
    window.addEventListener('ganttapp:project-revoked', onRevoked);
    onSaveResult = vi.fn<(error: string | null) => void>();
    service = new FirestoreGanttStorageServiceImpl({} as Firestore, 'u1', onSaveResult);
  });
  afterEach(() => {
    service.dispose();
    window.removeEventListener('ganttapp:project-revoked', onRevoked);
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  /** p1 with two releases and a snapshot, beside p2 with one of each; loaded. */
  const load = async () => {
    seed('p1', ['r1', 'r2'], ['s1']);
    seed('p2', ['r3'], ['s2']);
    return (await service.loadAppData())!;
  };
  const P1 = [`${P}/p1`, `${P}/p1/releases/r1`, `${P}/p1/releases/r2`, `${P}/p1/snapshots/s1`];
  const P2 = [`${P}/p2`, `${P}/p2/releases/r3`, `${P}/p2/snapshots/s2`];

  describe('from the Delete button', () => {
    it('deletes its releases, its snapshots and the project in one commit, and nothing of another project', async () => {
      await load();
      await service.deleteProject('p1');

      expect(s.commits).toHaveLength(1);
      expect(paths(s.commits[0]).sort()).toEqual(P1.map((p) => `delete ${p}`));
      expect(under('p1')).toEqual([]);
      expect(under('p2')).toEqual(P2);
    });

    it('deletes a release and a snapshot this app cannot read', async () => {
      seed('p1', ['r1'], ['s1']);
      s.docs.set(`${P}/p1/releases/odd`, { name: 7, startDate: 12 });
      s.docs.set(`${P}/p1/snapshots/odd`, { timestamp: null });
      await service.loadAppData();
      await service.deleteProject('p1');

      expect(under('p1')).toEqual([]);
    });

    it.each(['releases', 'snapshots'])('when its %s cannot be listed, rejects and changes nothing', async (name) => {
      await load();
      s.failRead = (path) => (path === `${P}/p1/${name}` ? coded('unavailable') : null);

      await expect(service.deleteProject('p1')).rejects.toMatchObject({ code: 'unavailable' });

      expect(s.commits).toEqual([]);
      expect(under('p1')).toEqual(P1);
    });

    it('offline, where a list is answered from the cache, rejects and changes nothing', async () => {
      await load();
      s.fromCache = true;

      await expect(service.deleteProject('p1')).rejects.toMatchObject({ code: 'unavailable' });

      expect(s.commits).toEqual([]);
      expect(under('p1')).toEqual(P1);
    });

    it('when the delete fails, rejects, keeps everything, and the next save still updates the project', async () => {
      const loaded = await load();
      s.failCommit = () => coded('invalid-argument');
      await expect(service.deleteProject('p1')).rejects.toMatchObject({ code: 'invalid-argument' });
      expect(under('p1')).toEqual(P1);

      s.failCommit = null;
      await service.saveAppData({ ...loaded, projects: loaded.projects.map((p) => (p.id === 'p1' ? { ...p, name: 'Renamed' } : p)) });
      await tick();

      const log = s.docs.get(`${P}/p1`)!._changeLog as { action: string }[];
      expect(s.docs.get(`${P}/p1`)!.name).toBe('Renamed');
      expect(log.map((e) => e.action)).toEqual(['update']);
      expect(under('p1')).toEqual(P1);
    });

    it('one already deleted on another device counts as deleted, and nothing is written', async () => {
      await load();
      under('p1').forEach((p) => s.docs.delete(p));

      await expect(service.deleteProject('p1')).resolves.toBeUndefined();
      expect(s.commits).toEqual([]);
    });

    it('one deleted on another device just after it was listed counts as deleted too', async () => {
      await load();
      s.failRead = (path) => {
        if (path === `${P}/p1`) under('p1').forEach((p) => s.docs.delete(p));
        return null;
      };

      await expect(service.deleteProject('p1')).resolves.toBeUndefined();
      expect(s.commits.flat()).toEqual([]);
    });

    it('a change to the project still on its way neither brings it back nor holds up the others', async () => {
      const loaded = await load();
      await service.deleteProject('p1');
      await service.saveAppData({ ...loaded, projects: loaded.projects.map((p) => ({ ...p, name: 'Renamed' })) });
      await tick();

      expect(under('p1')).toEqual([]);
      expect(s.docs.get(`${P}/p2`)!.name).toBe('Renamed');
      expect(onSaveResult).toHaveBeenLastCalledWith(null);
    });

    it('the save that follows, without the project, deletes nothing again', async () => {
      const loaded = await load();
      await service.deleteProject('p1');
      s.commits.length = 0;
      await service.saveAppData(without(loaded, 'p1'));
      await tick();

      expect(deletesOf('p1')).toEqual([]);
      expect(under('p2')).toEqual(P2);
    });

    it('holds other saves while it runs, and sends them after', async () => {
      const loaded = await load();
      let go: () => void = () => {};
      s.beforeCommit = (ops) => (ops.some((o) => o.op === 'delete') ? new Promise<void>((r) => { go = r; }) : undefined);
      const done = service.deleteProject('p1');
      await tick(0);
      await service.saveAppData({ ...loaded, projects: loaded.projects.map((p) => (p.id === 'p2' ? { ...p, name: 'Renamed' } : p)) });
      await tick(1000);
      expect(s.docs.get(`${P}/p2`)!.name).toBe('p2');

      go();
      await done;
      await tick();
      expect(s.docs.get(`${P}/p2`)!.name).toBe('Renamed');
      expect(under('p1')).toEqual([]);
    });

    it('waits for a save in flight before it reads what to delete', async () => {
      const loaded = await load();
      let go: () => void = () => {};
      s.beforeCommit = (ops) => (ops.some((o) => o.op === 'set' && o.path.endsWith('/r9')) ? new Promise<void>((r) => { go = r; }) : undefined);
      await service.saveAppData({ ...loaded, releases: [...loaded.releases, { ...loaded.releases[0], id: 'r9', name: 'Late' }] });
      await tick();
      const done = service.deleteProject('p1');
      await tick(0);
      go();
      await done;

      expect(deletesOf('p1').flat()).toContain(`delete ${P}/p1/releases/r9`);
      expect(under('p1')).toEqual([]);
      expect(onSaveResult).not.toHaveBeenCalledWith(expect.any(String));
    });

    it('is refused, before anything is read, until a load has succeeded', async () => {
      seed('p1', ['r1'], ['s1']);
      await expect(service.deleteProject('p1')).rejects.toMatchObject({ name: 'CloudDataNotLoadedError' });
      expect(s.commits).toEqual([]);
    });

    it('counts as unsent until it is answered', async () => {
      await load();
      let go: () => void = () => {};
      s.beforeCommit = () => new Promise<void>((r) => { go = r; });
      const done = service.deleteProject('p1');
      await tick(0);
      expect(service.unsentChanges().other).toBe(true);
      expect(service.isSettled()).toBe(false);
      go();
      await done;
      expect(service.isSettled()).toBe(true);
    });

    it("its listener's refusal, arriving first, takes nothing off the page: the page does that itself", async () => {
      await load();
      service.subscribeToProject('p1', vi.fn());
      let go: () => void = () => {};
      s.beforeCommit = () => new Promise<void>((r) => { go = r; });
      const done = service.deleteProject('p1');
      await tick(0);
      s.listeners.find((l) => l.path === `${P}/p1/releases`)!.error(fake.denied());
      go();
      await done;

      expect(revoked).toEqual([]);
      expect(onSaveResult).not.toHaveBeenCalledWith(expect.any(String));
    });
  });

  describe('with more under it than one commit takes', () => {
    const many = Array.from({ length: 460 }, (_, i) => `r${String(i).padStart(3, '0')}`);

    it('deletes it in several commits, the project in the last', async () => {
      seed('p1', many, ['s1']);
      await service.loadAppData();
      await service.deleteProject('p1');

      const holdProject = s.commits.map((c) => c.some((o) => o.path === `${P}/p1`));
      expect(holdProject).toEqual([false, true]);
      expect(Math.max(...s.commits.map((c) => c.length))).toBeLessThanOrEqual(500);
      expect(under('p1')).toEqual([]);
    });

    it('a failure part-way leaves the project, so it can be deleted again', async () => {
      seed('p1', many, ['s1']);
      await service.loadAppData();
      s.failCommit = (ops) => (ops.some((o) => o.path === `${P}/p1`) ? coded('invalid-argument') : null);
      await expect(service.deleteProject('p1')).rejects.toMatchObject({ code: 'invalid-argument' });
      expect(s.docs.has(`${P}/p1`)).toBe(true);

      s.failCommit = null;
      await service.deleteProject('p1');
      expect(under('p1')).toEqual([]);
    });

    it("deletes nothing at all of a project someone else owns", async () => {
      seed('p1', many, ['s1'], 'editor');
      await service.loadAppData();
      await expect(service.deleteProject('p1')).rejects.toMatchObject({ code: 'permission-denied' });
      expect(under('p1')).toHaveLength(462);
    });
  });

  describe('by a save whose data no longer holds it, as an import makes', () => {
    /** p1 replaced by a new project p9 with one release. */
    const replaced = (loaded: AppData): AppData => {
      const rest = without(loaded, 'p1');
      return {
        ...rest,
        projects: [...rest.projects, { id: 'p9', name: 'New', owner: 'u1' }],
        releases: [...rest.releases, { ...loaded.releases[0], id: 'r9', projectId: 'p9' }],
      };
    };

    it('deletes its releases, its snapshots and the project in one commit, after the new project is saved', async () => {
      const loaded = await load();
      await service.saveAppData(replaced(loaded));
      await tick();

      expect(deletesOf('p1').map((c) => c.sort())).toEqual([P1.map((p) => `delete ${p}`)]);
      expect(s.commits.at(-1)!.every((o) => o.path.startsWith(`${P}/p1`))).toBe(true);
      expect(under('p1')).toEqual([]);
      expect(under('p9')).toEqual([`${P}/p9`, `${P}/p9/releases/r9`]);
      expect(under('p2')).toEqual(P2);
      expect(onSaveResult).toHaveBeenLastCalledWith(null);
    });

    it('two projects go in a commit each', async () => {
      const loaded = await load();
      await service.saveAppData(without(without(loaded, 'p1'), 'p2'));
      await tick();

      expect(deletesOf('p1')).toHaveLength(1);
      expect(deletesOf('p2')).toHaveLength(1);
      expect(deletesOf('p1')[0].some((w) => w.includes('/p2'))).toBe(false);
      expect(Array.from(s.docs.keys()).filter((p) => p.startsWith(P))).toEqual([]);
    });

    it('when it cannot be deleted, all of it stays, the failure is reported, and a retry deletes it', async () => {
      const loaded = await load();
      s.failRead = (path) => (path.startsWith(`${P}/p1/`) ? coded('unavailable') : null);
      await service.saveAppData(replaced(loaded));
      await tick();

      expect(under('p1')).toEqual(P1);
      expect(under('p9')).toEqual([`${P}/p9`, `${P}/p9/releases/r9`]);
      expect(onSaveResult).toHaveBeenLastCalledWith('Service temporarily unavailable. Please try again later.');
      expect(service.unsentChanges().other).toBe(true);

      s.failRead = null;
      await tick(2000);
      expect(under('p1')).toEqual([]);
      expect(onSaveResult).toHaveBeenLastCalledWith(null);
    });

    it('the new project is followed for changes even so', async () => {
      const loaded = await load();
      s.failRead = (path) => (path.startsWith(`${P}/p1/`) ? coded('unavailable') : null);
      await service.saveAppData(replaced(loaded));
      service.subscribeToProject('p9', vi.fn());
      expect(s.listeners).toEqual([]);
      await tick();

      expect(under('p1')).toEqual(P1);
      expect(s.listeners.map((l) => l.path)).toEqual([`${P}/p9/releases`]);
    });

    it('that retry does not write again what the first try saved, so a change made meanwhile stays', async () => {
      const loaded = await load();
      s.failRead = (path) => (path.startsWith(`${P}/p1/`) ? coded('unavailable') : null);
      const next = without(loaded, 'p1');
      await service.saveAppData({ ...next, projects: next.projects.map((p) => ({ ...p, name: 'Mine' })) });
      await tick();
      expect(s.docs.get(`${P}/p2`)!.name).toBe('Mine');
      s.docs.set(`${P}/p2`, { ...s.docs.get(`${P}/p2`), name: "Another device's" });

      s.failRead = null;
      await tick(2000);
      expect(under('p1')).toEqual([]);
      expect(s.docs.get(`${P}/p2`)!.name).toBe("Another device's");
    });

    it('a load that arrives meanwhile stays what later saves are compared with', async () => {
      const loaded = await load();
      let go: () => void = () => {};
      s.failRead = (path) => (path.startsWith(`${P}/p1/`) ? coded('invalid-argument') : null);
      s.beforeCommit = () => new Promise<void>((resolve) => { go = resolve; });
      await service.saveAppData(without(loaded, 'p1'));
      await tick();
      s.failRead = null;
      seed('p3', ['r4'], []);
      const reloaded = (await service.loadAppData())!;
      s.failRead = (path) => (path.startsWith(`${P}/p1/`) ? coded('invalid-argument') : null);
      s.beforeCommit = null;
      go();
      await tick();
      await service.saveAppData({ ...reloaded, showTodayLine: true });
      await tick();

      expect(s.commits.flat().filter((o) => o.op === 'set' && o.path === `${P}/p3`)).toEqual([]);
    });

    it('one that cannot be deleted does not keep the next from being deleted', async () => {
      seed('p1', ['r1'], ['s1'], 'viewer');
      seed('p2', ['r3'], ['s2']);
      const loaded = (await service.loadAppData())!;
      await service.saveAppData(without(without(loaded, 'p1'), 'p2'));
      await tick();

      expect(under('p1')).toEqual([`${P}/p1`, `${P}/p1/releases/r1`, `${P}/p1/snapshots/s1`]);
      expect(under('p2')).toEqual([]);
      expect(onSaveResult).toHaveBeenLastCalledWith('Permission denied. Please check your account access.');
    });

    it('one already deleted on another device is passed over, and the save succeeds', async () => {
      const loaded = await load();
      under('p1').forEach((p) => s.docs.delete(p));
      await service.saveAppData(replaced(loaded));
      await tick();

      expect(deletesOf('p1')).toEqual([]);
      expect(onSaveResult).toHaveBeenLastCalledWith(null);
    });
  });

  it('replacing every snapshot leaves those of a project that is leaving to its delete', async () => {
    const loaded = await load();
    await service.saveAppData(without(loaded, 'p1'));
    // Before the save goes: until the project is deleted, all of it stays.
    await service.saveSnapshots([]);

    expect(under('p1')).toEqual(P1);
    expect(under('p2')).toEqual([`${P}/p2`, `${P}/p2/releases/r3`]);
    await tick();
    expect(under('p1')).toEqual([]);
  });
});
