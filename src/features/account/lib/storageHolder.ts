// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The storage the page uses now (v0.40.0): the one place it is chosen. The account session swaps it; StorageProvider
// shows it to the page.

import type { AppData } from '../../../shared/types/app';
import type { Snapshot } from '../../../shared/types/snapshots';
import type { GanttStorageService, StorageMode } from '../../../shared/types/storage';
import type { CloudGanttStorageService } from '../../../shared/storage/firestore-gantt-storage-service';
import { LocalGanttStorageService } from '../../../shared/storage/local-gantt-storage-service';
import { getSession } from './sessionStore';

/**
 * Neither place: while a session restores, and between two people. Its load never ends, so the page stays at its
 * loading state, and it takes no write. Its mode is `cloud` because the one thing it is not is this browser's store.
 */
export class WaitingStorageService implements GanttStorageService {
  readonly mode: StorageMode = 'cloud';
  loadAppData(): Promise<AppData | null> { return new Promise(() => {}); }
  async saveAppData(): Promise<void> {}
  async loadSnapshots(): Promise<Snapshot[]> { return []; }
  async loadSnapshotsStrict(): Promise<Snapshot[]> { return []; }
  async saveSnapshots(): Promise<void> {}
  async changeSnapshots(): Promise<void> {}
  async addSnapshot(): Promise<Snapshot[] | null> { return []; }
  async deleteSnapshot(): Promise<Snapshot[]> { return []; }
  async deleteSnapshotsForProject(): Promise<Snapshot[]> { return []; }
  cancelPendingSaves(): void {}
  canWrite(): boolean { return false; }
}

const initial = (): GanttStorageService =>
  (getSession().status === 'restoring' ? new WaitingStorageService() : new LocalGanttStorageService());

let current: GanttStorageService = initial();
const listeners = new Set<() => void>();

export const getStorage = (): GanttStorageService => current;

export function setStorage(next: GanttStorageService): void {
  current = next;
  listeners.forEach((listener) => listener());
}

export function subscribeStorage(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** The account's service, when the page uses one. */
export function accountService(): CloudGanttStorageService | null {
  return current.mode === 'cloud' && !(current instanceof WaitingStorageService)
    ? (current as CloudGanttStorageService) : null;
}

/** Tests only: the storage a new page would start with. */
export function resetStorageForTests(): void {
  current = initial();
}
