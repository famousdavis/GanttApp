// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// One project into the account (v0.40.0; ACCOUNT-CONTRACT §7): always a new one, never over one already there. The
// project document first, because the rules of what it holds read it; then its releases and snapshots; then its colour
// and archive. The record says how far it got, so a later visit completes it and writes nothing twice: a release
// deleted from the new project in another tab is not brought back.

import {
  doc, getDocFromServer, setDoc, writeBatch, type DocumentReference, type WriteBatch,
} from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import type { Snapshot } from '../../../shared/types/snapshots';
import type { FirestoreUserSettings } from '../../../shared/types/firestore';
import {
  appendChangeLogEntry, projectToFirestoreMeta, releaseToFirestore, snapshotToFirestore,
} from '../../../shared/utils/firestore-converters';
import { MAX_PROJECT_PREFS } from '../../../shared/utils/projectPrefs';
import type { MovedProject } from '../../../shared/storage/firestore-gantt-storage-service';
import { coreFingerprint, fingerprint, snapshotFingerprint, type Item } from './content';
import { addSent, removeRecord, writeRecord, type SentSnapshot, type UploadRecord } from './records';

/** How long one step of a move may wait on the network. */
const STEP_BOUND_MS = 30_000;
/** A batch holds at most 500 writes and 10 MiB. A release is under 1 KB; one snapshot can be as large as 1 MiB. */
const RELEASES_PER_BATCH = 450;
const SNAPSHOTS_PER_BATCH = 20;
const SNAPSHOT_BYTES_PER_BATCH = 4 * 1024 * 1024;

const UNREACHABLE = new Set(['unavailable', 'deadline-exceeded', 'cancelled', 'aborted', 'failed-precondition']);

export const codeOf = (e: unknown): string => {
  const code = (e as { code?: unknown } | null)?.code;
  return typeof code === 'string' ? code : 'unknown';
};
/** The account answered, and said no. Only then is it certain that nothing was written. */
const isRefusal = (e: unknown): boolean => codeOf(e) === 'permission-denied' || codeOf(e) === 'invalid-argument';
export const isUnreachable = (e: unknown): boolean => UNREACHABLE.has(codeOf(e));

/** `work`, or an `unavailable` error once the session has ended or the step has taken too long. */
export async function bounded<T>(work: Promise<T>, ended: Promise<void>, boundMs = STEP_BOUND_MS): Promise<T> {
  work.catch(() => {});
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = new Promise<never>((_resolve, reject) => {
    const fail = () => reject(Object.assign(new Error('The account did not answer.'), { code: 'unavailable' }));
    timer = setTimeout(fail, boundMs);
    void ended.then(fail);
  });
  try {
    return await Promise.race([work, stop]);
  } finally {
    clearTimeout(timer);
  }
}

const projectRef = (id: string): DocumentReference => doc(db!, `ganttapp_projects/${id}`);

/** Whether the account holds it now. A refused read of an id this account minted means it is not there. */
export async function accountHas(accountId: string, ended: Promise<void>, boundMs?: number): Promise<boolean> {
  try {
    return (await bounded(getDocFromServer(projectRef(accountId)), ended, boundMs)).exists();
  } catch (e) {
    if (codeOf(e) === 'permission-denied') return false;
    throw e;
  }
}

export async function readAccountSettings(uid: string, ended: Promise<void>): Promise<FirestoreUserSettings | null> {
  const snap = await bounded(getDocFromServer(doc(db!, `ganttapp_settings/${uid}`)), ended);
  return snap.exists() ? (snap.data() as FirestoreUserSettings) : null;
}

const sizeOf = (s: Snapshot): number => new TextEncoder().encode(JSON.stringify(snapshotToFirestore(s))).length;

/** `workDays`: this browser's work week, when the project has none of its own and the account's is different. */
export function newRecord(item: Item, order: number, workDays: number[] | undefined): UploadRecord {
  const project = { ...item.project, ...(workDays && { workDays }) };
  delete project.owner;
  return {
    accountId: crypto.randomUUID(), at: new Date().toISOString(), fp: fingerprint(item), core: coreFingerprint(item),
    state: 'pending', name: item.project.name, phase: 0, chunk: 0, order,
    sent: {
      project, releases: item.releases, snapshots: item.snapshots.map((s) => ({ id: s.id, fp: snapshotFingerprint(s), bytes: sizeOf(s) })),
    },
    ...(item.pref && { pref: item.pref }),
  };
}

function groups<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/** Snapshots in order, at most SNAPSHOTS_PER_BATCH and SNAPSHOT_BYTES_PER_BATCH together; one over the size goes alone. */
export function snapshotGroups(snapshots: SentSnapshot[]): SentSnapshot[][] {
  const out: SentSnapshot[][] = [];
  let bytes = 0;
  snapshots.forEach((s) => {
    const last = out[out.length - 1];
    if (last && last.length < SNAPSHOTS_PER_BATCH && bytes + s.bytes <= SNAPSHOT_BYTES_PER_BATCH) {
      last.push(s);
      bytes += s.bytes;
    } else {
      out.push([s]);
      bytes = s.bytes;
    }
  });
  return out;
}

/**
 * The batches of what the project holds, the same for a record every time: `chunk` counts them. A snapshot goes only as
 * it was sent: one edited, deleted or unreadable here since is left out, the console names it, and this browser's copy
 * of the project stays.
 */
function contentBatches(record: UploadRecord, snapshots: Snapshot[]): ((batch: WriteBatch) => void)[] {
  const base = `ganttapp_projects/${record.accountId}`;
  const asSent = new Map(snapshots.map((s) => [`${s.id} ${snapshotFingerprint(s)}`, s] as [string, Snapshot]));
  const missing = record.sent.snapshots.filter((s) => !asSent.has(`${s.id} ${s.fp}`)).map((s) => s.id);
  if (missing.length > 0) console.error('[account] these snapshots could not be read as they were sent, and were not moved:', missing.join(', '));
  const releases = record.sent.releases.map((r, order) => ({ r, order }));
  return [
    ...groups(releases, RELEASES_PER_BATCH).map((group) => (batch: WriteBatch) => {
      group.forEach(({ r, order }) => batch.set(doc(db!, `${base}/releases/${r.id}`), releaseToFirestore(r, order)));
    }),
    ...snapshotGroups(record.sent.snapshots).map((group) => (batch: WriteBatch) => {
      group.forEach(({ id, fp }) => {
        const s = asSent.get(`${id} ${fp}`);
        if (s) batch.set(doc(db!, `${base}/snapshots/${id}`), snapshotToFirestore(s));
      });
    }),
  ];
}

async function writeProject(uid: string, record: UploadRecord, ended: Promise<void>): Promise<void> {
  const meta = projectToFirestoreMeta(record.sent.project, uid, undefined, record.order);
  meta._changeLog = appendChangeLogEntry([], {
    timestamp: new Date().toISOString(), uid, action: 'create', target: `project:${record.accountId}`,
  });
  const batch = writeBatch(db!);
  batch.set(projectRef(record.accountId), meta);
  await bounded(batch.commit(), ended);
}

/** One entry, merged in: no other setting of the account is written. False: the account's limit is reached. */
async function writePref(uid: string, record: UploadRecord, ended: Promise<void>): Promise<boolean> {
  if (!record.pref) return true;
  const settings = await readAccountSettings(uid, ended);
  if (Object.keys(settings?.projectPrefs ?? {}).length >= MAX_PROJECT_PREFS) return false;
  await bounded(setDoc(
    doc(db!, `ganttapp_settings/${uid}`),
    { projectPrefs: { [record.accountId]: record.pref }, schemaVersion: 1 },
    { mergeFields: [`projectPrefs.${record.accountId}`, 'schemaVersion'] },
  ), ended);
  return true;
}

/** The project itself is in the account when this returns. True: the record had not said so. */
async function ensureProject(uid: string, id: string, record: UploadRecord, ended: Promise<void>, create: boolean): Promise<boolean> {
  const there = await accountHas(record.accountId, ended);
  if (!there && (record.phase > 0 || !create)) {
    removeRecord(uid, id);
    throw Object.assign(new Error('The project is not in the account.'), { code: 'not-found' });
  }
  try {
    if (!there) await writeProject(uid, record, ended);
  } catch (e) {
    if (isRefusal(e)) removeRecord(uid, id);
    throw e;
  }
  return record.phase === 0;
}

/**
 * Writes what is left of the record's project. Throws on a failure, with the record saying how far it got.
 *
 * The account is asked first, every time: an earlier write may have landed without the record saying so, and a project
 * that is there is never written again. One that was there and is not was deleted since: its record goes, and this
 * browser's project can be chosen again. `create`: whether one that is not there may be made.
 */
export async function completeMove(
  uid: string, id: string, start: UploadRecord, snapshots: Snapshot[], ended: Promise<void>, create: boolean,
): Promise<{ moved: MovedProject; prefLeft: boolean }> {
  let record = start;
  const advance = (patch: Partial<UploadRecord>) => {
    record = { ...record, ...patch };
    writeRecord(uid, id, record);
  };
  if (await ensureProject(uid, id, record, ended, create)) advance({ phase: 1, chunk: 0 });
  if (record.phase === 1) {
    const batches = contentBatches(record, snapshots);
    while (record.chunk < batches.length) {
      const batch = writeBatch(db!);
      batches[record.chunk](batch);
      await bounded(batch.commit(), ended);
      advance({ chunk: record.chunk + 1 });
    }
    advance({ phase: 2 });
  }
  let prefLeft = false;
  if (record.phase === 2) {
    prefLeft = !(await writePref(uid, record, ended));
    // Not written, so no save of the page may write it either.
    advance(prefLeft ? { phase: 3, pref: undefined } : { phase: 3 });
  }
  addSent(uid, { core: record.core, accountId: record.accountId, at: Date.now() });
  return {
    moved: {
      project: { ...record.sent.project, id: record.accountId, owner: uid },
      releases: record.sent.releases.map((r) => ({ ...r, projectId: record.accountId })),
      ...(record.pref && { pref: record.pref }),
    },
    prefLeft,
  };
}
