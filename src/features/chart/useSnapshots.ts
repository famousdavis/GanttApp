// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Hook for managing snapshot state in the Gantt chart

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Snapshot } from '../../shared/types';
import { getSnapshotsForProject } from '../../shared/utils/snapshots';
import { generateId, getTodayFormatted } from '../../shared/utils/dates';
import { Release, ChartColors } from '../../shared/types';
import { useStorage } from '../../context/StorageContext';
import { useAppData } from '../../context/AppDataContext';
import { sanitizeString, sanitizeFirebaseError } from '../../shared/utils/validation';
import { isProjectNotSavedError } from '../../shared/storage/cloud-not-saved';

interface SaveSnapshotParams {
  releases: Release[];
  projectFinishDate?: string;
  chartColors: ChartColors;
  legendLabels: { solidBar: string; hatchedBar: string; finishDateLine?: string; mostLikelyLine?: string; inProgress?: string };
  preparedBy: string;
  /** v0.28.0 — status-date override to freeze ('' / undefined = none). */
  todayDateOverride?: string;
}

export function useSnapshots(selectedProjectId: string) {
  const { storage } = useStorage();
  const { loadEpoch } = useAppData();
  const [allSnapshots, setAllSnapshots] = useState<Snapshot[]>([]);
  const [activeSnapshotId, setActiveSnapshotId] = useState<string | null>(null);
  // Raised when a snapshot write starts and again when it ends, so odd while
  // one runs alone: a list read across either may lack what it wrote.
  const writesRef = useRef({ running: 0, seen: 0 });
  const write = useCallback(async <T,>(run: () => Promise<T>): Promise<T> => {
    const writes = writesRef.current;
    writes.running += 1;
    writes.seen += 1;
    try {
      return await run();
    } finally {
      writes.running -= 1;
      writes.seen += 1;
    }
  }, []);

  // Load snapshots on mount (or when storage service changes)
  useEffect(() => {
    let cancelled = false;
    storage.loadSnapshots().then(snapshots => {
      if (!cancelled) setAllSnapshots(snapshots);
    });
    return () => { cancelled = true; };
  }, [storage]);

  // v0.40.0: after a reload of the account (a claimed invitation, a move) the list is read again, or the new project's
  // snapshots would not show until the next visit. Read from the server or not at all: a failed read keeps the list.
  useEffect(() => {
    if (loadEpoch === 0 || storage.mode !== 'cloud') return;
    let cancelled = false;
    const writes = writesRef.current;
    // One that a snapshot write overtook is read again: putting it on screen
    // would take the new snapshot off it.
    const read = async () => {
      let seen: number;
      let list: Snapshot[];
      do {
        seen = writes.seen;
        list = await storage.loadSnapshotsStrict();
      } while (!cancelled && (writes.running > 0 || writes.seen !== seen));
      if (!cancelled) setAllSnapshots(list);
    };
    read().catch(() => {});
    return () => { cancelled = true; };
  }, [storage, loadEpoch]);

  // v0.27.0 (Pass 5, I2): evict snapshots for a project the user has been
  // removed from. No storage.mode gate needed — the ganttapp:project-revoked
  // event is only dispatched by FirestoreGanttStorageServiceImpl (cloud mode
  // only). Avoiding the gate avoids depending on `storage` in this effect's
  // deps, which would otherwise cause an unnecessary re-subscribe on every
  // storage swap.
  //
  // In-flight addSnapshot writes for the revoked project will still attempt
  // Firestore and fail. As of v0.28.10 saveSnapshot catches that rejection and
  // raises one alert. Not an infinite loop.
  useEffect(() => {
    const handler = (e: Event) => {
      const { projectId } = (e as CustomEvent<{ projectId: string }>).detail;
      setAllSnapshots(prev => prev.filter(s => s.projectId !== projectId));
    };
    window.addEventListener('ganttapp:project-revoked', handler);
    return () => window.removeEventListener('ganttapp:project-revoked', handler);
  }, []);

  // Reset to Current view when project changes (render-time derivation, React's getDerivedStateFromProps pattern)
  const [prevProjectId, setPrevProjectId] = useState(selectedProjectId);
  if (prevProjectId !== selectedProjectId) {
    setPrevProjectId(selectedProjectId);
    setActiveSnapshotId(null);
  }

  // Snapshots for the current project, sorted by timestamp descending (newest first)
  const snapshots = useMemo(
    () => getSnapshotsForProject(allSnapshots, selectedProjectId),
    [allSnapshots, selectedProjectId]
  );

  // The active snapshot object (or null for Current view)
  const activeSnapshot = useMemo(
    () => activeSnapshotId ? snapshots.find(s => s.id === activeSnapshotId) ?? null : null,
    [snapshots, activeSnapshotId]
  );

  const isViewingSnapshot = activeSnapshot !== null;

  // If active snapshot was deleted externally, reset to Current (render-time derivation)
  if (activeSnapshotId && !snapshots.some(s => s.id === activeSnapshotId)) {
    setActiveSnapshotId(null);
  }

  // Save a new snapshot
  const saveSnapshot = useCallback(async (params: SaveSnapshotParams) => {
    const defaultName = getTodayFormatted();
    const userInput = window.prompt('Enter a name for this snapshot (optional):', defaultName);

    // User clicked Cancel
    if (userInput === null) return;

    const snapshot: Snapshot = {
      id: generateId(),
      projectId: selectedProjectId,
      timestamp: new Date().toISOString(),
      name: sanitizeString(userInput) || defaultName,
      releases: structuredClone(params.releases),
      projectFinishDate: params.projectFinishDate,
      chartColors: structuredClone(params.chartColors),
      legendLabels: { ...params.legendLabels },
      preparedBy: params.preparedBy,
      // v0.28.0: omit the key entirely when there is no override, so the
      // snapshot records "drawn at the real date" rather than an empty string.
      ...(params.todayDateOverride ? { todayDateOverride: params.todayDateOverride } : {})
    };

    // v0.28.10: a rejected write must not leave the UI showing a snapshot that
    // was never stored, so the state append below runs only on a resolved write.
    // Rejects in BOTH modes: Firestore permission-denied, and the local driver's
    // QuotaExceededError. sanitizeFirebaseError passes an already-user-facing
    // message through untouched and maps raw Firebase codes.
    let result: Snapshot[] | null;
    try {
      result = await write(async () => {
        const all = await storage.addSnapshot(snapshot);
        // Optimistic update: append to existing state rather than replacing
        // with cloud service's return array (avoids Firestore cache staleness)
        if (all !== null) setAllSnapshots(prev => [...prev, snapshot]);
        return all;
      });
    } catch (error) {
      console.error('Failed to save snapshot:', error);
      alert(isProjectNotSavedError(error)
        ? 'Snapshot not saved, because this project has not been saved to the cloud.'
        : `Snapshot not saved. ${sanitizeFirebaseError(error)}`);
      return;
    }

    if (result === null) alert('Snapshot limit reached. Delete old snapshots to save new ones.');
  }, [selectedProjectId, storage, write]);

  // Delete a snapshot (caller is responsible for confirmation UI)
  const handleDeleteSnapshot = useCallback(async (snapshotId: string) => {
    // v0.28.10: mirror of saveSnapshot. A rejected delete must not remove the
    // snapshot from the UI, or it reads as gone while it is still stored.
    try {
      await write(() => storage.deleteSnapshot(snapshotId));
    } catch (error) {
      console.error('Failed to delete snapshot:', error);
      alert(`Snapshot not deleted. ${sanitizeFirebaseError(error)}`);
      return;
    }
    // Optimistic update: remove from existing state rather than replacing
    // with cloud service's return array (avoids Firestore cache staleness)
    setAllSnapshots(prev => prev.filter(s => s.id !== snapshotId));
    setActiveSnapshotId(null);
  }, [storage, write]);

  // For an import's Replace All
  const replaceAllSnapshots = useCallback(async (snapshots: Snapshot[]) => {
    await write(() => storage.saveSnapshots(snapshots));
    setAllSnapshots(snapshots);
  }, [storage, write]);

  // For a merge import (v0.40.0): only the snapshots of the projects it adds or replaces.
  const changeSnapshots = useCallback(async (add: Snapshot[], remove: Snapshot[]) => {
    await write(() => storage.changeSnapshots(add, remove));
    const out = new Set([...add, ...remove].map(s => s.id));
    setAllSnapshots(prev => [...prev.filter(s => !out.has(s.id)), ...add]);
  }, [storage, write]);

  return {
    snapshots,
    activeSnapshotId,
    activeSnapshot,
    isViewingSnapshot,
    setActiveSnapshotId,
    saveSnapshot,
    deleteSnapshot: handleDeleteSnapshot,
    allSnapshots,
    replaceAllSnapshots,
    changeSnapshots
  };
}
