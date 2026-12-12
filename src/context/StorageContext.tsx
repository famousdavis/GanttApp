// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Storage Context — provides GanttStorageService to the app
// Supports local → cloud one-way upload with existence-based dedup (v12.0).
// Cloud is the source of truth — no cloud→local download on sign-out.
// v12.3: Replaced skip/connectToCloudDirect with cancelUploadPrompt (stays in local mode).

import { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import { signOut as firebaseSignOut } from 'firebase/auth';
import type { AppData } from '../shared/types/app';
import type { GanttStorageService, StorageMode } from '../shared/types/storage';
import {
  LocalGanttStorageService,
  removeLocalProjectCopies,
} from '../shared/storage/local-gantt-storage-service';
import { FirestoreGanttStorageServiceImpl } from '../shared/storage/firestore-gantt-storage-service';
import type { CloudGanttStorageService } from '../shared/storage/firestore-gantt-storage-service';
import { auth, db, isFirebaseAvailable } from '../lib/firebase';
import { useAuth } from './AuthContext';
import { switchToCloudMode, type SwitchToCloudResult } from './storage-mode-switch';
import { sanitizeFirebaseError } from '../shared/utils/validation';
import { registerSignOutCleanup } from './signOutCleanupRegistry';
import { runAppDataReset } from './appDataResetRegistry';

const STORAGE_MODE_KEY = 'ganttapp-storage-mode';
// v16.5-migration key: set by earlier versions, never read. Removed as a
// one-time migration cleanup inside performSignOutWithCleanup step 7.
const HAS_UPLOADED_KEY_V16_5_LEGACY = 'ganttapp-has-uploaded-to-cloud';

// ToS consent keys — the SAME string literals written by AuthContext.tsx and
// src/shared/hooks/useSignInWithTosGate.ts (each defines its own copy). Cleared
// on sign-out (B-10, v0.29.7) so the next user on a shared browser is
// re-prompted; see performSignOutWithCleanup step 7.5.
const TOS_ACCEPTED_KEY = 'spert_tos_accepted_version';
const TOS_WRITE_PENDING_KEY = 'spert_tos_write_pending';

/** What a switch to the cloud did; the uploaded projects' local copies are already removed. */
export type UploadResult = Omit<SwitchToCloudResult, 'service'>;

interface StorageContextType {
  storage: GanttStorageService;
  mode: StorageMode;
  switchMode: (mode: StorageMode, inMemoryProjectCount?: number) => Promise<UploadResult | void>;
  isSwitching: boolean;
  switchError: string | null;
  /**
   * v17.3 — Surfaced from background cloud auto-save failures and from
   * onSnapshot listener errors. Set by FirestoreGanttStorageServiceImpl via
   * its onSaveResult callback (cleared on the next successful save).
   */
  saveError: string | null;
  clearSaveError: () => void;
  uploadResult: UploadResult | null;
  clearUploadResult: () => void;
  needsUploadPrompt: { projectCount: number } | null;
  confirmUploadPrompt: () => Promise<void>;
  cancelUploadPrompt: () => void;

  /**
   * v16.6 — Centralized sign-out helper. Cancels pending cloud writes,
   * clears in-memory AppData state, disposes the cloud service, resets
   * storage mode to 'local', swaps to a fresh LocalGanttStorageService,
   * then signs out of Firebase. Zero arguments (ARCH-2).
   */
  performSignOutWithCleanup: () => Promise<void>;

  /**
   * v16.6 (UX-2) — cloud→local transition prompt. When the user clicks
   * Local while signed in with in-memory cloud projects, switchMode sets
   * this instead of swapping immediately. The caller (StorageSection)
   * renders a dialog offering "Keep Local Copy" or "Discard".
   */
  needsCloudToLocalPrompt: { projectCount: number } | null;
  /**
   * v16.6 — "Keep Local Copy" handler. Takes the current AppData snapshot
   * from the caller (ARCH-1 — no snapshot registry), writes it to a new
   * LocalGanttStorageService, then disposes the cloud service and swaps.
   */
  confirmKeepLocalCopy: (currentAppData: AppData) => Promise<void>;
  /**
   * v16.6 — "Discard" handler. Disposes the cloud service and swaps to a
   * fresh LocalGanttStorageService without persisting cloud data.
   */
  confirmDiscardCloudData: () => Promise<void>;
}

const StorageContext = createContext<StorageContextType | undefined>(undefined);

export function StorageProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  // Lazy initializer ensures stable reference — prevents infinite re-render loops
  // in AppDataContext's [storage] dependency
  const [storage, setStorage] = useState<GanttStorageService>(
    () => new LocalGanttStorageService()
  );
  const [isSwitching, setIsSwitching] = useState(false);
  const [switchError, setSwitchError] = useState<string | null>(null);
  // v17.3 — surface background cloud auto-save + listener errors.
  const [saveError, setSaveError] = useState<string | null>(null);
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);
  const [needsUploadPrompt, setNeedsUploadPrompt] = useState<{ projectCount: number } | null>(null);
  // v16.6 (UX-2): cloud→local keep-or-discard prompt.
  const [needsCloudToLocalPrompt, setNeedsCloudToLocalPrompt] = useState<{ projectCount: number } | null>(null);
  const restoredRef = useRef(false);

  const clearUploadResult = useCallback(() => setUploadResult(null), []);
  const clearSaveError = useCallback(() => setSaveError(null), []);
  // Stable callback handed to FirestoreGanttStorageServiceImpl: success → null,
  // failure → sanitized message. Decoupled from React render to avoid
  // recreating the cloud service every time saveError changes.
  const handleSaveResult = useCallback((error: string | null) => {
    setSaveError(error);
  }, []);

  // Mode restoration on mount — sequenced to avoid race conditions (v12.0)
  // 1. Wait for auth to resolve
  // 2. Check stored mode
  // 3. If 'cloud': check for local projects, decide whether to prompt or connect directly
  useEffect(() => {
    if (restoredRef.current) return;
    if (authLoading) return; // Wait for auth to resolve first

    const storedMode = localStorage.getItem(STORAGE_MODE_KEY);
    if (storedMode !== 'cloud') return;
    if (!isFirebaseAvailable || !db) return;
    if (!isAuthenticated || !user) return;

    restoredRef.current = true;

    // Check if there are local projects that need uploading
    const localRaw = localStorage.getItem('ganttAppData');
    let hasLocalProjects = false;
    let localProjectCount = 0;
    if (localRaw) {
      try {
        const parsed = JSON.parse(localRaw);
        if (Array.isArray(parsed.projects) && parsed.projects.length > 0) {
          hasLocalProjects = true;
          localProjectCount = parsed.projects.length;
        }
      } catch {
        // Invalid JSON — treat as no local projects
      }
    }

    if (hasLocalProjects) {
      // Local projects exist — show upload prompt, stay on local service
      // Don't create cloud driver yet (prevents flash of cloud data)
      setNeedsUploadPrompt({ projectCount: localProjectCount }); // eslint-disable-line react-hooks/set-state-in-effect -- mount-time cloud-gate decision: defer upload prompt to user; intentional one-shot setState
    } else {
      // No local projects — connect directly to cloud.
      // Covers both "returning user" and "fresh browser" scenarios.
      // Profile writes are handled by writeUserProfile in AuthContext
      // (D2, v18.0.0) — no createUserProfile call here.
      const cloudService = new FirestoreGanttStorageServiceImpl(db, user.uid, handleSaveResult);
      setStorage(cloudService);
    }
  }, [authLoading, isAuthenticated, user, handleSaveResult]);

  // Finish a switch to the cloud once it has resolved, and so committed
  // everything it wrote: remove the uploaded projects' copies from this
  // browser (by their local ids; the skipped ones wait for the user's choice),
  // then swap. A failed removal only leaves copies in place, so it does not
  // stop the swap.
  const finishCloudSwitch = useCallback(async (result: SwitchToCloudResult): Promise<UploadResult> => {
    const { service, ...uploadResultValue } = result;
    try {
      await removeLocalProjectCopies(result.uploadedProjects.map(p => p.id));
    } catch (error) {
      console.error('Could not remove uploaded projects from this browser:', sanitizeFirebaseError(error));
    }
    localStorage.setItem(STORAGE_MODE_KEY, 'cloud');
    setSaveError(null);
    setUploadResult(uploadResultValue);
    setStorage(service);
    return uploadResultValue;
  }, []);

  // Handle user confirming the upload prompt
  const confirmUploadPrompt = useCallback(async () => {
    if (!db || !user) return;
    setNeedsUploadPrompt(null);
    setIsSwitching(true);
    setSwitchError(null);

    try {
      await finishCloudSwitch(await switchToCloudMode(db, user, handleSaveResult));
    } catch (error) {
      setSwitchError(sanitizeFirebaseError(error));
      console.error('Upload prompt confirm error:', sanitizeFirebaseError(error));
    } finally {
      setIsSwitching(false);
    }
  }, [user, handleSaveResult, finishCloudSwitch]);

  // Handle user cancelling the upload prompt — stay in local mode (v12.3)
  const cancelUploadPrompt = useCallback(() => {
    setNeedsUploadPrompt(null);
    // Revert stored mode to 'local' since we're not connecting to cloud
    localStorage.setItem(STORAGE_MODE_KEY, 'local');
  }, []);

  /**
   * v16.6 — Centralized sign-out flow. Step order is load-bearing:
   *   1. cancelPendingSaves on the cloud service (discard, don't flush).
   *   2. runAppDataReset() — clears in-memory AppData state; sets the
   *      isResettingRef flag so the save effect is suppressed during the
   *      reset + subsequent load effect.
   *   3. dispose the cloud service (unsubscribe listeners, remove
   *      beforeunload handler, clear internal state).
   *      (No step 3.5 since v0.39.2: this browser's projects and snapshots
   *      are never removed at a sign-out. See the note at that point.)
   *   4. Reset STORAGE_MODE_KEY to 'local'.
   *   5. setStorage(new LocalGanttStorageService()) — triggers the
   *      [storage] load effect in AppDataContext, which re-lowers
   *      isResettingRef when it settles.
   *   6. Clear stale transition state (isSwitching, switchError,
   *      uploadResult, needsUploadPrompt).
   *   7. Remove the v16.5 dead localStorage key as a one-time migration.
   *   7.5. Clear the ToS acceptance flags (B-10) so the next user who signs in
   *        on this browser is re-prompted to accept the Terms.
   *   8. firebaseSignOut(auth) — only async step.
   *
   * Steps 1–7.5 are synchronous. No awaits until step 8.
   */
  const performSignOutWithCleanup = useCallback(async (): Promise<void> => {
    // Step 1: cancel pending cloud writes
    if (storage.mode === 'cloud') {
      (storage as CloudGanttStorageService).cancelPendingSaves();
    }

    // Step 2: clear in-memory AppData state
    runAppDataReset();

    // Step 3: dispose cloud service if active
    if (storage.mode === 'cloud') {
      (storage as CloudGanttStorageService).dispose();
    }

    // No step 3.5 (removed in v0.39.2): a sign-out never removes this
    // browser's projects or snapshots. A page using the cloud never writes them,
    // so whatever is there is this browser's own: copies the person chose to
    // keep after an upload, and projects another GanttApp tab saved. Removing
    // them at every null auth callback (another tab's sign-out, a revoked
    // session) lost that work. What stays is shown at once, signed out, to
    // whoever uses this browser next; only moving it into an account is a
    // question they must confirm.

    // Step 4: reset storage mode key
    localStorage.setItem(STORAGE_MODE_KEY, 'local');

    // Step 5: swap to a fresh local service
    setStorage(new LocalGanttStorageService());

    // Step 6: clear stale transition state
    setIsSwitching(false);
    setSwitchError(null);
    setSaveError(null);
    setUploadResult(null);
    setNeedsUploadPrompt(null);

    // Step 7: remove v16.5 dead key (one-time migration cleanup for users
    // upgrading from a version that wrote but never read this flag).
    localStorage.removeItem(HAS_UPLOADED_KEY_V16_5_LEGACY);

    // Step 7.5 (B-10, v0.29.7): clear the Terms-of-Service acceptance flags so
    // the next person to sign in on this browser is prompted to accept the
    // Terms, rather than being let through on the previous user's acceptance.
    // Unconditional (both storage modes): the ToS gate runs on every sign-in.
    // Mirrors SPERT AHP, which clears its consent flag on every sign-out.
    localStorage.removeItem(TOS_ACCEPTED_KEY);
    localStorage.removeItem(TOS_WRITE_PENDING_KEY);

    // Step 8: Firebase sign-out
    if (auth) {
      await firebaseSignOut(auth);
    }
  }, [storage]);

  // Register the cleanup helper with the module-level registry so
  // AuthContext's ToS-failure path can invoke it without violating
  // the AuthProvider → StorageProvider ordering constraint.
  useEffect(() => {
    const deregister = registerSignOutCleanup(performSignOutWithCleanup);
    return deregister;
  }, [performSignOutWithCleanup]);

  const switchMode = useCallback(async (
    newMode: StorageMode,
    inMemoryProjectCount?: number
  ): Promise<UploadResult | void> => {
    setIsSwitching(true);
    setSwitchError(null);

    try {
      if (newMode === 'cloud') {
        if (!isFirebaseAvailable || !db) {
          throw new Error('Firebase is not configured. Cloud features are unavailable.');
        }
        if (!user) {
          throw new Error('You must sign in before switching to cloud storage.');
        }

        return await finishCloudSwitch(await switchToCloudMode(db, user, handleSaveResult));

      } else {
        // v16.6 (UX-2): cloud → local with in-memory projects → prompt.
        // Don't dispose the cloud service yet — the Keep-Local-Copy branch
        // needs it alive so it can call cancelPendingSaves + dispose AFTER
        // the snapshot is written to localStorage.
        if (storage.mode === 'cloud' && (inMemoryProjectCount ?? 0) > 0) {
          setNeedsCloudToLocalPrompt({ projectCount: inMemoryProjectCount as number });
          setIsSwitching(false);
          return;
        }

        // No projects to preserve (or already local). Use sign-out-style
        // cleanup semantics: cancel pending (v16.6) instead of flushing.
        if (storage.mode === 'cloud') {
          const cloudService = storage as CloudGanttStorageService;
          cloudService.cancelPendingSaves();
          cloudService.dispose();
          // Clear in-memory data, as sign-out, Keep and Discard do. Otherwise
          // the cloud session's settings, export attribution included, are
          // saved into this browser's storage.
          runAppDataReset();
        }

        // Create new local service (loads whatever is already in localStorage)
        const localService = new LocalGanttStorageService();
        localStorage.setItem(STORAGE_MODE_KEY, 'local');
        setSaveError(null);
        setStorage(localService);
      }
    } catch (error) {
      setSwitchError(sanitizeFirebaseError(error));
      console.error('Mode switch error:', sanitizeFirebaseError(error));
    } finally {
      setIsSwitching(false);
    }
  }, [storage, user, handleSaveResult, finishCloudSwitch]);

  // v16.6 (UX-2): Keep a local copy of in-memory cloud projects, then swap.
  // currentAppData is passed by the caller (SettingsTab/StorageSection via
  // useAppData()) — no snapshot registry (ARCH-1).
  const confirmKeepLocalCopy = useCallback(async (currentAppData: AppData): Promise<void> => {
    const cloudService = storage as CloudGanttStorageService;

    // Step 1: write the current cloud snapshot to a fresh local service.
    // Do this BEFORE cancel/dispose so we never lose the projects to an
    // error-path short-circuit.
    //
    // v0.22.2 (S3 Option A): strip the cloud-user `owner` UID from each
    // project record before persisting. The UID is meaningful only in
    // cloud mode (gates Share-button visibility, ownership-check guards);
    // in local mode it has no behavioral role, and persisting it would
    // leak the cloud user's Firebase identity into localStorage where a
    // subsequent browser user could read it after sign-out. The Project
    // model marks `owner` as optional so omitting it is type-safe.
    const sanitizedAppData: AppData = {
      ...currentAppData,
      projects: currentAppData.projects.map(({ owner: _owner, ...rest }) => rest),
    };
    const localService = new LocalGanttStorageService();
    await localService.saveAppData(sanitizedAppData);

    // Step 2: cancel pending cloud writes (consistent with sign-out semantics).
    if (storage.mode === 'cloud') {
      cloudService.cancelPendingSaves();
    }

    // Step 3: dispose the cloud service.
    if (storage.mode === 'cloud') {
      cloudService.dispose();
    }

    // Step 4: clear in-memory state (save effect suppressed via isResettingRef).
    runAppDataReset();

    // Step 5: swap to the already-populated local service. The [storage]
    // load effect will read the just-written localStorage data back into
    // AppDataContext state. A cloud sync error belongs to the cloud session.
    setSaveError(null);
    setStorage(localService);

    // Step 6: persist mode + clear transition state.
    localStorage.setItem(STORAGE_MODE_KEY, 'local');
    setNeedsCloudToLocalPrompt(null);
    setIsSwitching(false);
  }, [storage]);

  // v16.6 (UX-2): Discard in-memory cloud data. Does not write to
  // localStorage. The new local service loads whatever is already on disk
  // (possibly stale pre-cloud data, possibly empty).
  const confirmDiscardCloudData = useCallback(async (): Promise<void> => {
    const cloudService = storage as CloudGanttStorageService;

    if (storage.mode === 'cloud') {
      cloudService.cancelPendingSaves();
      cloudService.dispose();
    }

    runAppDataReset();
    setSaveError(null);
    setStorage(new LocalGanttStorageService());
    localStorage.setItem(STORAGE_MODE_KEY, 'local');
    setNeedsCloudToLocalPrompt(null);
    setIsSwitching(false);
  }, [storage]);

  return (
    <StorageContext value={{
      storage,
      mode: storage.mode,
      switchMode,
      isSwitching,
      switchError,
      saveError,
      clearSaveError,
      uploadResult,
      clearUploadResult,
      needsUploadPrompt,
      confirmUploadPrompt,
      cancelUploadPrompt,
      performSignOutWithCleanup,
      needsCloudToLocalPrompt,
      confirmKeepLocalCopy,
      confirmDiscardCloudData,
    }}>
      {children}
    </StorageContext>
  );
}

export function useStorage(): StorageContextType {
  const ctx = useContext(StorageContext);
  if (!ctx) throw new Error('useStorage must be used within StorageProvider');
  return ctx;
}
