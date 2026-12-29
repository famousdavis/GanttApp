// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// An in-memory firebase/firestore and firebase/auth for the account tests (v0.40.0). Each behaviour below is one the SDK
// or the deployed rules have, and is graded in the PR's FAKES.md:
//   - a get, a list or a listen of a project the person is not a member of is refused, and so is a get of one that does
//     not exist; what a project holds is refused with it;
//   - an offline read answers from the cache, with no error; a server read (getDocFromServer) is refused `unavailable`;
//     an offline write never settles;
//   - a terminated instance refuses every call, its writes never settle, and a read in flight on it rejects `aborted`;
//   - a commit sent with no answer (`holdCommits`, a stalled line) keeps the instance's `terminate()` from settling;
//   - an answer to a transaction's commit that comes after the instance was terminated is still delivered
//     (`beforeTransactionAnswer`; measured, v0.40.6: a success and a refusal, in Chrome with the SDK and the emulator);
//   - signOut reports `null` to the listeners BEFORE it resolves, once;
//   - authStateReady() resolves only once auth has answered: after its first report to the listeners, as the SDK's does;
//   - onSnapshot takes the optional options argument. A listener is NOT cut off when the document its rules read
//     changes (the emulator does not either, production does): `refuseListeners` does it.

import { fakeRunTransaction, applyMergeFields, type FakeTransactionOp } from '../fakeRunTransaction';

type Data = Record<string, unknown>;
interface Ref { path: string; id: string; instance: Instance }
interface Instance { ended: boolean; unanswered: boolean }
interface Listener { path: string; next: (snap: unknown) => void; error?: (e: unknown) => void; instance: Instance; doc: boolean }
export interface FakeUser { uid: string; email: string; displayName: string; photoURL: null; providerData: { providerId: string }[] }

const DELETE = { deleteField: true };
const isDelete = (v: unknown) => !!v && typeof v === 'object' && (v as { deleteField?: unknown }).deleteField === true;
const coded = (code: string) => Object.assign(new Error(code), { code });
const never = new Promise<never>(() => {});

export function createFakeCloud() {
  const docs = new Map<string, Data>();
  const cache = new Map<string, Data>();
  const listeners = new Set<Listener>();
  const writes: { path: string; op: 'set' | 'delete' }[] = [];
  const reads: string[] = [];
  const ctl = {
    online: true,
    /** Every commit fails with this code. */
    failCommits: null as string | null,
    /** Runs before a read answers. */
    beforeRead: null as ((path: string) => Promise<void> | void) | null,
    /** Runs when a transaction has read and is about to commit, before the check that nothing it read has changed. */
    beforeTransactionCommit: null as (() => Promise<void> | void) | null,
    /** Runs when the server has made or refused a transaction's commit, before the answer is given: a slow line. */
    beforeTransactionAnswer: null as (() => Promise<void> | void) | null,
    /** Runs before a batch, a set or a delete is applied (not a transaction). */
    beforeWrite: null as ((paths: string[]) => Promise<void> | void) | null,
    /** Every commit is sent and gets no answer: it never settles, and nor does the end of its instance. */
    holdCommits: false,
    /**
     * The sign-in token has run out and asking for a new one fails with this code (`auth/network-request-failed` offline).
     * Only a transaction meets it as an error: it asks for a token of its own at each run.
     */
    tokenFails: null as string | null,
  };
  let instance: Instance = { ended: false, unanswered: false };
  let answered: () => void = () => {};
  let ready = new Promise<void>((r) => { answered = r; });
  const auth = { currentUser: null as FakeUser | null, authStateReady: () => ready };
  const authListeners = new Set<(u: FakeUser | null) => void>();
  let nextUser: FakeUser | null = null;
  let popupFails: string | null = null;
  const providers: { params: Data }[] = [];

  const uid = () => auth.currentUser?.uid ?? '';
  const projectOf = (path: string) => /^ganttapp_projects\/([^/]+)/.exec(path)?.[1];
  const role = (id: string) => (docs.get(`ganttapp_projects/${id}`)?.members as Data | undefined)?.[uid()];
  const mayRead = (path: string) => {
    const id = projectOf(path);
    if (id) return !!role(id);
    return !/^(users|ganttapp_settings|ganttapp_profiles|spertsuite_profiles)\//.test(path) || path.endsWith(`/${uid()}`);
  };
  const mayWrite = (path: string, op: FakeTransactionOp) => {
    const id = projectOf(path);
    if (!id) return mayRead(path);
    if (path.split('/').length > 2) return role(id) === 'owner' || role(id) === 'editor';
    if (!docs.has(path)) return op.op === 'set' && op.data?.owner === uid();
    return op.op === 'delete' ? role(id) === 'owner' : role(id) === 'owner' || role(id) === 'editor';
  };
  const check = (i: Instance) => { if (i.ended) throw coded('failed-precondition'); };
  const answer = async <T>(i: Instance, path: string, get: () => T): Promise<T> => {
    check(i);
    reads.push(path);
    await ctl.beforeRead?.(path);
    await Promise.resolve();
    if (i.ended) throw coded('aborted');
    return get();
  };
  const docSnap = (path: string, from: Map<string, Data>, fromCache: boolean) => {
    const data = from.get(path);
    return {
      id: path.split('/').pop()!, ref: { path }, exists: () => data !== undefined,
      data: () => (data === undefined ? undefined : structuredClone(data)), metadata: { fromCache, hasPendingWrites: false },
    };
  };
  const children = (path: string, from: Map<string, Data>) =>
    Array.from(from.keys()).filter((k) => k.startsWith(`${path}/`) && k.split('/').length === path.split('/').length + 1);
  const listSnap = (path: string, from: Map<string, Data>, fromCache: boolean) => ({
    docs: children(path, from).filter((k) => path !== 'ganttapp_projects' || (from.get(k)!.members as Data)?.[uid()])
      .map((k) => docSnap(k, from, fromCache)),
    metadata: { fromCache, hasPendingWrites: false },
  });
  const remember = (snap: { docs: { ref: { path: string }; data: () => Data | undefined }[] }) =>
    snap.docs.forEach((d) => cache.set(d.ref.path, d.data()!));

  const deliver = (paths: string[]) => listeners.forEach((l) => {
    if (l.instance.ended || !ctl.online) return;
    if (paths.some((p) => p === l.path || p.startsWith(`${l.path}/`)) && mayRead(l.path)) {
      l.next(l.doc ? docSnap(l.path, docs, false) : listSnap(l.path, docs, false));
    }
  });
  const write = async (i: Instance, ops: FakeTransactionOp[]) => {
    check(i);
    await ctl.beforeWrite?.(ops.map((o) => o.path));
    return commit(i, ops);
  };
  const commit = async (i: Instance, ops: FakeTransactionOp[]) => {
    check(i);
    await Promise.resolve();
    if (!ctl.online || i.ended) return never;
    if (ctl.holdCommits) { i.unanswered = true; return never; }
    if (ctl.failCommits) throw coded(ctl.failCommits);
    if (!ops.every((o) => mayWrite(o.path, o))) throw coded('permission-denied');
    ops.forEach((o) => {
      writes.push({ path: o.path, op: o.op });
      if (o.op === 'delete') docs.delete(o.path);
      else docs.set(o.path, structuredClone(o.data!));
    });
    deliver(ops.map((o) => o.path));
  };
  const setOp = (path: string, data: Data, options?: { merge?: boolean; mergeFields?: string[] }): FakeTransactionOp => {
    const fields = options?.mergeFields ?? (options?.merge ? Object.keys(data) : null);
    return { op: 'set', path, data: fields ? applyMergeFields(docs.get(path), data, fields, isDelete) : data };
  };
  const ref = (i: Instance, path: string): Ref => ({ path, id: path.split('/').pop()!, instance: i });

  const getOne = (r: Ref) => answer(r.instance, r.path, () => {
    if (!ctl.online) return docSnap(r.path, cache, true);
    if (!mayRead(r.path)) throw coded('permission-denied');
    return docSnap(r.path, docs, false);
  });

  const transact = (i: Instance) => fakeRunTransaction({
    read: async (path) => {
      if (ctl.tokenFails) throw coded(ctl.tokenFails);
      if (!ctl.online) throw coded('unavailable');
      const snap = await getOne(ref(i, path));
      return snap.data();
    },
    current: (path) => docs.get(path),
    commit: async (ops) => {
      if (ctl.tokenFails) throw coded(ctl.tokenFails);
      try {
        return await commit(i, ops);
      } finally {
        await ctl.beforeTransactionAnswer?.();
      }
    },
    beforeCommit: () => ctl.beforeTransactionCommit?.(),
    isDeleteField: isDelete,
  });

  const firestore = {
    collection: (i: Instance, path: string) => ref(i, path),
    doc: (i: Instance, path: string) => ref(i, path),
    query: (r: Ref) => r,
    where: () => ({}),
    deleteField: () => DELETE,
    serverTimestamp: () => 'now',
    getDoc: getOne,
    getDocFromServer: (r: Ref) => (ctl.online ? getOne(r) : Promise.reject(coded('unavailable'))),
    getDocs: (r: Ref) => answer(r.instance, r.path, () => {
      if (!ctl.online) return listSnap(r.path, cache, true);
      if (!mayRead(r.path)) throw coded('permission-denied');
      const snap = listSnap(r.path, docs, false);
      remember(snap);
      return snap;
    }),
    setDoc: (r: Ref, data: Data, options?: { merge?: boolean; mergeFields?: string[] }) =>
      write(r.instance, [setOp(r.path, data, options)]),
    deleteDoc: (r: Ref) => write(r.instance, [{ op: 'delete', path: r.path }]),
    writeBatch: (i: Instance) => {
      const ops: FakeTransactionOp[] = [];
      return {
        set: (r: Ref, data: Data) => { ops.push(setOp(r.path, data)); },
        delete: (r: Ref) => { ops.push({ op: 'delete', path: r.path }); },
        commit: () => write(i, ops),
      };
    },
    runTransaction: async <T>(i: Instance, run: (tx: unknown) => Promise<T>, options?: { maxAttempts?: number }) => {
      check(i);
      return transact(i)(i, run, options);
    },
    onSnapshot: (r: Ref, a: unknown, b?: unknown, c?: unknown) => {
      const [next, error] = (typeof a === 'function' ? [a, b] : [b, c]) as [Listener['next'], Listener['error']];
      const listener: Listener = { path: r.path, next, error, instance: r.instance, doc: r.path.split('/').length % 2 === 0 };
      listeners.add(listener);
      void Promise.resolve().then(() => {
        if (!listeners.has(listener) || r.instance.ended) return;
        if (ctl.online && !mayRead(r.path)) {
          listeners.delete(listener);
          error?.(coded('permission-denied'));
        } else deliver([]);
        if (listeners.has(listener)) {
          const from = ctl.online ? docs : cache;
          next(listener.doc ? docSnap(r.path, from, !ctl.online) : listSnap(r.path, from, !ctl.online));
        }
      });
      return () => { listeners.delete(listener); };
    },
  };

  class Provider {
    params: Data = {};
    constructor() { providers.push(this); }
    addScope() { return this; }
    setCustomParameters(p: Data) { this.params = p; return this; }
  }
  const report = (u: FakeUser | null) => {
    auth.currentUser = u;
    authListeners.forEach((l) => l(u));
    answered();
  };
  const firebaseAuth = {
    GoogleAuthProvider: Provider,
    OAuthProvider: Provider,
    onAuthStateChanged: (_a: unknown, l: (u: FakeUser | null) => void) => {
      authListeners.add(l);
      return () => { authListeners.delete(l); };
    },
    signInWithPopup: async () => {
      await Promise.resolve();
      if (popupFails || !nextUser) throw coded(popupFails ?? 'auth/popup-closed-by-user');
      report(nextUser);
      return { user: nextUser };
    },
    signOut: async () => {
      await Promise.resolve();
      if (auth.currentUser) report(null);
      await new Promise((r) => { setTimeout(r, 0); });
    },
  };

  return {
    docs, writes, reads, ctl, auth, providers, firestore, firebaseAuth,
    get db() { return instance; },
    /** src/lib/firebase's replaceFirestore. */
    replace: async () => {
      const old = instance;
      old.ended = true;
      instance = { ended: false, unanswered: false };
      if (old.unanswered) await never;
    },
    /** Every test starts here: online, nothing failing, nobody signed in, nothing stored. */
    reset: () => {
      docs.clear();
      cache.clear();
      listeners.clear();
      writes.length = 0;
      reads.length = 0;
      auth.currentUser = null;
      ready = new Promise<void>((r) => { answered = r; });
      auth.authStateReady = () => ready;
      instance.unanswered = false;
      authListeners.clear();
      providers.length = 0;
      nextUser = null;
      popupFails = null;
      Object.assign(ctl, { online: true, failCommits: null, beforeRead: null, beforeTransactionCommit: null, beforeTransactionAnswer: null, beforeWrite: null, holdCommits: false, tokenFails: null });
    },
    nextUser: (u: FakeUser | null) => { nextUser = u; popupFails = null; },
    failPopup: (code: string) => { popupFails = code; },
    report,
    /** A write made elsewhere, already in `docs`, reaches this page's listeners from the server, as the SDK delivers it. */
    deliverFromServer: (paths: string[]) => deliver(paths),
    /** What production does when a project is deleted or the person removed: its listener is refused. */
    refuseListeners: (projectId: string) => {
      Array.from(listeners).filter((l) => projectOf(l.path) === projectId).forEach((l) => {
        listeners.delete(l);
        l.error?.(coded('permission-denied'));
      });
    },
    data: (path: string) => docs.get(path),
    /** The account's projects of this person, by name. */
    names: (u: string) => Array.from(docs.entries())
      .filter(([k, v]) => k.split('/').length === 2 && k.startsWith('ganttapp_projects/') && (v.members as Data)?.[u])
      .map(([, v]) => v.name as string).sort(),
    seedProject: (id: string, name: string, owner: string, order: number, releases: { id: string; name: string }[] = [], members: Data = {}) => {
      docs.set(`ganttapp_projects/${id}`, { name, owner, members: { [owner]: 'owner', ...members }, finishDate: null, order, schemaVersion: 1, _changeLog: [] });
      releases.forEach((r, i) => docs.set(`ganttapp_projects/${id}/releases/${r.id}`, {
        name: r.name, startDate: '2026-01-01', earlyFinishDate: '2026-02-01', lateFinishDate: '2026-03-01', order: i,
      }));
    },
  };
}

export const fakeUser = (uid: string): FakeUser => ({
  uid, email: `${uid}@example.test`, displayName: `${uid} Person`, photoURL: null, providerData: [{ providerId: 'google.com' }],
});

/** One per test file: every mocked module of the file shares it. */
export const cloud = createFakeCloud();
