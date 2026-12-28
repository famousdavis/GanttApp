// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Storage abstraction types for GanttApp

import { AppData } from './app';
import { Snapshot } from './snapshots';

export type StorageMode = 'local' | 'cloud';

/**
 * Low-level storage driver interface — thin wrapper around a storage backend.
 * Each app creates implementations for localStorage and Firestore.
 */
export interface StorageDriver {
  readonly mode: StorageMode;

  /** Load a JSON value by key. Returns null if not found. */
  load<T>(key: string): Promise<T | null>;

  /** Save a JSON value by key. */
  save<T>(key: string, data: T): Promise<void>;

  /** Delete a value by key. */
  remove(key: string): Promise<void>;

  /** Subscribe to remote changes (cloud only). Returns unsubscribe function. */
  onRemoteChange?<T>(key: string, callback: (data: T | null) => void): () => void;
}

/**
 * GanttApp-specific high-level storage service.
 * Sits between AppDataContext and the raw StorageDriver, handling
 * the translation between GanttApp's flat AppData model and
 * whatever the storage backend requires.
 */
export interface GanttStorageService {
  readonly mode: StorageMode;

  /** Load the full AppData (projects, releases, settings). Returns null if no data. */
  loadAppData(): Promise<AppData | null>;

  /** Save the full AppData. */
  saveAppData(data: AppData): Promise<void>;

  /**
   * Load all snapshots. Cloud: an empty list when a read fails or the
   * signed-in user changes during the reads, and offline what the cache holds.
   */
  loadSnapshots(): Promise<Snapshot[]>;

  /**
   * Load all snapshots for an action that then replaces them all with
   * saveSnapshots. Cloud: rejects with SnapshotsNotLoadedError, never with
   * part of the list, unless every read came from the server for the same
   * signed-in user. Local: the same as loadSnapshots().
   */
  loadSnapshotsStrict(): Promise<Snapshot[]>;

  /**
   * Replace all snapshots. Cloud: throws CloudDataNotLoadedError until a load
   * has succeeded. A project it writes under that is awaiting its first save is
   * saved first; if that save fails, it throws ProjectNotSavedError and writes
   * nothing.
   */
  saveSnapshots(snapshots: Snapshot[]): Promise<void>;

  /**
   * Add or replace these snapshots, remove those, and change no other. Cloud:
   * throws as saveSnapshots does. A removed one whose project is leaving the
   * account with the same change goes with the project.
   */
  changeSnapshots(add: Snapshot[], remove?: Snapshot[]): Promise<void>;

  /**
   * Add a snapshot. Returns updated list on success, null if limit exceeded.
   * Cloud: throws as saveSnapshots does, for the snapshot's project.
   */
  addSnapshot(snapshot: Snapshot): Promise<Snapshot[] | null>;

  /** Delete a snapshot by ID. Returns updated list. */
  deleteSnapshot(snapshotId: string): Promise<Snapshot[]>;

  /**
   * Delete a project's stored data, before the page takes the project off the
   * screen. Cloud: the project, its releases and its snapshots, all or none;
   * rejects, with nothing changed, when that cannot be done (a project with
   * hundreds of releases goes in parts, itself last). Local: its snapshots; the
   * project and its releases leave with the page's next save.
   */
  deleteProject(projectId: string): Promise<void>;

  /**
   * Cancel any pending debounced save without executing it. Pending edits
   * are intentionally discarded. Idempotent and safe to call after dispose.
   * Local mode is a no-op (no debounce). Cloud mode clears the debounce
   * timer and nulls pendingData. Used by the centralized sign-out helper
   * to discard in-flight cloud writes at sign-out (discard-on-signout UX).
   */
  cancelPendingSaves(): void;

  /**
   * Whether a write may go to this storage now. Local: always. Cloud: only
   * once a load from it has succeeded, and not after dispose; until then there
   * is nothing to save against. An action that changes the screen before it
   * writes checks this first, so a refused action never looks done.
   */
  canWrite(): boolean;

  /**
   * AppDataContext did not apply this load's result: the empty-result guard
   * skipped it, or a newer load or a storage swap began first. Called in the
   * same continuation as that decision, before any timer can run. Cloud
   * storage restores the baseline it had before that load. Local storage keeps
   * no baseline and does not implement it.
   */
  setAsideLoad?(loaded: AppData): void;
}
