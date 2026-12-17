// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Global application data context

import { createContext, useContext, useState, useEffect, useRef, useMemo, useCallback, ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { AppData, Project, Release, ChartColors, ChartDisplaySettings, ExportAttribution } from '../shared/types';
import { useStorage } from './StorageContext';
import type { CloudGanttStorageService } from '../shared/storage';
import type { GanttStorageService } from '../shared/types/storage';
import {
  buildSettingsPayload, initialPageSettings, keepChangedSettings, settingsFromLoad, type PageSettings,
} from '../shared/utils/page-settings';
import { sanitizeFirebaseError } from '../shared/utils/validation';
import { reportSave } from '../shared/storage/save-notice';
import { INVITATIONS_ENABLED } from '../lib/feature-flags';
import { registerPageData } from '../features/account/lib/pageBridge';
import { markTouched } from '../features/account/lib/touched';
import { claimsThisApp, commitFocusedField, rebaseChange } from './claimReload';
import { ReloadDriver, type ReadOutcome } from './reloadDriver';

interface AppDataContextType {
  data: AppData;
  setData: (data: AppData) => void;
  /**
   * Given a function, calls it at once with the latest data and applies what it
   * returns: for a change made after an await, when the caller's own copy may be
   * out of date. The function must not have side effects.
   */
  updateData: (data: AppData | ((latest: AppData) => AppData)) => void;
  /** Nothing from the place this page shows has loaded yet. Never true during a reload. */
  loading: boolean;
  /** v0.40.0: a reload of the account is reading, under the open page. An import or a move waits for it. */
  reloading: boolean;
  /** v0.40.0: signed in, and the account's first load failed (ACCOUNT-CONTRACT §9.4). Retried by itself. */
  unreachable: boolean;
  retryLoad: () => void;
  /** v0.40.0: an import starts. Null while the account is being read again or a move runs: it must wait for those. */
  beginImport: () => ImportRun | null;
  /** v0.40.0: rises each time a reload has been applied, for what is loaded beside the data (the snapshots). */
  loadEpoch: number;
  /** v0.40.0: an accepted invitation's project is not in the list yet; `refused`: a change the account refuses is why. */
  claimReload: 'none' | 'waiting' | 'refused';

  // Chart settings
  chartColors: ChartColors;
  setChartColors: (colors: ChartColors) => void;
  activePreset: string | undefined;
  setActivePreset: (preset: string | undefined) => void;
  displaySettings: ChartDisplaySettings;
  setDisplaySettings: (settings: ChartDisplaySettings) => void;

  // Legend labels
  solidBarLabel: string;
  setSolidBarLabel: (label: string) => void;
  hatchedBarLabel: string;
  setHatchedBarLabel: (label: string) => void;
  finishDateLabel: string;
  setFinishDateLabel: (label: string) => void;
  mostLikelyLineLabel: string;
  setMostLikelyLineLabel: (label: string) => void;
  inProgressLabel: string;
  setInProgressLabel: (label: string) => void;

  // Toggles
  showTodayLine: boolean;
  setShowTodayLine: (show: boolean) => void;
  /** v0.28.0 — status-date override ('' = draw the today line at the real date). */
  todayDateOverride: string;
  setTodayDateOverride: (date: string) => void;
  showFinishDateLine: boolean;
  setShowFinishDateLine: (show: boolean) => void;
  showMostLikelyLine: boolean;
  setShowMostLikelyLine: (show: boolean) => void;
  showMonths: boolean;
  setShowMonths: (show: boolean) => void;
  showColorSettings: boolean;
  setShowColorSettings: (show: boolean) => void;

  // Prepared By
  preparedBy: string;
  setPreparedBy: (name: string) => void;
  showPreparedBy: boolean;
  setShowPreparedBy: (show: boolean) => void;

  // Export Attribution
  exportAttribution: ExportAttribution | undefined;
  setExportAttribution: (attr: ExportAttribution) => void;

  // Work Week (v15.0)
  globalWorkDays: number[] | undefined;
  setGlobalWorkDays: (days: number[] | undefined) => void;

  // Reset memory to the initial values and close the write target: nothing is
  // saved anywhere until the next load is applied. For the account session.
  clearAllData: () => void;
}

const AppDataContext = createContext<AppDataContextType | undefined>(undefined);

const EMPTY: AppData = { projects: [], releases: [] };

/** An import under way (v0.40.0): a reload of the account and a move wait until `end`. */
export interface ImportRun {
  /** The page's data now, for a step that has waited. */
  latest: () => AppData;
  end: () => void;
}

/** §9.4: how often a first load that failed is tried again by itself. */
const UNREACHABLE_RETRY_MS = 15_000;

/** A reload between its start and its apply: the changes made meanwhile, and the settings at its start. */
interface Hold {
  storage: GanttStorageService;
  edits: ((latest: AppData) => AppData)[];
  settings: PageSettings;
}

const cloudOf = (storage: GanttStorageService): CloudGanttStorageService | null =>
  storage.mode === 'cloud' ? (storage as CloudGanttStorageService) : null;

/** Saves, and reports a save this browser refuses (the cloud service reports its own). */
function saveTo(storage: GanttStorageService, data: AppData): void {
  const saved = storage.saveAppData(data);
  if (storage.mode !== 'local') return;
  Promise.resolve(saved).then(
    () => reportSave('browser', null),
    (error) => reportSave('browser', sanitizeFirebaseError(error)),
  );
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const { storage } = useStorage();
  const [data, setData] = useState<AppData>(EMPTY);
  const [settings, setSettings] = useState<PageSettings>(initialPageSettings);
  const [showColorSettings, setShowColorSettings] = useState(false);

  // The storage whose first load has settled. Until it is this one the page is
  // loading, from the very render that shows a new storage: never an empty list
  // in the place of a list not yet read.
  const [settledFor, setSettledFor] = useState<GanttStorageService | null>(null);
  const loading = settledFor !== storage;
  const [reloading, setReloading] = useState(false);
  const [failedLoad, setFailedLoad] = useState<{ storage: GanttStorageService; times: number } | null>(null);
  const unreachable = failedLoad?.storage === storage;
  const [claims, setClaims] = useState(0);
  const [refused, setRefused] = useState(false);

  // Latest values, for code that runs after an await.
  const dataRef = useRef(data);
  dataRef.current = data; // eslint-disable-line react-hooks/refs -- latest-value ref, read by async continuations
  const settingsRef = useRef(settings);
  settingsRef.current = settings; // eslint-disable-line react-hooks/refs -- latest-value ref, read by async continuations

  // v0.27.0 (Pass 2, I1): per-cloud-session sentinel — tracks which project IDs
  // have received at least one real-time snapshot since the current cloud
  // session began. Guards the data-loss check against the cold-load race
  // (empty first snapshot before Firestore hydrates) without blocking
  // legitimate collaborator deletions (which arrive as subsequent empty
  // snapshots).
  const seenFirstSnapshotRef = useRef<Set<string>>(new Set());

  // The data a load just applied. The save effect skips a run whose data is
  // this: writing it back could clobber a collaborator's edit made since.
  const loadedDataRef = useRef<AppData | null>(null);

  // The write target: the storage the data in memory came from, and the only
  // one it is saved to. Null while closed (clearAllData), when nothing is saved
  // anywhere. A storage swap re-runs the save and listener effects before the
  // new storage has loaded, while memory still belongs to the old one. Set when
  // a load is applied; a local load always counts (nothing stored is an empty
  // store), a failed cloud load does not.
  const loadedFromRef = useRef<GanttStorageService | null>(storage);
  // The storage a load has been applied from. A later load of it is a reload,
  // and is applied in place.
  const appliedFromRef = useRef<GanttStorageService | null>(null);

  const holdRef = useRef<Hold | null>(null);
  const driverRef = useRef<ReloadDriver | null>(null);
  // A load applied and not yet told to the service: told at the save effect's
  // first run after it, when React has committed it, before anything is sent.
  const appliedLoadRef = useRef<AppData | null>(null);

  const [loadRequest, setLoadRequest] = useState(0);
  const [loadEpoch, setLoadEpoch] = useState(0);
  const [saveRequest, setSaveRequest] = useState(0);

  // Load from the storage: at mount, when it changes, and for a reload.
  //
  // A first load shows "Loading...", and unmounts the tabs (pages/index.tsx). A
  // reload does not (v0.40.0): the person did not start it, and it would wipe
  // an open form and take the focus. Changes made while it reads are held and
  // made again on the load; a focused field keeps its draft (useBufferedField).
  useEffect(() => {
    let cancelled = false;
    const inPlace = appliedFromRef.current === storage;
    const driver = driverRef.current;
    const read = driver?.read ?? 0;

    const apply = (loaded: AppData) => {
      const hold = holdRef.current?.storage === storage ? holdRef.current : null;
      loadedDataRef.current = loaded;
      loadedFromRef.current = storage;
      appliedFromRef.current = storage;
      appliedLoadRef.current = loaded;
      let applied = loaded;
      if (hold && hold.edits.length > 0) {
        const remade = hold.edits.reduce((latest, edit) => edit(latest), loaded);
        // A project evicted during the read must not come back with a change held for it.
        applied = cloudOf(storage)?.withoutGone(remade) ?? remade;
      }
      dataRef.current = applied;
      setData(applied);
      const fromLoad = settingsFromLoad(loaded);
      const next = hold ? keepChangedSettings(fromLoad, hold.settings, settingsRef.current) : { settings: fromLoad, kept: false };
      setSettings(next.settings);
      // Anything held is then saved, against this load, by the save effect.
      if (applied !== loaded || next.kept) loadedDataRef.current = null;
      if (inPlace) setLoadEpoch((n) => n + 1);
    };

    const finish = (outcome: ReadOutcome) => {
      const hold = holdRef.current;
      holdRef.current = null;
      if (outcome === 'applied') {
        cloudOf(storage)?.stageHeld(null);
        setFailedLoad(null);
      } else if (inPlace && hold) {
        // The held changes are on screen; the save effect sends them against
        // the baseline from before the read, and takes them off the stage.
        const changed = hold.edits.length > 0 || keepChangedSettings(hold.settings, hold.settings, settingsRef.current).kept;
        if (changed) setSaveRequest((n) => n + 1);
      } else if (storage.mode === 'cloud') {
        setFailedLoad((was) => ({ storage, times: (was?.storage === storage ? was.times : 0) + 1 }));
      }
      if (storage.mode === 'local') loadedFromRef.current = storage;
      setReloading(false);
      setSettledFor(storage);
      driver?.ended(read, outcome);
    };

    const load = async () => {
      if (inPlace) setReloading(true);
      let outcome: ReadOutcome = 'failed';
      try {
        const loaded = await storage.loadAppData();
        if (cancelled) {
          // A newer load or a storage swap began first, so this result is not
          // applied: the storage must not keep it as its baseline.
          if (loaded) storage.setAsideLoad?.(loaded);
          return;
        }
        if (loaded && loaded.projects.length === 0 && dataRef.current.projects.length > 0) {
          // Data-loss guard (v12.3): never replace projects on screen with an
          // empty list. Set aside in this continuation, before a save timer
          // can diff against it. A sign-in or sign-out empties the page first,
          // so the list kept is always this storage's own.
          storage.setAsideLoad?.(loaded);
          outcome = 'kept';
          console.warn(
            `Cloud returned 0 projects but local has ${dataRef.current.projects.length} — skipping replacement to protect local data`
          );
        } else if (loaded) {
          apply(loaded);
          outcome = 'applied';
        }
      } catch (error) {
        console.error('Error loading data:', error instanceof Error ? error.message : 'Unknown error');
      }
      if (!cancelled) finish(outcome);
    };

    void load();
    return () => { cancelled = true; };
  }, [storage, loadRequest]);

  // §9.4: a first load that failed is tried again by itself, and when the
  // browser says it is back online.
  const retryLoad = useCallback(() => setLoadRequest((n) => n + 1), []);
  useEffect(() => {
    if (failedLoad?.storage !== storage) return;
    const timer = setTimeout(retryLoad, UNREACHABLE_RETRY_MS);
    window.addEventListener('online', retryLoad);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('online', retryLoad);
    };
  }, [failedLoad, storage, retryLoad]);

  // The reload driver (reloadDriver.ts), one per cloud session.
  useEffect(() => {
    const cloud = cloudOf(storage);
    if (!cloud) return;
    const driver = new ReloadDriver(cloud, () => {
      if (holdRef.current?.storage !== storage) holdRef.current = { storage, edits: [], settings: settingsRef.current };
      setLoadRequest((n) => n + 1);
    }, setRefused);
    driverRef.current = driver;
    // At a close, a focused field's draft is committed, with its save, before
    // the service sends anything.
    cloud.setUnloadCommit?.(() => { flushSync(() => commitFocusedField()); });
    return () => {
      driver.stop();
      driverRef.current = null;
      holdRef.current = null;
      cloud.setUnloadCommit?.(null);
      setClaims(0);
      setRefused(false);
    };
  }, [storage]);

  const requestReload = useCallback((): Promise<void> => driverRef.current?.request() ?? Promise.resolve(), []);

  // An accepted invitation adds a project to the account: reload. Event name
  // 'spert:models-changed' is a suite-wide contract — do not rename. Another
  // app's rows add no GanttApp project, so they reload nothing.
  useEffect(() => {
    if (!INVITATIONS_ENABLED) return;
    const handler = (e: Event) => {
      if (storage.mode !== 'cloud' || !claimsThisApp((e as CustomEvent).detail)) return;
      setClaims((n) => n + 1);
      void requestReload().then(() => setClaims((n) => Math.max(0, n - 1)));
    };
    window.addEventListener('spert:models-changed', handler);
    return () => window.removeEventListener('spert:models-changed', handler);
  }, [storage, requestReload]);

  // v0.27.0 (Pass 5, I2): evict a project and its releases from in-memory
  // state when the cloud driver dispatches ganttapp:project-revoked (the
  // owner has removed this user from the project or deleted it, or this user
  // left it). Gated on cloud mode: a stray dispatch in local mode would wipe
  // data with no way to recover.
  useEffect(() => {
    if (storage.mode !== 'cloud') return;
    const handler = (e: Event) => {
      const { projectId } = (e as CustomEvent<{ projectId: string }>).detail;
      setData(prev => ({
        ...prev,
        projects: prev.projects.filter(p => p.id !== projectId),
        releases: prev.releases.filter(r => r.projectId !== projectId),
      }));
    };
    window.addEventListener('ganttapp:project-revoked', handler);
    return () => window.removeEventListener('ganttapp:project-revoked', handler);
  }, [storage]);

  // Save the page's data and settings whenever they change.
  useEffect(() => {
    // Nothing goes to a storage before a load from it has been applied.
    if (storage !== loadedFromRef.current || loading) return;
    const cloud = cloudOf(storage);
    if (appliedLoadRef.current) {
      const driver = driverRef.current;
      cloud?.noteApplied?.(appliedLoadRef.current);
      appliedLoadRef.current = null;
      // After this run has queued the applied load's result.
      void Promise.resolve().then(() => driver?.applyQueued());
    }
    // The change is a load, not an edit.
    if (data === loadedDataRef.current) {
      loadedDataRef.current = null;
      return;
    }
    const payload = buildSettingsPayload(data, settings);
    // While a reload reads, the page's data is staged: sent at a close or a
    // sign-out, and otherwise saved once the reload has been applied.
    if (holdRef.current?.storage === storage) {
      cloud?.stageHeld(payload);
      return;
    }
    saveTo(storage, payload);
    cloud?.stageHeld?.(null);
  }, [settings, data, loading, storage, saveRequest]);

  // Real-time sync: subscribe to Firestore changes in cloud mode
  // Stable dependency: sorted project IDs, so renaming or reordering a
  // project does not re-subscribe. (The subscription effect below, which
  // uses it, also re-runs when the storage changes and after each reload.)
  const projectIds = useMemo(
    () => JSON.stringify(data.projects.map(p => p.id).sort()),
    [data.projects]
  );

  // v0.27.0 (Pass 2, I1): clear sentinel on storage change. Placed BEFORE the
  // subscription effect so React runs this clear before the subscriptions for
  // the new storage instance are set up.
  useEffect(() => {
    seenFirstSnapshotRef.current.clear();
  }, [storage]);

  // `loadEpoch`: after a reload each listener is opened again, and so delivers
  // a change another tab made between the read of a list and the apply.
  useEffect(() => {
    if (storage.mode !== 'cloud' || loading || storage !== loadedFromRef.current) return;

    const cloudStorage = storage as CloudGanttStorageService;
    const ids: string[] = JSON.parse(projectIds);

    const unsubscribers = ids.map(projectId =>
      cloudStorage.subscribeToProject(projectId, (releases, snapshot) => {
        // Skip local echoes — only apply server-confirmed data
        if (snapshot.metadata.hasPendingWrites) return;
        if (!snapshot.metadata.fromCache) driverRef.current?.serverSeen();

        // v0.27.0 (Pass 2, I1): compute and mutate sentinel BEFORE setData.
        // The mutation outside the updater keeps the updater pure
        // (StrictMode invokes updaters twice — Set.add on already-added is
        // idempotent so both invocations see the same isFirstSnapshot value
        // via the closure-captured const). Without this, the data-loss guard
        // below would fire on every empty snapshot and permanently block
        // legitimate collaborator deletions.
        const isFirstSnapshot = !seenFirstSnapshotRef.current.has(projectId);
        seenFirstSnapshotRef.current.add(projectId);

        setData(prev => {
          // Data-loss guard: only check on the FIRST snapshot for this project.
          // Cold-load race: empty first snapshot before Firestore hydrates.
          // Collaborator deletion case: subsequent empty snapshots must pass.
          // v16.6: safe post-sign-out — clearAllData() clears in-memory before
          // the real-time listener re-subscribes, so prev.releases is empty.
          if (isFirstSnapshot) {
            const existingCount = prev.releases.filter(r => r.projectId === projectId).length;
            if (releases.length === 0 && existingCount > 0) {
              console.warn(
                `Cloud returned 0 releases for project ${projectId} but local has ${existingCount} — skipping (first snapshot only)`
              );
              return prev;
            }
          }
          return {
            ...prev,
            releases: [
              ...prev.releases.filter(r => r.projectId !== projectId),
              ...releases
            ]
          };
        });
      })
    );

    return () => unsubscribers.forEach(u => u());
  }, [storage, projectIds, loading, loadEpoch]);

  // Update data and save to storage. The screen changes either way; the save
  // goes only to the storage the data was loaded from. A function is given the
  // latest data (v0.39.1, deleteProject: it awaits its snapshot deletes first).
  // dataRef moves with it, so a second update before the next render builds on
  // this one rather than on the rendered data.
  const updateData = (next: AppData | ((latest: AppData) => AppData)) => {
    // Between a session's change and its load, the page shows nothing and belongs to nobody: a change that arrives now
    // (a step that had waited) was made to the place before. Kept in memory, it would hold off an empty account's load.
    if (loadedFromRef.current === null) return;
    const before = dataRef.current;
    const newData = typeof next === 'function' ? next(before) : next;
    dataRef.current = newData;
    setData(newData);
    const hold = holdRef.current;
    if (hold && hold.storage === storage) {
      hold.edits.push(typeof next === 'function' ? next : (latest) => rebaseChange(latest, before, newData));
      // Staged at once, so a close in the same task still sends it.
      cloudOf(storage)?.stageHeld(buildSettingsPayload(newData, settingsRef.current));
      return;
    }
    if (storage !== loadedFromRef.current) return;
    if (storage.mode === 'local') markTouched(before, newData);
    saveTo(storage, newData);
  };

  const beginImport = useCallback((): ImportRun | null => {
    if (holdRef.current) return null;
    const cloud = cloudOf(storage);
    const end = cloud?.beginImport ? cloud.beginImport() : () => {};
    return end && { latest: () => dataRef.current, end };
  }, [storage]);

  const clearAllData = useCallback(() => {
    loadedFromRef.current = null;
    holdRef.current = null;
    dataRef.current = EMPTY;
    setData(EMPTY);
    setSettings(initialPageSettings());
    setShowColorSettings(false);
  }, []);

  const updateDataRef = useRef(updateData);
  updateDataRef.current = updateData; // eslint-disable-line react-hooks/refs -- latest-value ref for the account session
  useEffect(() => registerPageData({
    commitFocusedField: () => flushSync(() => commitFocusedField()),
    reset: clearAllData,
    updateData: (change) => updateDataRef.current(change),
    requestReload,
    whenNotReading: () => driverRef.current?.whenNotReading() ?? Promise.resolve(),
  }), [clearAllData, requestReload]);

  const setters = useMemo(() => {
    const setterOf = <K extends keyof PageSettings>(key: K) => (value: PageSettings[K]) =>
      setSettings((s) => (s[key] === value ? s : { ...s, [key]: value }));
    return {
      setChartColors: setterOf('chartColors'),
      setActivePreset: setterOf('activePreset'),
      setDisplaySettings: setterOf('displaySettings'),
      setSolidBarLabel: setterOf('solidBarLabel'),
      setHatchedBarLabel: setterOf('hatchedBarLabel'),
      setFinishDateLabel: setterOf('finishDateLabel'),
      setMostLikelyLineLabel: setterOf('mostLikelyLineLabel'),
      setInProgressLabel: setterOf('inProgressLabel'),
      setShowTodayLine: setterOf('showTodayLine'),
      setTodayDateOverride: setterOf('todayDateOverride'),
      setShowFinishDateLine: setterOf('showFinishDateLine'),
      setShowMostLikelyLine: setterOf('showMostLikelyLine'),
      setShowMonths: setterOf('showMonths'),
      setPreparedBy: setterOf('preparedBy'),
      setShowPreparedBy: setterOf('showPreparedBy'),
      setExportAttribution: setterOf('exportAttribution'),
      setGlobalWorkDays: setterOf('globalWorkDays'),
    };
  }, []);

  const value: AppDataContextType = {
    data,
    setData,
    updateData,
    loading,
    reloading,
    unreachable,
    retryLoad,
    beginImport,
    loadEpoch,
    claimReload: claims === 0 ? 'none' : (refused ? 'refused' : 'waiting'),
    ...settings,
    ...setters,
    showColorSettings,
    setShowColorSettings,
    clearAllData,
  };

  return <AppDataContext value={value}>{children}</AppDataContext>;
}

export function useAppData() {
  const context = useContext(AppDataContext);
  if (context === undefined) {
    throw new Error('useAppData must be used within an AppDataProvider');
  }
  return context;
}
