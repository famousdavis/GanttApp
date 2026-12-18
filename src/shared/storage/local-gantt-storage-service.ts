// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// LocalGanttStorageService — local mode implementation of GanttStorageService
// Delegates to LocalStorageDriver for raw read/write, reuses existing validation.

import type { GanttStorageService, StorageMode } from '../types/storage';
import type { AppData } from '../types/app';
import type { Snapshot } from '../types/snapshots';
import { LocalStorageDriver, QUOTA_MESSAGE } from './local-storage-driver';
import { validateLoadedData } from '../utils/storage';
import { validateSnapshot } from '../utils/snapshots';
import { MAX_SNAPSHOTS_TOTAL, MAX_SNAPSHOTS_PER_PROJECT } from './snapshot-limits';

const APP_DATA_KEY = 'ganttAppData';
const SNAPSHOTS_KEY = 'ganttAppSnapshots';

const isReadable = (key: string, raw: string): boolean => {
  try {
    const value = JSON.parse(raw);
    if (key === SNAPSHOTS_KEY) return Array.isArray(value);
    return !!value && Array.isArray(value.projects) && Array.isArray(value.releases);
  } catch {
    return false;
  }
};

/**
 * Before a write over a value this release cannot read: its exact bytes are set aside (v0.40.0). Until then the first
 * save of a visit replaced them with an empty workspace. They are never shown. Throws when there is no room for the
 * copy, and then the write does not happen either.
 */
function setAsideUnreadable(key: string): void {
  const raw = localStorage.getItem(key);
  if (raw === null || isReadable(key, raw)) return;
  const prefix = `ganttapp_acct:unreadable:${key}:`;
  for (let i = 0; i < localStorage.length; i++) {
    const other = localStorage.key(i);
    if (other !== null && other.indexOf(prefix) === 0 && localStorage.getItem(other) === raw) return;
  }
  const copy = prefix + Date.now();
  let held = false;
  try {
    localStorage.setItem(copy, raw);
    held = localStorage.getItem(copy) === raw;
  } catch {
    // refused: below
  }
  if (!held) throw new Error(QUOTA_MESSAGE);
}

export class LocalGanttStorageService implements GanttStorageService {
  readonly mode: StorageMode = 'local';
  private driver: LocalStorageDriver;

  constructor() {
    this.driver = new LocalStorageDriver();
  }

  async loadAppData(): Promise<AppData | null> {
    const raw = await this.driver.load<unknown>(APP_DATA_KEY);
    if (raw === null) return null;
    return validateLoadedData(raw);
  }

  async saveAppData(data: AppData): Promise<void> {
    setAsideUnreadable(APP_DATA_KEY);
    await this.driver.save(APP_DATA_KEY, data);
  }

  async loadSnapshots(): Promise<Snapshot[]> {
    const raw = await this.driver.load<unknown[]>(SNAPSHOTS_KEY);
    if (!Array.isArray(raw)) return [];

    const validated: Snapshot[] = [];
    for (const item of raw) {
      const snapshot = validateSnapshot(item);
      if (snapshot) {
        validated.push(snapshot);
      }
    }
    return validated;
  }

  // A local read is the whole store: unreadable data reads as none, and is
  // already lost to the app.
  async loadSnapshotsStrict(): Promise<Snapshot[]> {
    return this.loadSnapshots();
  }

  async saveSnapshots(snapshots: Snapshot[]): Promise<void> {
    setAsideUnreadable(SNAPSHOTS_KEY);
    await this.driver.save(SNAPSHOTS_KEY, snapshots);
  }

  async changeSnapshots(add: Snapshot[], remove: Snapshot[] = []): Promise<void> {
    const out = new Set([...add, ...remove].map(s => s.id));
    await this.saveSnapshots([...(await this.loadSnapshots()).filter(s => !out.has(s.id)), ...add]);
  }

  async addSnapshot(snapshot: Snapshot): Promise<Snapshot[] | null> {
    const all = await this.loadSnapshots();

    // Check total limit
    if (all.length >= MAX_SNAPSHOTS_TOTAL) {
      return null;
    }

    // Check per-project limit
    const projectCount = all.filter(s => s.projectId === snapshot.projectId).length;
    if (projectCount >= MAX_SNAPSHOTS_PER_PROJECT) {
      return null;
    }

    all.push(snapshot);
    await this.saveSnapshots(all);
    return all;
  }

  async deleteSnapshot(snapshotId: string): Promise<Snapshot[]> {
    const all = await this.loadSnapshots();
    const filtered = all.filter(s => s.id !== snapshotId);
    await this.saveSnapshots(filtered);
    return filtered;
  }

  async deleteSnapshotsForProject(projectId: string): Promise<Snapshot[]> {
    const all = await this.loadSnapshots();
    const filtered = all.filter(s => s.projectId !== projectId);
    await this.saveSnapshots(filtered);
    return filtered;
  }

  // No-op: local mode has no debounce. Present to satisfy the interface
  // so consumers can call cancelPendingSaves() without mode-checking.
  cancelPendingSaves(): void {
    // intentionally empty
  }

  // Local storage always takes a write: there is no load to wait for.
  canWrite(): boolean {
    return true;
  }
}
