// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// G1 (v0.36.1): a change made on the server between a save's read of a project
// document and its write survives the save. Before v0.36.1 the save read the
// document, then set() all of it back, members, owner, origin and change log
// included, outside a transaction. A member removed meanwhile (by the owner on
// another device, or by the admin tool deleting an account) came back; a
// member added meanwhile (an invitation) was dropped; an account id the admin
// tool had replaced in the history or origin was written back.
//
// The save executor runs for real against an in-memory Firestore that applies
// its writes and checks the project rules that matter here (an editor may not
// change owner or members). `landBeforeCommit` makes a write by someone else
// land after the save has read and before it commits. Each test passes only
// if that write is still there afterwards.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Firestore } from 'firebase/firestore';
import type { AppData } from '../../types/app';
import type { Project } from '../../types/models';

const fake = vi.hoisted(() => {
  type Data = Record<string, unknown>;
  type Op = { op: 'set' | 'delete'; path: string; data?: Data; update?: boolean; fields?: Data };
  const state = {
    docs: new Map<string, Data>(),
    ops: [] as Op[],
    // One-shot: runs at the next commit, before the writes are checked and applied.
    landBeforeCommit: null as null | (() => void),
    uid: '',
  };
  const isDeleteField = (v: unknown) => !!v && typeof v === 'object' && (v as Data).__deleteField === true;
  const denied = () => Object.assign(new Error('Missing or insufficient permissions.'), { code: 'permission-denied' });
  const land = () => {
    const hook = state.landBeforeCommit;
    state.landBeforeCommit = null;
    hook?.();
  };
  /** The project rules this test needs: members read and write; only an owner changes owner or members. */
  const allowed = (op: Op): boolean => {
    if (!/^ganttapp_projects\/[^/]+$/.test(op.path)) return true;
    const pre = state.docs.get(op.path);
    const role = (pre?.members as Data | undefined)?.[state.uid];
    if (!pre) return op.op === 'set' && op.data?.owner === state.uid;
    if (role === 'owner') return true;
    if (role !== 'editor' || op.op === 'delete') return false;
    return JSON.stringify(op.data?.owner) === JSON.stringify(pre.owner)
      && JSON.stringify(op.data?.members) === JSON.stringify(pre.members);
  };
  const apply = (ops: Op[]) => {
    if (!ops.every(allowed)) throw denied();
    ops.forEach((o) => {
      state.ops.push(o);
      if (o.op === 'set') state.docs.set(o.path, structuredClone(o.data!));
      else state.docs.delete(o.path);
    });
  };
  const read = async (path: string) => {
    const data = state.docs.get(path);
    if (/^ganttapp_projects\/[^/]+$/.test(path) && !(data?.members as Data | undefined)?.[state.uid]) throw denied();
    return data === undefined ? undefined : structuredClone(data);
  };
  return { state, isDeleteField, land, apply, read };
});

vi.mock('firebase/firestore', async () => {
  const { fakeRunTransaction } = await import('../../../test/fakeRunTransaction');
  return {
    doc: (_db: unknown, path: string) => ({ path }),
    getDoc: async (ref: { path: string }) => {
      const data = await fake.read(ref.path);
      return { exists: () => data !== undefined, data: () => data };
    },
    writeBatch: () => {
      const ops: { op: 'set' | 'delete'; path: string; data?: Record<string, unknown> }[] = [];
      return {
        set: (ref: { path: string }, data: Record<string, unknown>) => { ops.push({ op: 'set', path: ref.path, data: structuredClone(data) }); },
        delete: (ref: { path: string }) => { ops.push({ op: 'delete', path: ref.path }); },
        commit: async () => { fake.land(); fake.apply(ops); },
      };
    },
    deleteField: () => ({ __deleteField: true }),
    runTransaction: fakeRunTransaction({
      read: fake.read,
      current: (path) => fake.state.docs.get(path),
      commit: async (ops) => { fake.apply(ops); },
      isDeleteField: fake.isDeleteField,
      beforeCommit: () => fake.land(),
    }),
  };
});

import { executeFirestoreSave } from '../firestore-save-executor';

const OWNER = 'owner-uid';
const EDITOR = 'editor-uid';
const GONE = 'gone-uid';
const SENTINEL = '[deleted-user]';
const PATH = 'ganttapp_projects/p1';
const db = {} as Firestore;

type Entry = { timestamp: string; uid: string; action: string; target: string };
const stored = () => fake.state.docs.get(PATH) as Record<string, unknown> & { members: Record<string, string>; _changeLog: Entry[] };

/** A project the owner shares with the editor, which GONE once owned and left. */
function seed(extra: Record<string, unknown> = {}) {
  fake.state.docs.set(PATH, {
    name: 'Alpha', owner: OWNER,
    members: { [OWNER]: 'owner', [EDITOR]: 'editor', [GONE]: 'viewer' },
    schemaVersion: 1, createdAt: 'created', updatedAt: 'updated',
    _originRef: `uid:${GONE}`,
    _changeLog: [
      { timestamp: 't0', uid: GONE, action: 'create', target: 'project:p1' },
      { timestamp: 't1', uid: OWNER, action: 'delete', target: `member:${GONE}` },
    ],
    ...extra,
  });
}

/** What the admin tool's deletion of GONE does to the document (wave 1–3): its key removed, its id replaced. */
function scrubGone({ member }: { member: boolean }) {
  const doc = structuredClone(stored());
  if (member) delete doc.members[GONE];
  doc._originRef = `uid:${SENTINEL}`;
  doc._changeLog = doc._changeLog.map((e) => ({
    ...e,
    uid: e.uid === GONE ? SENTINEL : e.uid,
    target: e.target === `member:${GONE}` ? `member:${SENTINEL}` : e.target,
  }));
  fake.state.docs.set(PATH, doc);
}

const alpha = (owner: string): Project => ({ id: 'p1', name: 'Alpha', owner });
const state = (projects: Project[]): AppData => ({ projects, releases: [] });
const rename = (owner: string) =>
  [state([{ ...alpha(owner), name: 'Renamed' }]), state([alpha(owner)])] as const;

describe('G1 — a change made on the server between the save\'s read and its write survives the save', () => {
  beforeEach(() => {
    fake.state.docs.clear();
    fake.state.ops.length = 0;
    fake.state.landBeforeCommit = null;
  });

  it('an owner\'s rename does not bring back a member removed meanwhile, or the id scrubbed from history and origin', async () => {
    seed();
    fake.state.uid = OWNER;
    fake.state.landBeforeCommit = () => scrubGone({ member: true });
    const [next, prev] = rename(OWNER);
    await executeFirestoreSave(db, OWNER, next, prev);

    expect(stored().name).toBe('Renamed');
    expect(stored().members).toEqual({ [OWNER]: 'owner', [EDITOR]: 'editor' });
    expect(stored()._originRef).toBe(`uid:${SENTINEL}`);
    expect(JSON.stringify(stored())).not.toContain(GONE);
    expect(stored()._changeLog.at(-1)).toMatchObject({ uid: OWNER, action: 'update', target: 'project:p1' });
  });

  it('an editor\'s rename does not write back an id scrubbed from history and origin only', async () => {
    // GONE left the project long ago: it is in the history and origin only.
    seed({ members: { [OWNER]: 'owner', [EDITOR]: 'editor' } });
    fake.state.uid = EDITOR;
    fake.state.landBeforeCommit = () => scrubGone({ member: false });
    const [next, prev] = rename(OWNER);
    await executeFirestoreSave(db, EDITOR, next, prev);

    expect(stored().name).toBe('Renamed');
    expect(JSON.stringify(stored())).not.toContain(GONE);
    expect(stored()._changeLog.map((e) => e.uid)).toEqual([SENTINEL, OWNER, EDITOR]);
  });

  it('an owner\'s rename does not drop a member an invitation added meanwhile', async () => {
    seed();
    fake.state.uid = OWNER;
    fake.state.landBeforeCommit = () => {
      const doc = structuredClone(stored());
      doc.members['invitee-uid'] = 'editor';
      fake.state.docs.set(PATH, doc);
    };
    const [next, prev] = rename(OWNER);
    await executeFirestoreSave(db, OWNER, next, prev);

    expect(stored().name).toBe('Renamed');
    expect(stored().members['invitee-uid']).toBe('editor');
  });

  it('an editor\'s rename is saved, not refused, when the owner removed another member meanwhile', async () => {
    seed();
    fake.state.uid = EDITOR;
    fake.state.landBeforeCommit = () => scrubGone({ member: true });
    const [next, prev] = rename(OWNER);
    await executeFirestoreSave(db, EDITOR, next, prev);

    expect(stored().name).toBe('Renamed');
    expect(stored().members).toEqual({ [OWNER]: 'owner', [EDITOR]: 'editor' });
  });

  it('an update writes only the save\'s own fields: never owner, members, _originRef or createdAt', async () => {
    seed();
    fake.state.uid = OWNER;
    const [next, prev] = rename(OWNER);
    await executeFirestoreSave(db, OWNER, next, prev);

    const updates = fake.state.ops.filter((o) => o.path === PATH);
    expect(updates).toHaveLength(1);
    expect(updates[0].update).toBe(true);
    const keys = Object.keys(updates[0].fields ?? {});
    expect(keys.every((k) => ['name', 'finishDate', 'order', 'workDays', 'legendLabels', 'schemaVersion', 'updatedAt', '_changeLog'].includes(k))).toBe(true);
    ['owner', 'members', '_originRef', 'createdAt'].forEach((k) => expect(keys).not.toContain(k));
  });

  it('keeps the change log at 50 entries, the oldest dropped', async () => {
    const log = Array.from({ length: 50 }, (_, i) => ({ timestamp: `t${i}`, uid: OWNER, action: 'update', target: 'project:p1' }));
    seed({ _changeLog: log });
    fake.state.uid = OWNER;
    const [next, prev] = rename(OWNER);
    await executeFirestoreSave(db, OWNER, next, prev);

    expect(stored()._changeLog).toHaveLength(50);
    expect(stored()._changeLog[0].timestamp).toBe('t1');
    expect(stored()._changeLog.at(-1)).toMatchObject({ uid: OWNER, action: 'update' });
  });

  it('removes a cleared work week and cleared legend labels from the document', async () => {
    seed({ workDays: [1, 2, 3, 4, 5, 6], legendLabels: { solidBar: 'Build' } });
    fake.state.uid = OWNER;
    const before: Project = { ...alpha(OWNER), workDays: [1, 2, 3, 4, 5, 6], legendLabels: { solidBar: 'Build' } };
    await executeFirestoreSave(db, OWNER, state([alpha(OWNER)]), state([before]));

    expect(stored()).not.toHaveProperty('workDays');
    expect(stored()).not.toHaveProperty('legendLabels');
  });
});
