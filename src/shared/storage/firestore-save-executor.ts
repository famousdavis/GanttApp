// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Firestore save executor — extracted from FirestoreGanttStorageServiceImpl.
// Handles the phases of a save (a batch, a transaction, then the project deletes) and diff-based saves.

import type { AppData } from '../types/app';
import type { Project, Release } from '../types/models';
import type { ChangeLogEntry, FirestoreProjectMeta } from '../types/firestore';
import type { Firestore, Transaction } from 'firebase/firestore';
import { deleteField, doc, writeBatch } from 'firebase/firestore';
import { runCloudTransaction } from './cloud-transaction';
import { deleteCloudProject } from './delete-project';
import {
  projectToFirestoreMeta,
  releaseToFirestore,
  appendChangeLogEntry,
} from '../utils/firestore-converters';
import { shownUserSettings } from '../utils/page-settings';
import { sameValue } from '../utils/canonical';

/** Compare two releases to detect structural changes. */
export function releaseChanged(prev: Release | undefined, curr: Release): boolean {
  if (!prev) return true;
  return (
    prev.name !== curr.name ||
    prev.startDate !== curr.startDate ||
    prev.earlyFinishDate !== curr.earlyFinishDate ||
    prev.lateFinishDate !== curr.lateFinishDate ||
    prev.hidden !== curr.hidden ||
    prev.status !== curr.status ||
    prev.mostLikelyFinishDate !== curr.mostLikelyFinishDate
  );
}

/** One write to the settings document: exactly the fields named in `fields`, each replaced whole. */
export interface SettingsWrite {
  data: Record<string, unknown>;
  fields: string[];
}

/**
 * The settings write a save makes, or null when nothing changed (v0.40.0; until then every save with any change
 * replaced the whole document). Each changed field is written at its own path, so its stored value is replaced, a
 * cleared one is deleted, and one this page did not change is left as another tab may have stored it: compared with
 * its keys sorted, because the page rebuilds a map in an order of its own. `projectPrefs`
 * is written per project: a move in any tab adds entries to it, and writing or deleting the map would remove them.
 *
 * `prev` is compared as the page shows it (shownUserSettings): where the account holds no value, with the page's
 * initial one. So a page's defaults are never written over another tab's values.
 */
export function settingsWrite(prev: AppData, curr: AppData): SettingsWrite | null {
  const before = shownUserSettings(prev) as unknown as Record<string, unknown>;
  const after = shownUserSettings(curr) as unknown as Record<string, unknown>;
  const data: Record<string, unknown> = {};
  const fields: string[] = [];

  Object.keys({ ...before, ...after }).forEach((key) => {
    if (key === 'projectPrefs' || sameValue(before[key], after[key])) return;
    data[key] = after[key] === undefined ? deleteField() : after[key];
    fields.push(key);
  });

  const prefsBefore = prev.projectPrefs ?? {};
  const prefsAfter = curr.projectPrefs ?? {};
  const entries: Record<string, unknown> = {};
  Object.keys({ ...prefsBefore, ...prefsAfter }).forEach((id) => {
    if (sameValue(prefsBefore[id], prefsAfter[id])) return;
    entries[id] = prefsAfter[id] === undefined ? deleteField() : prefsAfter[id];
    fields.push(`projectPrefs.${id}`); // an id has no dot (sanitizeId)
  });
  if (Object.keys(entries).length > 0) data.projectPrefs = entries;

  if (fields.length === 0) return null;
  return { data: { ...data, schemaVersion: 1 }, fields: [...fields, 'schemaVersion'] };
}

/**
 * A project a save skipped because this user may only view it (R45, R48),
 * reported so the cloud service can tell the user when the change was theirs
 * (R53).
 */
export interface ViewerSkip {
  projectId: string;
  /** Its name, finish date, work week or legend labels changed. An order shift alone is not a content change. */
  contentChanged: boolean;
  /** The releases the save would have set or deleted under it. */
  releaseIds: string[];
}

/** What phase 2 writes into, and what it compares with. */
interface Phase2 {
  db: Firestore;
  uid: string;
  prev: AppData;
  data: AppData;
  tx: Transaction;
  skipped: ViewerSkip[];
}

/** Whether a project's own content differs: its name, finish date, work week or legend labels. */
export function projectContentChanged(prev: Project, curr: Project): boolean {
  return (
    prev.name !== curr.name ||
    prev.finishDate !== curr.finishDate ||
    !sameValue(prev.workDays, curr.workDays) ||
    !sameValue(prev.legendLabels, curr.legendLabels)
  );
}

/**
 * The release writes a save makes under one project: each release that is
 * new, changed or moved within the project is set (its position is its
 * order), and each removed one deleted.
 */
function releaseWrites(prev: AppData, data: AppData, projectId: string) {
  const prevReleases = prev.releases.filter(r => r.projectId === projectId);
  const currReleases = data.releases.filter(r => r.projectId === projectId);
  const currIds = new Set(currReleases.map(r => r.id));
  const sets = currReleases
    .map((release, index) => ({ release, index, prevIndex: prevReleases.findIndex(r => r.id === release.id) }))
    .filter(({ release, index, prevIndex }) =>
      prevIndex < 0 || prevIndex !== index || releaseChanged(prevReleases[prevIndex], release))
    .map(({ release, index }) => ({ release, index }));
  const deletes = prevReleases.filter(r => !currIds.has(r.id)).map(r => r.id);
  return { sets, deletes };
}

function writeReleases(ctx: Phase2, projectId: string, writes: ReturnType<typeof releaseWrites>): void {
  writes.sets.forEach(({ release, index }) => {
    ctx.tx.set(doc(ctx.db, `ganttapp_projects/${projectId}/releases/${release.id}`), releaseToFirestore(release, index));
  });
  writes.deletes.forEach(id => {
    ctx.tx.delete(doc(ctx.db, `ganttapp_projects/${projectId}/releases/${id}`));
  });
}

/**
 * The fields of a project document a save writes when it updates one: the
 * content this user edits, its order, and the change log. Never `owner`,
 * `members`, `_originRef` or `createdAt`: those are written once, at create,
 * and after that only by sharing and by the admin tool. An update that wrote
 * them from its own read could put back a member removed, or an account's id
 * scrubbed, between that read and the write, or drop a member added meanwhile.
 * A cleared work week or set of labels is deleted from the document, as the
 * full set() this replaces did by leaving it out.
 */
export function projectUpdateFields(
  project: Project,
  order: number,
  changeLog: ChangeLogEntry[]
): Record<string, unknown> {
  const hasWorkDays = !!project.workDays && project.workDays.length > 0;
  const hasLabels = !!project.legendLabels && Object.keys(project.legendLabels).length > 0;
  return {
    name: project.name,
    finishDate: project.finishDate ? project.finishDate : null,
    order,
    workDays: hasWorkDays ? project.workDays : deleteField(),
    legendLabels: hasLabels ? project.legendLabels : deleteField(),
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
    _changeLog: changeLog,
  };
}

/** What phase 2 does for one project that existed before this save. */
interface ExistingPlan {
  project: Project;
  index: number;
  changed: boolean;
  metaChanged: boolean;
  releases: ReturnType<typeof releaseWrites>;
  /** The document is read: for an update, or for the role in a project this user does not own. */
  read: boolean;
}

/** Null when nothing about the project changed. */
function planExisting(ctx: Phase2, project: Project, index: number): ExistingPlan | null {
  const prevIndex = ctx.prev.projects.findIndex(p => p.id === project.id);
  const changed = projectContentChanged(ctx.prev.projects[prevIndex], project);
  const metaChanged = changed || prevIndex !== index;
  const releases = releaseWrites(ctx.prev, ctx.data, project.id);
  if (!metaChanged && releases.sets.length === 0 && releases.deletes.length === 0) return null;
  // An owner may write anything, so a project this user owns is read only
  // for an update.
  const read = metaChanged || project.owner !== ctx.uid;
  return { project, index, changed, metaChanged, releases, read };
}

/**
 * Phase 2's writes for a project that existed before this save, from the
 * document as this transaction read it: an update when its content or order
 * changed, then its releases. Under a project this user may only view, none
 * (R45, R48): the rules refuse a viewer's write, and a refused write fails
 * the whole save and, queued again, every later one. Instead the project is
 * reported as skipped.
 */
function writeExistingProject(ctx: Phase2, plan: ExistingPlan, existingMeta: FirestoreProjectMeta | null): void {
  const { project } = plan;
  if (project.owner !== ctx.uid && existingMeta?.members?.[ctx.uid] === 'viewer') {
    ctx.skipped.push({
      projectId: project.id,
      contentChanged: plan.changed,
      releaseIds: [...plan.releases.sets.map(s => s.release.id), ...plan.releases.deletes],
    });
    return;
  }
  if (plan.metaChanged && existingMeta) {
    const changeLog = appendChangeLogEntry(existingMeta._changeLog ?? [], {
      timestamp: new Date().toISOString(),
      uid: ctx.uid,
      action: 'update',
      target: `project:${project.id}`,
    });
    ctx.tx.update(doc(ctx.db, `ganttapp_projects/${project.id}`), projectUpdateFields(project, plan.index, changeLog));
  }
  writeReleases(ctx, project.id, plan.releases);
}

/**
 * Phase 2, run as one transaction, so each project document it updates is
 * the one the server holds when the write lands: a change made meanwhile by
 * anyone (another device, the project's owner, the admin tool) makes
 * Firestore run it again on a fresh read rather than write over that change.
 * Every read comes first, as a transaction requires. A read the rules refuse
 * (the project deleted, or this user removed) fails the save, as the refused
 * write would. Returns the projects it skipped.
 */
async function runPhase2(
  db: Firestore,
  uid: string,
  data: AppData,
  prev: AppData,
  newProjectIds: Set<string>,
  tx: Transaction
): Promise<ViewerSkip[]> {
  const ctx: Phase2 = { db, uid, prev, data, tx, skipped: [] };
  const plans = data.projects.map((project, index) =>
    newProjectIds.has(project.id) ? null : planExisting(ctx, project, index));
  const metas = await Promise.all(plans.map(async (plan) => {
    if (!plan?.read) return null;
    const snap = await tx.get(doc(db, `ganttapp_projects/${plan.project.id}`));
    return snap.exists() ? (snap.data() as FirestoreProjectMeta) : null;
  }));

  data.projects.forEach((project, index) => {
    const plan = plans[index];
    // Created in phase 1 by this user, its owner: only its releases are left.
    if (newProjectIds.has(project.id)) writeReleases(ctx, project.id, releaseWrites(prev, data, project.id));
    else if (plan) writeExistingProject(ctx, plan, metas[index]);
  });

  const settings = settingsWrite(prev, data);
  if (settings) tx.set(doc(db, `ganttapp_settings/${uid}`), settings.data, { mergeFields: settings.fields });
  return ctx.skipped;
}

/**
 * Phase 3: delete each project this save's data no longer holds, with its releases and snapshots, each on its own. One
 * that cannot be deleted does not keep the next from being deleted; the first failure is then the save's.
 */
async function deleteLeaving(db: Firestore, uid: string, leaving: Project[]): Promise<void> {
  const failures: unknown[] = [];
  for (const { id } of leaving) {
    await deleteCloudProject(db, uid, id).catch((error) => { failures.push(error); });
  }
  if (failures.length > 0) throw failures[0];
}

/**
 * Execute a diff-based save to Firestore in three phases.
 *
 * Phase 1: Create new project documents, in a batch committed first: the
 *          rules of a project's releases read the project document as it
 *          was before the write that adds them, so it must already exist.
 * Phase 2: Updates, releases and settings, in one transaction (see runPhase2).
 * Phase 3: Project deletes (see deleteLeaving). Last, so that a project an
 *          import replaces goes only once its replacement is saved.
 *
 * `lastSavedState` is what the cloud held at the last load or save. It is
 * required: against nothing, every project would be written as new (a full
 * set() with only this user as a member) and every setting overwritten.
 *
 * `onNewProjectsCommitted` is told which projects phase 1 created once its
 * commit succeeds, so that a caller whose phase 2 then fails can count them
 * as held by the cloud. Otherwise the next save, compared with a baseline
 * that lacks them, would create them again: a full set() that drops every
 * member added since and resets the change log (G1b).
 *
 * `onContentSaved` is told, when phase 3 has something to delete, what the
 * cloud holds before it: `data`, and the projects still to be deleted. A caller
 * whose phase 3 then fails compares the next save with that, so it deletes them
 * and does not write the rest again over whatever has changed since.
 *
 * Nothing is written under a project this user may only view; each such
 * project with a change is pushed onto `skipped`, when given. A project
 * delete is never skipped.
 *
 * Returns a deep clone of `data` suitable for caching as lastSavedState: the
 * skipped values are recorded as saved, so no later save retries them.
 */
export async function executeFirestoreSave(
  db: Firestore,
  uid: string,
  data: AppData,
  lastSavedState: AppData,
  skipped?: ViewerSkip[],
  onNewProjectsCommitted?: (projects: Project[]) => void,
  onContentSaved?: (held: AppData) => void
): Promise<AppData> {
  const prev = lastSavedState;
  const prevProjectIdList = prev.projects.map(p => p.id);
  const newProjectIds = new Set<string>();

  // Phase 1: Commit new project documents so they exist for subcollection rules.
  const newProjectBatch = writeBatch(db);
  data.projects.forEach((project, projectIndex) => {
    if (prevProjectIdList.includes(project.id)) return;
    newProjectIds.add(project.id);
    const meta = projectToFirestoreMeta(project, uid, undefined, projectIndex);
    meta._changeLog = appendChangeLogEntry([], {
      timestamp: new Date().toISOString(),
      uid,
      action: 'create',
      target: `project:${project.id}`,
    });
    newProjectBatch.set(doc(db, `ganttapp_projects/${project.id}`), meta);
  });

  if (newProjectIds.size > 0) {
    await newProjectBatch.commit();
    onNewProjectsCommitted?.(data.projects.filter(p => newProjectIds.has(p.id)));
  }

  // Phase 2. The function may run more than once; only the last run's skips
  // are the save's.
  const phase2Skipped = await runCloudTransaction(db, (tx) => runPhase2(db, uid, data, prev, newProjectIds, tx));
  skipped?.push(...phase2Skipped);
  const saved = structuredClone(data);

  const staying = new Set(data.projects.map(p => p.id));
  const leaving = prev.projects.filter(p => !staying.has(p.id));
  if (leaving.length > 0) {
    onContentSaved?.({
      ...saved,
      projects: [...saved.projects, ...leaving],
      releases: [...saved.releases, ...prev.releases.filter(r => leaving.some(p => p.id === r.projectId))],
    });
    await deleteLeaving(db, uid, leaving);
  }
  return saved;
}
