// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// A runTransaction for the tests' in-memory Firestore fakes. Until v0.36.1
// every fake stubbed it as `async () => {}`, which writes nothing: a save that
// ran in a transaction would have vanished there, and any test that did not
// read the documents back would have passed.
//
// It follows the SDK (@firebase/firestore, TransactionRunner, read at
// firebase 12.19.0):
//   - every read comes before the first write, or the transaction throws;
//   - the writes are applied together, through the host's own commit (so the
//     host's rules, failures, delays and logs apply to them as to a batch);
//   - a document read that has changed by the time of the commit fails it with
//     `aborted`, as Firestore's optimistic concurrency does, and the function
//     is run again on fresh reads;
//   - a failure is retried, up to `maxAttempts` runs in all (the SDK's default
//     is 5), when its code is aborted, failed-precondition, already-exists or a
//     transient one; any other code (permission-denied, not-found…) rejects at
//     once.
// What it cannot show is that Firestore itself aborts on a write made between
// the read and the commit. That is the SDK's documented contract; the release
// report has an emulator run of it.

type Data = Record<string, unknown>;

export interface FakeTransactionOp {
  op: 'set' | 'delete';
  path: string;
  /** For a set: the whole document after the write. An update is passed as the set it amounts to. */
  data?: Data;
  /** An update, passed as the whole document it produces. */
  update?: boolean;
  /** For an update: the fields as the code passed them, before they were applied. */
  fields?: Data;
}

export interface FakeTransactionHost {
  /** A read through the transaction: the fake's rules and hooks apply. Undefined when absent. */
  read: (path: string) => Promise<Data | undefined>;
  /** The server's copy now, with no rules or hooks: for the conflict check. */
  current: (path: string) => Data | undefined;
  /** Applies the writes all or nothing, as the fake's batch commit does. May reject. */
  commit: (ops: FakeTransactionOp[]) => Promise<void>;
  /** The fake's deleteField() sentinel. */
  isDeleteField: (value: unknown) => boolean;
  /** Runs at the start of each commit attempt, before the conflict check: where a test lands a write by someone else. */
  beforeCommit?: () => Promise<void> | void;
  maxAttempts?: number;
}

const RETRIED = new Set([
  'aborted', 'failed-precondition', 'already-exists',
  'unavailable', 'deadline-exceeded', 'resource-exhausted', 'internal', 'unknown', 'cancelled',
]);

const coded = (code: string, message: string) => Object.assign(new Error(message), { code });

function setPath(target: Data, path: string, value: unknown, isDeleteField: (v: unknown) => boolean): void {
  const keys = path.split('.');
  let node = target;
  for (const key of keys.slice(0, -1)) {
    if (typeof node[key] !== 'object' || node[key] === null) node[key] = {};
    node = node[key] as Data;
  }
  const last = keys[keys.length - 1];
  if (isDeleteField(value)) delete node[last];
  else node[last] = structuredClone(value);
}

/** The document an update() of `fields` makes of `base`: dotted keys reach into maps, deleteField() removes. */
export function applyUpdate(base: Data, fields: Data, isDeleteField: (v: unknown) => boolean): Data {
  const next = structuredClone(base);
  Object.keys(fields).forEach((key) => setPath(next, key, fields[key], isDeleteField));
  return next;
}

/** A set() with { merge: true }: top-level keys replaced, deleteField() removes. */
function applyMerge(base: Data | undefined, fields: Data, isDeleteField: (v: unknown) => boolean): Data {
  const next = structuredClone(base ?? {});
  Object.keys(fields).forEach((key) => {
    if (isDeleteField(fields[key])) delete next[key];
    else next[key] = structuredClone(fields[key]);
  });
  return next;
}

/** A set() with { mergeFields }: each named path alone is replaced by the data's value there, or deleted. */
export function applyMergeFields(
  base: Data | undefined, data: Data, fields: string[], isDeleteField: (v: unknown) => boolean,
): Data {
  const next = structuredClone(base ?? {});
  fields.forEach((path) => {
    const value = path.split('.').reduce<unknown>((node, key) => (node as Data | undefined)?.[key], data);
    if (value === undefined) throw new Error(`Field '${path}' is specified in your field mask but missing from your input data.`);
    setPath(next, path, value, isDeleteField);
  });
  return next;
}

type Pending =
  | { kind: 'set'; path: string; data: Data; merge: boolean; mergeFields?: string[] }
  | { kind: 'update'; path: string; data: Data }
  | { kind: 'delete'; path: string };

export function fakeRunTransaction(host: FakeTransactionHost) {
  const maxAttempts = host.maxAttempts ?? 5;
  return async <T>(_db: unknown, updateFunction: (tx: unknown) => Promise<T>): Promise<T> => {
    let lastError: unknown;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const reads = new Map<string, string>();
      const writes: Pending[] = [];
      const tx = {
        get: async (ref: { path: string }) => {
          if (writes.length > 0) throw new Error('Firestore transactions require all reads to be executed before all writes.');
          const data = await host.read(ref.path);
          reads.set(ref.path, JSON.stringify(data ?? null));
          return { exists: () => data !== undefined, data: () => (data === undefined ? undefined : structuredClone(data)), id: ref.path.split('/').pop() };
        },
        set: (ref: { path: string }, data: Data, options?: { merge?: boolean; mergeFields?: string[] }) => {
          writes.push({ kind: 'set', path: ref.path, data: structuredClone(data), merge: !!options?.merge, mergeFields: options?.mergeFields });
          return tx;
        },
        update: (ref: { path: string }, data: Data) => {
          writes.push({ kind: 'update', path: ref.path, data: structuredClone(data) });
          return tx;
        },
        delete: (ref: { path: string }) => {
          writes.push({ kind: 'delete', path: ref.path });
          return tx;
        },
      };
      try {
        const result = await updateFunction(tx);
        await host.beforeCommit?.();
        reads.forEach((seen, path) => {
          if (JSON.stringify(host.current(path) ?? null) !== seen) {
            throw coded('aborted', `Transaction aborted: ${path} changed after it was read.`);
          }
        });
        const ops: FakeTransactionOp[] = writes.map((w) => {
          if (w.kind === 'delete') return { op: 'delete', path: w.path };
          if (w.kind === 'update') {
            const base = host.current(w.path);
            if (!base) throw coded('not-found', `No document to update: ${w.path}`);
            return { op: 'set', path: w.path, data: applyUpdate(base, w.data, host.isDeleteField), update: true, fields: w.data };
          }
          if (w.mergeFields) {
            return { op: 'set', path: w.path, data: applyMergeFields(host.current(w.path), w.data, w.mergeFields, host.isDeleteField) };
          }
          const data = w.merge ? applyMerge(host.current(w.path), w.data, host.isDeleteField) : w.data;
          return { op: 'set', path: w.path, data };
        });
        await host.commit(ops);
        return result;
      } catch (error) {
        lastError = error;
        const code = (error as { code?: unknown } | null)?.code;
        if (typeof code !== 'string' || !RETRIED.has(code)) throw error;
      }
    }
    throw lastError;
  };
}

interface FakeApi {
  getDoc: (ref: { path: string }) => Promise<{ exists: () => boolean; data: () => Data | undefined }>;
  writeBatch: () => {
    set: (ref: { path: string }, data: Data) => unknown;
    delete: (ref: { path: string }) => unknown;
    commit: () => Promise<unknown>;
  };
}

/**
 * A runTransaction over a fake that already has getDoc and writeBatch: reads
 * go through its getDoc and the writes through one of its batches, so its
 * rules, failures, delays and logs apply to a transaction as to a batch. An
 * update reaches the batch as the set of the whole document it makes.
 */
export function transactionOverFake(api: FakeApi, docs: Map<string, Data>) {
  return fakeRunTransaction({
    read: async (path) => {
      const snap = await api.getDoc({ path });
      return snap.exists() ? snap.data() : undefined;
    },
    current: (path) => docs.get(path),
    commit: async (ops) => {
      const batch = api.writeBatch();
      ops.forEach((o) => {
        if (o.op === 'set') batch.set({ path: o.path }, o.data!);
        else batch.delete({ path: o.path });
      });
      await batch.commit();
    },
    isDeleteField: (v) => !!v && typeof v === 'object' && (v as { deleteField?: unknown }).deleteField === true,
  });
}
