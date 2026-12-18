// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// This browser's stored projects, read and edited beside the page (v0.40.0). While someone is signed in the page never
// saves to these two values; only a finished move takes a project out, or puts a kept copy in. Each edit reads, judges
// and writes in one synchronous step, and changes nothing but the one project: every other field stays as stored.

import type { AppData } from '../../../shared/types/app';
import type { ProjectPrefs } from '../../../shared/types/models';
import type { Snapshot } from '../../../shared/types/snapshots';
import { validateLoadedData } from '../../../shared/utils/storage';
import { validateSnapshot } from '../../../shared/utils/snapshots';
import { sanitizeId } from '../../../shared/utils/validation';
import { fingerprint, type Item } from './content';
import type { Held } from './holds';
import { APP_DATA_KEY, SNAPSHOTS_KEY, readKey, writeKey } from './keys';

type RawItem = Record<string, unknown>;
interface RawData { projects: RawItem[]; releases: RawItem[]; projectPrefs?: ProjectPrefs; [key: string]: unknown }

const parse = (raw: string | null): unknown => {
  if (raw === null) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

const idOf = (value: unknown): string => (typeof value === 'string' ? sanitizeId(value) : '');

function readRaw(): { data: RawData | null; snapshots: RawItem[] } {
  const data = parse(readKey(APP_DATA_KEY)) as RawData | null;
  const snapshots = parse(readKey(SNAPSHOTS_KEY));
  const readable = !!data && Array.isArray(data.projects) && Array.isArray(data.releases);
  return { data: readable ? data : null, snapshots: Array.isArray(snapshots) ? snapshots : [] };
}

export interface BrowserProjects {
  items: Item[];
  globalWorkDays: number[] | undefined;
}

/** What can be read. A stored value that cannot is neither listed nor counted. */
export function readBrowserProjects(): BrowserProjects {
  const raw = readRaw();
  const data: AppData | null = raw.data ? validateLoadedData(raw.data) : null;
  if (!data) return { items: [], globalWorkDays: undefined };
  const snapshots = raw.snapshots.map(validateSnapshot).filter((s): s is Snapshot => s !== null);
  return {
    items: data.projects.map((project) => ({
      project,
      releases: data.releases.filter((r) => r.projectId === project.id),
      snapshots: snapshots.filter((s) => s.projectId === project.id),
      ...(data.projectPrefs?.[project.id] && { pref: data.projectPrefs[project.id] }),
    })),
    globalWorkDays: data.globalWorkDays,
  };
}

/** Whether this browser's projects can be read, or there are none. */
export const browserReadable = (): boolean => readKey(APP_DATA_KEY) === null || readRaw().data !== null;

export function readBrowserItem(id: string): Item | null {
  return readBrowserProjects().items.filter((i) => i.project.id === id)[0] ?? null;
}

/** Takes the project out, only if it still is what `fp` was taken of. */
export function removeBrowserItem(id: string, fp: string): 'removed' | 'changed' | 'gone' | 'refused' {
  const item = readBrowserItem(id);
  if (!item) return readRaw().data ? 'gone' : 'refused';
  if (fingerprint(item) !== fp) return 'changed';
  const { data, snapshots } = readRaw();
  if (!data) return 'refused';
  const next: RawData = {
    ...data,
    projects: data.projects.filter((p) => idOf(p?.id) !== id),
    releases: data.releases.filter((r) => idOf(r?.projectId) !== id),
  };
  if (data.projectPrefs) {
    next.projectPrefs = { ...data.projectPrefs };
    delete next.projectPrefs[id];
  }
  if (!writeKey(APP_DATA_KEY, JSON.stringify(next))) return 'refused';
  const kept = snapshots.filter((s) => idOf(s?.projectId) !== id);
  if (kept.length !== snapshots.length) writeKey(SNAPSHOTS_KEY, JSON.stringify(kept));
  return 'removed';
}

/** Puts a held project among this browser's own, under `id`. False when there is no room, or nothing readable to add to. */
export function addHeldToBrowser(held: Held, id: string): boolean {
  const { data } = readRaw();
  if (!data && readKey(APP_DATA_KEY) !== null) return false;
  const base: RawData = data ?? { projects: [], releases: [] };
  return writeKey(APP_DATA_KEY, JSON.stringify({
    ...base,
    projects: [...base.projects, { ...held.project, id }],
    releases: [...base.releases, ...held.releases.map((r) => ({ ...r, projectId: id }))],
    ...(held.pref && { projectPrefs: { ...base.projectPrefs, [id]: held.pref } }),
  }));
}
