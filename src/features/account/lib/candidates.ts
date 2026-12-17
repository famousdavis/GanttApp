// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Which of this browser's projects the person is offered (v0.40.0; ACCOUNT-CONTRACT §7.1). Nothing is removed on this
// judgement: a project wrongly left out is still in this browser, and one wrongly offered is moved only if ticked.

import type { AccountRows } from '../../../shared/storage/firestore-gantt-storage-service';
import { coreFingerprint, fingerprint, sameProject, type Item } from './content';
import { heldFor, type Held } from './holds';
import { readBrowserProjects } from './browserStore';
import { idsWithState, readDismissed, readRecord, readSent } from './records';

export interface Candidate {
  /** The browser project's id, or the hold's key. */
  id: string;
  kind: 'browser' | 'unsent';
  name: string;
  /** Unsent changes to a project someone else owns. */
  shared: boolean;
  /** The account may already have it: listed, never counted. */
  maybe: boolean;
  dismissed: boolean;
}

export const isCounted = (c: Candidate): boolean => !c.maybe && !c.dismissed;

type Verdict = 'offer' | 'maybe' | 'known';

function judge(item: Item, uid: string, rows: AccountRows): Verdict {
  const fp = fingerprint(item);
  const record = readRecord(uid, item.project.id);
  if (record?.state === 'kept' && record.fp === fp) return 'known';
  const account = new Map(rows.data.projects.map((p) => [p.id, p] as [string, typeof p]));
  // Sent by a finished move: an older tab's save put this copy back. Unless a read made since shows the account no
  // longer has the project; a list read before the move cannot say that.
  const core = coreFingerprint(item);
  if (readSent(uid).some((s) => s.core === core && (account.has(s.accountId) || rows.readAt <= s.at))) return 'known';
  const equal = rows.data.projects.filter((p) =>
    (p.id === item.project.id || p.owner === uid)
    && sameProject(item, { project: p, releases: rows.data.releases.filter((r) => r.projectId === p.id) }));
  if (equal.some((p) => !rows.unconfirmed.has(p.id))) return 'known';
  return equal.length > 0 || account.has(item.project.id) ? 'maybe' : 'offer';
}

/** A hold the account already has, as the server confirms: the save it was held from did land. */
export function holdLanded(held: Held, rows: AccountRows): boolean {
  const row = rows.data.projects.filter((p) => p.id === held.sourceId)[0];
  return !!row && !rows.unconfirmed.has(row.id)
    && sameProject(held, { project: row, releases: rows.data.releases.filter((r) => r.projectId === row.id) });
}

export function listCandidates(uid: string, rows: AccountRows): Candidate[] {
  const pending = idsWithState('pending'); // of any account
  const dismissed = readDismissed(uid);
  const candidates: Candidate[] = [];
  const add = (id: string, kind: Candidate['kind'], name: string, shared: boolean, maybe: boolean) =>
    candidates.push({ id, kind, name, shared, maybe, dismissed: dismissed.indexOf(id) >= 0 });
  readBrowserProjects().items.forEach((item) => {
    if (pending.has(item.project.id)) return;
    const verdict = judge(item, uid, rows);
    if (verdict !== 'known') add(item.project.id, 'browser', item.project.name, false, verdict === 'maybe');
  });
  heldFor(uid).forEach(({ key, held }) => {
    if (!pending.has(key) && !holdLanded(held, rows)) add(key, 'unsent', held.name, held.shared, false);
  });
  return candidates;
}
