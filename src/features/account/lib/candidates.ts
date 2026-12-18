// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Which of this browser's projects the person is offered (v0.40.0; ACCOUNT-CONTRACT §7.1). Nothing is removed on this
// judgement: a project wrongly left out is still in this browser, and one wrongly offered is moved only if ticked.

import type { Project } from '../../../shared/types/models';
import type { AccountRows } from '../../../shared/storage/firestore-gantt-storage-service';
import { coreFingerprint, fingerprint, sameProject, sameReleaseOrder, type Item } from './content';
import { heldFor, itemOf, type Held } from './holds';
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

const rowOf = (rows: AccountRows, project: Project): Pick<Item, 'project' | 'releases'> =>
  ({ project, releases: rows.data.releases.filter((r) => r.projectId === project.id) });

/**
 * A finished move sent exactly this, so it is not offered or moved again: an older tab's save can put a moved copy
 * back, and another tab can have moved it since this one listed it. Unless a list read since the move shows that the
 * account no longer has the project; one read before it cannot say that. `heldAt`: when unsent changes were held, for
 * the same words typed again after the move.
 */
export function movedBefore(uid: string, item: Item, rows: AccountRows, heldAt = 0): boolean {
  const core = coreFingerprint(item);
  return readSent(uid).some((s) => s.core === core && heldAt <= s.at
    && (rows.data.projects.some((p) => p.id === s.accountId) || rows.readAt <= s.at));
}

function judge(item: Item, uid: string, rows: AccountRows): Verdict {
  const record = readRecord(uid, item.project.id);
  // A copy kept by choice, edited since, is new work, whatever else it equals.
  if (record?.state === 'kept') return record.fp === fingerprint(item) ? 'known' : 'offer';
  if (movedBefore(uid, item, rows)) return 'known';
  const equal = rows.data.projects.filter((p) =>
    (p.id === item.project.id || p.owner === uid) && sameProject(item, rowOf(rows, p)));
  // The same to the order of its releases. With snapshots here, only the account could say whether it has them too.
  if (item.snapshots.length === 0
    && equal.some((p) => !rows.unconfirmed.has(p.id) && sameReleaseOrder(item, rowOf(rows, p)))) return 'known';
  return equal.length > 0 || rows.data.projects.some((p) => p.id === item.project.id) ? 'maybe' : 'offer';
}

/**
 * A hold the account already has, as the server confirms: the save it was held from did land. A change of the order of
 * its releases alone is a change.
 */
export function holdLanded(held: Held, rows: AccountRows): boolean {
  const row = rows.data.projects.filter((p) => p.id === held.sourceId)[0];
  return !!row && !rows.unconfirmed.has(row.id)
    && sameProject(held, rowOf(rows, row)) && sameReleaseOrder(held, rowOf(rows, row));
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
    if (pending.has(key) || holdLanded(held, rows)) return;
    if (!movedBefore(uid, itemOf(held), rows, Date.parse(held.at))) add(key, 'unsent', held.name, held.shared, false);
  });
  return candidates;
}
