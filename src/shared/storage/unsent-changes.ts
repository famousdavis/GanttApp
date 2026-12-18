// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// What the page holds that has not reached the account (v0.40.0), so a sign-out can keep it in this browser for that
// account, or say that it may be lost.

import type { AppData } from '../types/app';
import type { Project, ProjectPref, Release } from '../types/models';
import { projectContentChanged, settingsWrite } from './firestore-save-executor';
import { unsentReleaseIds } from './unsent-release-changes';

/** A project with an unsent change, whole, as the page has it. */
export interface UnsentProject {
  project: Project;
  releases: Release[];
  pref?: ProjectPref;
  /** Someone else owns it. */
  shared: boolean;
}

export interface UnsentChanges {
  projects: UnsentProject[];
  /** Something unsent that is not an edit to a project: a setting, a colour, an archive, a deletion, an order. */
  other: boolean;
}

/** `data` against what the account held at the last load or save. `delivered`: what each project's listener last brought. */
export function unsentChangesOf(
  data: AppData, baseline: AppData, delivered: Map<string, Release[]>, uid: string,
): UnsentChanges {
  const before = new Map(baseline.projects.map((p) => [p.id, p] as [string, Project]));
  const projects = data.projects
    .filter((p) => {
      const prev = before.get(p.id);
      return !prev || projectContentChanged(prev, p)
        || unsentReleaseIds(p.id, data, baseline, delivered.get(p.id)).length > 0;
    })
    .map((project) => ({
      project,
      releases: data.releases.filter((r) => r.projectId === project.id),
      ...(data.projectPrefs?.[project.id] && { pref: data.projectPrefs[project.id] }),
      shared: !!project.owner && project.owner !== uid,
    }));
  const now = new Set(data.projects.map((p) => p.id));
  const order = (d: AppData, other: { has: (id: string) => boolean }) =>
    d.projects.filter((p) => other.has(p.id)).map((p) => p.id).join();
  const other = settingsWrite(baseline, data) !== null
    || baseline.projects.some((p) => !now.has(p.id))
    || order(data, before) !== order(baseline, now);
  return { projects, other };
}
