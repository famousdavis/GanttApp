// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Deletes a cloud project with everything under it. Every project delete in the cloud runs here: the Delete button's
// (deleteProject in firestore-gantt-storage-service.ts) and a save's (firestore-save-executor.ts).
//
// Firestore does not delete a document's subcollections with it, so the releases and the snapshots are deleted in the
// same commit as the project: all of it goes, or none. The rules judge each of those deletes by the project as it was
// before the commit.

import { collection, doc, getDocs, type DocumentReference, type Firestore } from 'firebase/firestore';
import type { FirestoreProjectMeta } from '../types/firestore';
import { runCloudTransaction } from './cloud-transaction';
import { isPermissionDenied } from './cloud-not-saved';

const CONTENTS = ['releases', 'snapshots'];
// One commit takes 500 writes. An import can put more than that under one project.
const MAX_CONTENTS_PER_COMMIT = 450;

const coded = (code: string, message: string) => Object.assign(new Error(message), { code });

/** `read`'s answer, or null when the rules refuse it. They refuse every read of a project that is not there. */
async function unlessRefused<T>(read: Promise<T>): Promise<T | null> {
  try {
    return await read;
  } catch (error) {
    if (isPermissionDenied(error)) return null;
    throw error;
  }
}

/**
 * Where the project's releases and snapshots are. Their content is not looked at, so one this app cannot read is
 * deleted too. Offline, the SDK answers a list from its cache with no error; that list may lack some, so it counts as a
 * failure.
 */
async function contentsOf(db: Firestore, projectId: string): Promise<DocumentReference[]> {
  const lists = await Promise.all(CONTENTS.map(name => getDocs(collection(db, `ganttapp_projects/${projectId}/${name}`))));
  if (lists.some(list => list.metadata?.fromCache)) throw coded('unavailable', 'Answered from the cache.');
  return lists.flatMap(list => list.docs.map(d => d.ref));
}

/**
 * Delete the project, its releases and its snapshots, in one commit. With more than MAX_CONTENTS_PER_COMMIT under it,
 * in several, the project in the last: a failure on the way leaves the project, to be deleted again.
 *
 * Resolves when the account no longer holds the project, which includes one already deleted elsewhere, or one this
 * user was removed from: nothing is written for it. Rejects when it could not be deleted.
 */
export async function deleteCloudProject(db: Firestore, uid: string, projectId: string): Promise<void> {
  const contents = await unlessRefused(contentsOf(db, projectId));
  if (!contents) return;
  const project = doc(db, `ganttapp_projects/${projectId}`);
  for (let from = 0; ; from += MAX_CONTENTS_PER_COMMIT) {
    const group = contents.slice(from, from + MAX_CONTENTS_PER_COMMIT);
    const last = from + MAX_CONTENTS_PER_COMMIT >= contents.length;
    const held = await runCloudTransaction(db, async (tx) => {
      const snap = await unlessRefused(tx.get(project));
      if (!snap?.exists()) return false;
      // The rules let an editor delete what is under a project, but not the project. So that a delete they will refuse
      // at its last commit takes nothing in an earlier one, it is refused here at the first.
      if ((snap.data() as FirestoreProjectMeta).members?.[uid] !== 'owner') {
        throw coded('permission-denied', 'Only the owner may delete a project.');
      }
      group.forEach(ref => tx.delete(ref));
      if (last) tx.delete(project);
      return true;
    });
    if (last || !held) return;
  }
}
