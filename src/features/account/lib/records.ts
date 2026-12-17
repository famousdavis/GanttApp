// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The records a move leaves in this browser (v0.40.0; ACCOUNT-CONTRACT §7.1): one per (account, project), written before
// anything is sent, so a retry never makes a second copy in the account, and a page that dies half way can finish.

import type { Project, ProjectPref, Release } from '../../../shared/types/models';
import {
  KEYS, dismissedKey, keysWithPrefix, parseUploadKey, readJson, removeKey, sentKey, uploadKey, uploadPrefix, writeKey,
} from './keys';

/** `bytes`: its size when it was chosen, so a retry makes the same batches. */
export interface SentSnapshot { id: string; fp: string; bytes: number }

export interface UploadRecord {
  /** The id the project has, or will have, in the account. Minted here, so only this account can hold it. */
  accountId: string;
  at: string;
  /** The content the move sent. */
  fp: string;
  /** The same without its snapshots, colour and archive (Sent). */
  core: string;
  /** `pending`: not all in the account. `moved`: all there, the copy here still to go. `kept`: a copy kept by choice. */
  state: 'pending' | 'moved' | 'kept';
  name: string;
  /** 0 nothing written · 1 the project, and `chunk` groups of what it holds · 2 all of that · 3 its colour and archive. */
  phase: 0 | 1 | 2 | 3;
  chunk: number;
  order: number;
  /** What is sent, so a retry completes the project as it was when the person chose it. Snapshots can be large: by id. */
  sent: { project: Project; releases: Release[]; snapshots: SentSnapshot[] };
  pref?: ProjectPref;
}

export const readRecord = (uid: string, id: string): UploadRecord | null => readJson<UploadRecord>(uploadKey(uid, id));
export const writeRecord = (uid: string, id: string, record: UploadRecord): boolean =>
  writeKey(uploadKey(uid, id), JSON.stringify(record));
export const removeRecord = (uid: string, id: string): void => removeKey(uploadKey(uid, id));

export function recordsFor(uid: string): { id: string; record: UploadRecord }[] {
  return keysWithPrefix(uploadPrefix(uid))
    .map((key) => ({ id: key.slice(uploadPrefix(uid).length), record: readJson<UploadRecord>(key) }))
    .filter((x): x is { id: string; record: UploadRecord } => x.record !== null);
}

/** The browser ids with a record in this state, for any account. */
export function idsWithState(state: UploadRecord['state']): Set<string> {
  const ids = new Set<string>();
  keysWithPrefix('ganttapp_acct:upload:').forEach((key) => {
    const parsed = parseUploadKey(key);
    if (parsed && readJson<UploadRecord>(key)?.state === state) ids.add(parsed[1]);
  });
  return ids;
}

/**
 * What finished moves sent: an older tab can bring a moved project back, and it must not be offered as new. Kept until
 * the server shows that the account no longer has the project.
 */
export interface Sent { core: string; accountId: string; at: number }
export const readSent = (uid: string): Sent[] => readJson<Sent[]>(sentKey(uid)) ?? [];
export function addSent(uid: string, sent: Sent): void {
  writeKey(sentKey(uid), JSON.stringify([...readSent(uid).filter((s) => s.accountId !== sent.accountId), sent]));
}

export function removeSent(uid: string, accountId: string): void {
  writeKey(sentKey(uid), JSON.stringify(readSent(uid).filter((s) => s.accountId !== accountId)));
}

export const readDismissed = (uid: string): string[] => readJson<string[]>(dismissedKey(uid)) ?? [];
export function dismiss(uid: string, ids: string[]): void {
  writeKey(dismissedKey(uid), JSON.stringify(Array.from(new Set([...readDismissed(uid), ...ids]))));
}

/** How many projects left this browser by a move since the last "Got it", and when the last one did. */
export interface MovedLine { n: number; at: string }
export const readMovedLine = (): MovedLine | null => readJson<MovedLine>(KEYS.movedLine);
export const clearMovedLine = (): void => removeKey(KEYS.movedLine);
export function countMoved(): void {
  writeKey(KEYS.movedLine, JSON.stringify({ n: (readMovedLine()?.n ?? 0) + 1, at: new Date().toISOString() }));
}
