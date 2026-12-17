// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// A project as its own content (v0.40.0; ACCOUNT-CONTRACT §7.1): what a move sends, and how the app tells whether a
// copy in this browser has changed since. No ids of the project, no owner. Releases are in the form the account gives
// back, so a browser copy and what was sent from it are equal.

import type { Project, ProjectPref, Release } from '../../../shared/types/models';
import type { Snapshot } from '../../../shared/types/snapshots';

export interface Item {
  project: Project;
  releases: Release[];
  snapshots: Snapshot[];
  pref?: ProjectPref;
}

/** JSON with every object's keys sorted and `undefined` left out. */
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join()}]`;
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  const o = value as Record<string, unknown>;
  const keys = Object.keys(o).filter((k) => o[k] !== undefined).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`).join()}}`;
}

const projectContent = (p: Project) => ({
  name: p.name,
  finishDate: p.finishDate || undefined,
  workDays: p.workDays?.length ? [...p.workDays].sort() : undefined,
  legendLabels: p.legendLabels && Object.keys(p.legendLabels).length > 0 ? p.legendLabels : undefined,
});

const releaseContent = (r: Release) => ({
  id: r.id, name: r.name, startDate: r.startDate, earlyFinishDate: r.earlyFinishDate, lateFinishDate: r.lateFinishDate,
  hidden: r.hidden || undefined,
  status: r.status && r.status !== 'not-started' ? r.status : undefined,
  mostLikelyFinishDate: r.mostLikelyFinishDate || undefined,
});

const snapshotContent = (s: Snapshot) => ({ ...s, projectId: undefined, releases: s.releases.map(releaseContent) });

const byId = <T extends { id: string }>(items: T[]): T[] => [...items].sort((a, b) => (a.id < b.id ? -1 : 1));

/** cyrb53 (public domain), twice with different seeds: 106 bits. Not a secret: it tells one edit from another. */
function hash(text: string, seed: number): string {
  let h1 = 0xdeadbeef ^ seed;
  let h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/**
 * Synchronous on purpose: a copy is judged and removed in one step, so another tab's edit cannot land in between. The
 * releases are in their own order, because putting them in another order is an edit.
 */
export function fingerprint(item: Item): string {
  const text = canonical({
    project: projectContent(item.project),
    releases: item.releases.map(releaseContent),
    snapshots: byId(item.snapshots).map(snapshotContent),
    pref: item.pref,
  });
  return `${hash(text, 1)}.${hash(text, 2)}`;
}

/** The project and its releases alone: what an older tab can bring back, because it rewrites only `ganttAppData`. */
export const coreFingerprint = (item: Item): string => fingerprint({ project: item.project, releases: item.releases, snapshots: [] });

export const snapshotFingerprint = (s: Snapshot): string => {
  const text = canonical(snapshotContent(s));
  return `${hash(text, 1)}.${hash(text, 2)}`;
};

/** Whether two projects say the same: their own fields and releases, whatever the order. For spotting an earlier upload. */
export function sameProject(a: Pick<Item, 'project' | 'releases'>, b: Pick<Item, 'project' | 'releases'>): boolean {
  const form = (x: Pick<Item, 'project' | 'releases'>) =>
    canonical([projectContent(x.project), byId(x.releases).map(releaseContent)]);
  return form(a) === form(b);
}
