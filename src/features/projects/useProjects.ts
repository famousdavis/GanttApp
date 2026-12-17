// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Projects CRUD operations hook

import { useState } from 'react';
import { Project, ProjectColor } from '../../shared/types';
import type { Snapshot } from '../../shared/types/snapshots';
import { useAppData } from '../../context/AppDataContext';
import { useStorage } from '../../context/StorageContext';
import { useAuth } from '../../context/AuthContext';
import { generateId, projectPrefOf, withProjectPref, withoutProjectPrefs } from '../../shared/utils';
import { sanitizeString, sanitizeFirebaseError, MAX_NAME_LENGTH } from '../../shared/utils/validation';
import { MAX_SNAPSHOTS_TOTAL } from '../../shared/storage/snapshot-limits';
import { cloudRefusal, isCloudDataNotLoadedError } from '../../shared/storage/cloud-data-not-loaded';
import { isPermissionDenied, isProjectNotSavedError } from '../../shared/storage/cloud-not-saved';
import { isSnapshotsNotLoadedError } from '../../shared/storage/snapshots-not-loaded';
import { buildSampleProject } from './sampleProject';

const NOT_DELETED = 'This project was not deleted.';
const NOT_COPIED = 'This project was not copied.';
const NOT_COLORED = "This project's tile color was not changed.";
const NOT_ARCHIVED = 'This project was not archived.';
const NOT_UNARCHIVED = 'This project was not unarchived.';
const SNAPSHOTS_NOT_COPIED = 'Project cloned, but its snapshots could not be copied.';

/** The alert when a copy's snapshot step fails, in words that are true for each cause. */
function snapshotsNotCopiedText(error: unknown): string {
  // The load before the copy could not read every snapshot from the server.
  if (isSnapshotsNotLoadedError(error)) {
    return 'Project cloned, but its snapshots were not copied, because your saved snapshots could not be loaded from the cloud.';
  }
  if (isCloudDataNotLoadedError(error)) return cloudRefusal(NOT_COPIED);
  // The copy's own first save failed, so its snapshots were never sent.
  if (isProjectNotSavedError(error)) {
    return 'Project cloned, but its snapshots were not copied, because the copy was not saved to the cloud.';
  }
  // The rules refused the batch: it rewrites the snapshots of every project
  // the user is a member of, including one they may only view. The user's
  // access is fine, so the permission message would mislead.
  if (isPermissionDenied(error)) return SNAPSHOTS_NOT_COPIED;
  return `${SNAPSHOTS_NOT_COPIED} ${sanitizeFirebaseError(error)}`;
}

/**
 * Build a clone candidate name, truncating the source ONLY when the chosen
 * suffix would push the result past MAX_NAME_LENGTH.
 *
 * ⚠️ TWO THINGS HERE ARE LOAD-BEARING AND NEITHER IS OBVIOUS.
 *
 * 1. TRUNCATION MUST HAPPEN BEFORE THE COLLISION CHECK, not after it.
 *    `cloneProject` compares each candidate against `existingNames`, which
 *    holds names already truncated to MAX_NAME_LENGTH by `validateLoadedData`
 *    on every load. Truncating the winning candidate *after* the loop would
 *    compare a 111-character candidate against 100-character stored names: the
 *    guard could never fire, and every clone of a long name would collapse to
 *    the same stored value. Measured before the fix: cloning a 100-character
 *    name twice, with a reload between, produced 3 projects and 1 distinct name.
 *
 * 2. THE RESERVE IS THE CHOSEN SUFFIX'S LENGTH, NOT A CONSTANT.
 *    `" - Copy (1)"` is 11 characters and `" - Copy (99)"` is 12. A constant 11
 *    overflows by exactly one from `(10)` upward; a constant 12 is safe but
 *    chops a character off every long clone, including the overwhelmingly
 *    common `(1)` case.
 *
 * ⚠️ This DIVERGES from `applyImportDecisions` in `export.ts`, which reserves a
 * constant `MAX_SUFFIX_LEN = 5` for its own `" (99)"` format. The divergence is
 * deliberate: the two paths share the truncate-before-the-loop *behaviour* and
 * deliberately do not share the suffix *format*. See SD-6 in
 * `docs/SPEC_DEVIATIONS.md` — mirror behaviour, never format.
 *
 * `.trimEnd()` after the slice matches `export.ts`, and earns its place
 * independently: slicing at the reserve boundary can land on a space, which
 * would otherwise produce a double space before the suffix. `sanitizeString`
 * cannot clean it, because it trims BEFORE it slices.
 */
export function buildCloneCandidateName(sourceName: string, suffix: number): string {
  const suffixText = ` - Copy (${suffix})`;
  const base = sourceName.length + suffixText.length > MAX_NAME_LENGTH
    ? sourceName.slice(0, MAX_NAME_LENGTH - suffixText.length).trimEnd()
    : sourceName;
  return base + suffixText;
}

export function useProjects() {
  const { data, updateData, globalWorkDays } = useAppData();
  const { storage } = useStorage();
  const { user } = useAuth();
  const [projectName, setProjectName] = useState('');
  const [projectFinishDate, setProjectFinishDate] = useState('');
  const [projectWorkDays, setProjectWorkDays] = useState<number[] | undefined>(undefined);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  // The project as the edit form opened with it. A reload no longer closes the
  // form (v0.40.0), so what it shows can be older than the project.
  const [openedWith, setOpenedWith] = useState<Project | null>(null);

  const addProject = (selectedProjectId: string, setSelectedProjectId: (id: string) => void) => {
    if (!projectName.trim()) return;
    const newProject: Project = {
      id: generateId(),
      name: sanitizeString(projectName),
      ...(projectFinishDate && { finishDate: projectFinishDate }),
      ...(projectWorkDays && projectWorkDays.length > 0 && { workDays: projectWorkDays }),
      ...(storage.mode === 'cloud' && user && { owner: user.uid }),
    };
    const newData = { ...data, projects: [...data.projects, newProject] };
    updateData(newData);
    setProjectName('');
    setProjectFinishDate('');
    setProjectWorkDays(undefined);
    if (!selectedProjectId) {
      setSelectedProjectId(newProject.id);
    }
  };

  const updateProject = () => {
    if (!projectName.trim() || !editingProjectId) return;
    // Only what was changed in the form: writing the rest as the form opened
    // with it would undo a newer value that arrived meanwhile.
    const changes: Partial<Project> = {
      ...(projectName !== openedWith?.name && { name: sanitizeString(projectName) }),
      ...(projectFinishDate !== (openedWith?.finishDate ?? '') && { finishDate: projectFinishDate || undefined }),
      ...(projectWorkDays !== openedWith?.workDays && {
        workDays: projectWorkDays && projectWorkDays.length > 0 ? projectWorkDays : undefined,
      }),
    };
    if (Object.keys(changes).length > 0) {
      updateData({ ...data, projects: data.projects.map(p => (p.id === editingProjectId ? { ...p, ...changes } : p)) });
    }
    setProjectName('');
    setProjectFinishDate('');
    setProjectWorkDays(undefined);
    setEditingProjectId(null);
  };

  /**
   * Load Sample: add the sample project and its releases at the end of the
   * list, by the same path as a new project (in cloud mode the user owns it).
   * Returns the new project, for the caller to select and show.
   */
  const addSampleProject = (today: Date = new Date()): Project => {
    const sample = buildSampleProject(today, globalWorkDays, data.projects.map(p => p.name));
    const project: Project = {
      id: generateId(),
      name: sanitizeString(sample.name),
      finishDate: sample.finishDate,
      ...(storage.mode === 'cloud' && user && { owner: user.uid }),
    };
    const releases = sample.releases.map(r => ({
      ...r,
      id: generateId(),
      projectId: project.id,
      name: sanitizeString(r.name),
    }));
    updateData({
      ...data,
      projects: [...data.projects, project],
      releases: [...data.releases, ...releases],
    });
    return project;
  };

  /**
   * Its snapshots are removed first, then the project. Resolves true once the
   * project is gone, false when it was kept; `onRemoved` runs just before the
   * project leaves the data, in the same tick.
   *
   * v0.39.1: the order was the other way round. In the cloud, the save that
   * deletes the project's document (200 ms after the change) could land before
   * the snapshot deletes, which first read every member project's snapshots;
   * the rules check a snapshot delete by reading that document, so they
   * refused it ("Project deleted, but its saved snapshots could not be
   * removed. Permission denied."), and when the save landed even earlier the
   * snapshots were left behind with no message. Now a failed snapshot delete
   * leaves the project as it was, and the alert says so.
   */
  const deleteProject = async (
    id: string,
    selectedProjectId: string,
    setSelectedProjectId: (id: string) => void,
    onRemoved?: () => void,
  ): Promise<boolean> => {
    // Refused before anything changes when nothing can be saved (a cloud
    // session whose data never loaded): otherwise the project would vanish
    // here and come back on reload.
    if (!storage.canWrite()) {
      alert(cloudRefusal(NOT_DELETED));
      return false;
    }
    try {
      await storage.deleteSnapshotsForProject(id);
    } catch (error) {
      console.error('Failed to delete project snapshots:', error);
      alert(isCloudDataNotLoadedError(error)
        ? cloudRefusal(NOT_DELETED)
        : `This project was not deleted, because its saved snapshots could not be removed. ${sanitizeFirebaseError(error)}`);
      return false;
    }
    onRemoved?.();
    // The latest data, not this render's: other changes can arrive during the
    // await (an edit, or a collaborator's change through the live listener).
    updateData(latest => withoutProjectPrefs({
      ...latest,
      projects: latest.projects.filter(p => p.id !== id),
      releases: latest.releases.filter(r => r.projectId !== id),
    }, [id]));
    if (selectedProjectId === id) {
      const remaining = data.projects.filter(p => p.id !== id);
      setSelectedProjectId(remaining.length > 0 ? remaining[0].id : '');
    }
    return true;
  };

  const startEditProject = (project: Project) => {
    setProjectName(project.name);
    setProjectFinishDate(project.finishDate || '');
    setProjectWorkDays(project.workDays);
    setOpenedWith(project);
    setEditingProjectId(project.id);
  };

  const cancelEditProject = () => {
    setProjectName('');
    setProjectFinishDate('');
    setProjectWorkDays(undefined);
    setEditingProjectId(null);
  };

  /**
   * Clone a project — duplicate the project record, all releases, and all snapshots
   * with new IDs. The cloned project is inserted immediately after the source in
   * the project list with the suffix " - Copy (N)" (collision-checked).
   *
   * Selection stays on the original project (no setSelectedProjectId parameter).
   * The user does not lose their place — the clone simply appears below.
   *
   * Snapshot block uses storage.changeSnapshots(cloned) — a single batched write
   * that adds the copies and touches no other snapshot. Avoids the Promise.all race that calling addSnapshot in a loop
   * would cause on the cloud implementation. If cloning would exceed the
   * MAX_SNAPSHOTS_TOTAL workspace cap, the project + releases still clone but
   * snapshots are skipped with a user-facing alert.
   */
  const cloneProject = async (projectId: string) => {
    const source = data.projects.find(p => p.id === projectId);
    if (!source) return;
    // Refused before the clone appears, as deleteProject is.
    if (!storage.canWrite()) {
      alert(cloudRefusal(NOT_COPIED));
      return;
    }

    // Build cloned name with " - Copy (N)" suffix. Truncation happens inside
    // buildCloneCandidateName, i.e. BEFORE each collision check — see its
    // doc comment for why the order and the variable reserve are load-bearing.
    const existingNames = new Set(data.projects.map(p => p.name));
    let suffix = 1;
    let candidateName = buildCloneCandidateName(source.name, suffix);
    while (existingNames.has(candidateName) && suffix < 99) {
      suffix += 1;
      candidateName = buildCloneCandidateName(source.name, suffix);
    }

    // Clone the project record. Explicit field copy (not bare ...source spread)
    // so the clone's `owner` is rebound to the current user in cloud mode rather
    // than inheriting the source's owner uid (which may belong to a different
    // user when cloning a project that was shared to you).
    const clonedProject: Project = {
      id: generateId(),
      name: candidateName,
      ...(source.finishDate && { finishDate: source.finishDate }),
      ...(source.workDays && { workDays: source.workDays }),
      ...(source.legendLabels && { legendLabels: source.legendLabels }),
      ...(storage.mode === 'cloud' && user && { owner: user.uid }),
    };

    // Clone releases with new IDs and the cloned project's ID as projectId.
    const sourceReleases = data.releases.filter(r => r.projectId === projectId);
    const clonedReleases = sourceReleases.map(r => ({
      ...r,
      id: generateId(),
      projectId: clonedProject.id,
    }));

    // Insert cloned project immediately after the source in the list.
    const sourceIndex = data.projects.findIndex(p => p.id === projectId);
    const newProjects = [
      ...data.projects.slice(0, sourceIndex + 1),
      clonedProject,
      ...data.projects.slice(sourceIndex + 1),
    ];

    // The copy takes the source's tile colour, never its archived state.
    updateData(withProjectPref(
      { ...data, projects: newProjects, releases: [...data.releases, ...clonedReleases] },
      clonedProject.id,
      { color: projectPrefOf(data.projectPrefs, projectId).color },
    ));

    // Snapshot block: load existing, build cloned, add them in one batch.
    // Strict: a list missing anything would make a copy that lacks it, with no
    // message. The copy and its releases stay.
    let allSnapshots: Snapshot[];
    try {
      allSnapshots = await storage.loadSnapshotsStrict();
    } catch (error) {
      console.error('Failed to load snapshots to copy:', sanitizeFirebaseError(error));
      alert(snapshotsNotCopiedText(error));
      return;
    }
    const sourceSnapshots = allSnapshots.filter(s => s.projectId === projectId);
    if (sourceSnapshots.length === 0) return;

    if (allSnapshots.length + sourceSnapshots.length > MAX_SNAPSHOTS_TOTAL) {
      alert(
        'Project cloned successfully. Snapshots were not copied because the ' +
        'workspace is near the storage limit.'
      );
      return;
    }

    const clonedSnapshots = sourceSnapshots.map(s => ({
      ...s,
      id: generateId(),
      projectId: clonedProject.id,
    }));

    // v0.28.10: the project and its releases are already committed above, so
    // only the snapshot copy can fail here. Name that precisely.
    try {
      await storage.changeSnapshots(clonedSnapshots);
    } catch (error) {
      console.error('Failed to copy snapshots to cloned project:', error);
      alert(snapshotsNotCopiedText(error));
    }
  };

  /**
   * This person's tile colour for a project; null clears it. It is theirs
   * alone, so any member may set it, a viewer included. Returns whether it was
   * applied: refused before the screen changes when nothing can be saved, as
   * deleteProject is, or it would be gone on reload.
   */
  const setProjectColor = (projectId: string, color: ProjectColor | null): boolean => {
    if (!storage.canWrite()) {
      alert(cloudRefusal(NOT_COLORED));
      return false;
    }
    updateData(withProjectPref(data, projectId, { color }));
    return true;
  };

  /** Archive or unarchive a project for this person alone, as setProjectColor. */
  const setProjectArchived = (projectId: string, archived: boolean): boolean => {
    if (!storage.canWrite()) {
      alert(cloudRefusal(archived ? NOT_ARCHIVED : NOT_UNARCHIVED));
      return false;
    }
    updateData(withProjectPref(data, projectId, { archived }));
    return true;
  };

  return {
    projectName,
    setProjectName,
    projectFinishDate,
    setProjectFinishDate,
    projectWorkDays,
    setProjectWorkDays,
    editingProjectId,
    addProject,
    addSampleProject,
    updateProject,
    deleteProject,
    startEditProject,
    cancelEditProject,
    cloneProject,
    setProjectColor,
    setProjectArchived
  };
}
