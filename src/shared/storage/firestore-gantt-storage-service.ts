// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// FirestoreGanttStorageService — cloud mode implementation of GanttStorageService.
// Manages lifecycle (debouncing, disposal, beforeunload) and delegates to:
//   - firestore-save-executor.ts — 2-phase batch commit with diff-based saves
//   - firestore-sharing.ts — project sharing, member management, user profiles

import type { GanttStorageService, StorageMode } from '../types/storage';
import type { AppData } from '../types/app';
import type { Snapshot } from '../types/snapshots';
import type { Project, ProjectPref, Release } from '../types/models';
import type {
  FirestoreProjectMeta,
  FirestoreRelease,
  FirestoreSnapshot,
  FirestoreUserSettings,
  PendingInvite,
  ProjectRole,
} from '../types/firestore';
import type { Firestore, QueryDocumentSnapshot, QuerySnapshot } from 'firebase/firestore';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  writeBatch,
  query,
  where,
  onSnapshot,
} from 'firebase/firestore';
import {
  snapshotToFirestore,
  firestoreToProject,
  firestoreReleasesToFlat,
  userSettingsToAppData,
  firestoreSnapshotToFlat,
} from '../utils/firestore-converters';
import { sanitizeFirebaseError } from '../utils/validation';
import { cloudOrder, type CloudSetAsideReport } from '../utils/cloud-load-guards';
import { noteCloudSetAside, clearCloudSetAsideNotices } from './cloud-load-notices';
import { executeFirestoreSave, type ViewerSkip } from './firestore-save-executor';
import { unsentChangesOf, type UnsentChanges } from './unsent-changes';
import { unsentReleaseIds } from './unsent-release-changes';
import {
  removeCollaborator as removeCollaboratorFn,
  leaveProject as leaveProjectFn,
  getProjectMembers as getProjectMembersFn,
  listPendingInvites as listPendingInvitesFn,
} from './firestore-sharing';
import { getRevokeInvite, getResendInvite, auth } from '../../lib/firebase';
import { MAX_SNAPSHOTS_TOTAL, MAX_SNAPSHOTS_PER_PROJECT } from './snapshot-limits';
import { CloudDataNotLoadedError, SessionEndedError } from './cloud-data-not-loaded';
import { ProjectNotSavedError, VIEWER_CHANGE_NOT_SAVED_MESSAGE } from './cloud-not-saved';
import { SnapshotsNotLoadedError } from './snapshots-not-loaded';

const DEBOUNCE_MS = 200; // v0.27.0 (Pass 3, D1): reduced from 500ms

// A save that failed for a reason that passes (offline, a timeout, a
// transaction that kept meeting other writes) is tried again by itself: after
// RETRY_FIRST_MS, doubling each time to RETRY_MAX_MS, and at once when the
// browser says it is back online. Its data stays queued meanwhile, and a newer
// edit replaces it, so nothing is lost while the tab is open.
const RETRY_FIRST_MS = 2_000;
const RETRY_MAX_MS = 30_000;
const RETRYABLE_CODES = new Set([
  'unavailable', 'deadline-exceeded', 'aborted', 'resource-exhausted', 'internal', 'unknown', 'cancelled',
]);

/** A save failure that passes by itself. A refusal by the rules does not, and is not retried on a timer. */
export function isRetryableSaveError(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' && RETRYABLE_CODES.has(code);
}

type ReleaseCallback = (releases: Release[], snapshot: QuerySnapshot) => void;

/** A project a move created, as the move wrote it. */
export interface MovedProject {
  project: Project;
  releases: Release[];
  pref?: ProjectPref;
}

/** The account as the last applied load read it, for telling which of this browser's projects it already holds. */
export interface AccountRows {
  data: AppData;
  /** Projects read with a write of this page's own not yet confirmed by the server: no evidence the account has them. */
  unconfirmed: Set<string>;
}

/** A save between its capture and its settlement. */
interface InFlightSave {
  data: AppData;
  /** The projects the listener's error path pruned while this save was in flight (D). */
  pruned: Set<string>;
  /** The projects its phase 1 created, once that commit succeeded (G1b). */
  created: Project[];
  /** v0.39.3: the load it was diffed against (`loads` when it was captured). */
  load: number;
  settled: Promise<void>;
}

/** A listener asked for on a project the baseline does not hold yet (B). */
interface DeferredListener {
  projectId: string;
  callback: ReleaseCallback;
  /** Stops the listener once it has started. */
  stop: (() => void) | null;
}

/**
 * `state` with these projects added, as phase 1 created them, when it does
 * not hold them already. Their releases are not added: phase 1 writes none.
 */
function withCreatedProjects(state: AppData, created: Project[]): AppData {
  const held = new Set(state.projects.map(p => p.id));
  const added = created.filter(p => !held.has(p.id));
  return added.length === 0 ? state : { ...state, projects: [...state.projects, ...added] };
}

/** `data` without these projects and their releases. */
function withoutProjects(data: AppData, projectIds: Set<string>): AppData {
  if (projectIds.size === 0) return data;
  return {
    ...data,
    projects: data.projects.filter(p => !projectIds.has(p.id)),
    releases: data.releases.filter(r => !projectIds.has(r.projectId)),
  };
}

/** `data` with a moved project, its releases and its colour and archive added at the end, unless it has them. */
export function withMovedProject(data: AppData, { project, releases, pref }: MovedProject): AppData {
  if (data.projects.some(p => p.id === project.id)) return data;
  const projectPrefs = pref && !data.projectPrefs?.[project.id]
    ? { ...data.projectPrefs, [project.id]: pref } : data.projectPrefs;
  return {
    ...data,
    projects: [...data.projects, project],
    releases: [...data.releases, ...releases],
    ...(projectPrefs && { projectPrefs }),
  };
}

/** One read of the account. */
interface CloudRead {
  data: AppData;
  unconfirmed: Set<string>;
  nextOrder: number;
}

const isUnconfirmed = (d: { metadata?: { hasPendingWrites?: boolean } }): boolean => !!d.metadata?.hasPendingWrites;

function requireServer(snap: { metadata?: { fromCache?: boolean } }): void {
  if (snap.metadata?.fromCache) throw Object.assign(new Error('Answered from the cache.'), { code: 'unavailable' });
}

/** `work`'s value, or undefined once `ms` have passed. */
async function withBound<T>(work: Promise<T>, ms: number): Promise<T | undefined> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const bound = new Promise<undefined>((resolve) => { timer = setTimeout(() => resolve(undefined), ms); });
  try {
    return await Promise.race([work, bound]);
  } finally {
    clearTimeout(timer);
  }
}

export interface CloudGanttStorageService extends GanttStorageService {
  subscribeToProject(
    projectId: string,
    callback: (releases: Release[], snapshot: QuerySnapshot) => void
  ): () => void;
  /** Renamed from removeProjectMember in v18.0.0 (D3). */
  removeCollaborator(projectId: string, targetUid: string): Promise<void>;
  /**
   * v0.38.3 (A-01): the signed-in member leaves a project shared with them.
   * Holds this service's saves while it writes; on success the project leaves
   * every cache here and `ganttapp:project-revoked` evicts it from the screen,
   * with no cloud delete. A refusal rejects and changes nothing.
   */
  leaveProject(projectId: string): Promise<void>;
  getProjectMembers(projectId: string): Promise<{ uid: string; role: ProjectRole; email?: string }[]>;
  /** Bulk invitation pending-list query — see firestore-sharing.listPendingInvites. */
  listPendingInvites(projectId: string): Promise<PendingInvite[]>;
  /** Revoke a pending invitation by token. Owner-only enforced server-side. */
  revokeInvite(tokenId: string): Promise<void>;
  /** Resend an invitation email. Subject to per-invite send-count cap (5). */
  resendInvite(tokenId: string): Promise<void>;
  flushPendingWrites(): Promise<void>;
  /**
   * Resolves true once nothing is queued or in flight and no move or Leave
   * runs, with no time limit; false when the service is disposed. Judged from
   * those, never from the timers. A queue that nothing will send (refused with
   * a code that is never retried) is sent again once; refused again, it waits
   * for the person's next change, and `onRefused(true)` says so.
   */
  whenSettled?(onRefused?: (refused: boolean) => void): Promise<boolean>;
  /** Sends what is queued and waits for every save in flight, for at most `boundMs`. */
  flush(boundMs: number): Promise<void>;
  /** Whether anything the page holds has not reached the account. */
  hasUnsent(): boolean;
  /** What that is: whole projects, and whether anything else (settings, a deletion, an order) is unsent. */
  unsentChanges(): UnsentChanges;
  /** What the page shows while a reload reads: sent at a close or a flush. Null when the hold ends. */
  stageHeld(data: AppData | null): void;
  /** Run at a page close, before anything is sent: commits a focused field's draft. */
  setUnloadCommit(commit: (() => void) | null): void;
  /** Calls `cb` each time a save lands, until the function returned is called. */
  onSaveLanded(cb: () => void): () => void;
  /** Calls `cb` once, when the server next answers a listen on this person's settings document. */
  onServerReachable(cb: () => void): () => void;
  /** Before a move writes anything: sends the queue, holds every save, and waits for those in flight. */
  beginMove(boundMs: number): Promise<void>;
  /** A project the move has completely written joins what saves are compared with, protected until the page has it. */
  endMove(moved: MovedProject): void;
  /** Once per beginMove, in the caller's `finally`: saves resume. */
  finishMove(): void;
  /** The page has applied this load: protection from a move ends. */
  noteApplied(loaded: AppData): void;
  /** The account as the last load read it. Null before one. */
  accountRows(): AccountRows | null;
  /** The next position at the end of the account's project list. */
  takeNextOrder(): number;
  /** `data` without the projects evicted here. */
  withoutGone(data: AppData): AppData;
  /** Adds snapshots, and changes no other. */
  addSnapshots(snapshots: Snapshot[]): Promise<void>;
  /**
   * Cancel pending debounced save without executing. Pending edits discarded.
   * Used by sign-out and cloud→local switch when we want to abandon in-flight
   * writes rather than commit them with about-to-be-revoked credentials.
   */
  cancelPendingSaves(): void;
  dispose(): void;
  setAsideLoad(loaded: AppData): void;
}

export class FirestoreGanttStorageServiceImpl implements CloudGanttStorageService {
  readonly mode: StorageMode = 'cloud';
  private db: Firestore;
  private uid: string;
  // What the cloud held at the last load or save; each save is a diff
  // against it. Null until a load succeeds, and nothing is written while it
  // is: a diff against nothing writes every project as new (a full set() with
  // only this user as a member) and every setting over the stored ones.
  private lastSavedState: AppData | null = null;
  // The latest load's result as returned, and the baseline (and the
  // listeners' last deliveries) it replaced, so that a load AppDataContext
  // does not apply can be set aside.
  private lastLoad: {
    returned: AppData;
    previous: AppData | null;
    previousDelivered: Map<string, Release[]>;
  } | null = null;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingData: AppData | null = null;
  private unsubscribers: (() => void)[] = [];
  private beforeUnloadHandler: (() => void) | null = null;
  private pageHideHandler: (() => void) | null = null; // v0.27.0 (Pass 3, D2)
  private onlineHandler: (() => void) | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private retryAttempts = 0;
  private disposed = false;
  private onSaveResult?: (error: string | null) => void;
  // Every save between its capture and its settlement. Two can be in flight
  // at once: executeSave does not serialise. The snapshot wait (S), the
  // revoke filter (D) and the unsent-changes guard (H) all read it.
  private inFlight = new Set<InFlightSave>();
  // B: listeners asked for on projects the baseline does not hold yet.
  private deferred = new Set<DeferredListener>();
  // H: per project, the releases of the last snapshot its listener delivered
  // with no pending writes.
  private lastDelivered = new Map<string, Release[]>();
  // v0.38.3 (A-01): projects with a Leave in flight. No save runs while any
  // leave is in flight: its data waits, queued, and goes when the leave settles.
  private leaving = new Set<string>();
  // v0.38.3 (A-01): projects evicted here, by a Leave or a revoke. Every save
  // leaves them out until a load brings them back (the owner added this user
  // again). Between the eviction and React applying the revoke event, the
  // screen's data still holds the project while the baseline does not, so a
  // save of it would otherwise write it as new.
  // v0.40.0: the value is the number of loads begun by then. A load that began
  // before the eviction may still hold the project: it is left out of that
  // load's result and the mark stays (see loadAppData).
  private gone = new Map<string, number>();
  private loadsBegun = 0;
  // v0.39.3: the number of loads adopted. A save whose answer arrives after a
  // later load was adopted does not install its data as the baseline: that
  // data was read from the screen before the load, so a project the load
  // brought (a shared project) would look new to every later save, and the
  // rules would refuse them all.
  private loads = 0;
  // v0.40.0: moves in progress. While any is, every save is held.
  private moving = 0;
  // Projects a move created, until the page's data carries them or a load is
  // applied: every save whose data lacks one gets it back, because a save from
  // a screen that does not show it yet would delete it.
  private added = new Map<string, MovedProject>();
  // The stuck queue has been sent again once (see whenSettled).
  private resent = false;
  private settleWaiters = new Set<() => void>();
  private heldData: AppData | null = null;
  private unloadCommit: (() => void) | null = null;
  private landedListeners = new Set<() => void>();
  private rows: AccountRows | null = null;
  private nextOrder = 0;
  private endSession: () => void = () => {};
  private readonly ended = new Promise<void>((resolve) => { this.endSession = resolve; });

  constructor(
    db: Firestore,
    uid: string,
    onSaveResult?: (error: string | null) => void
  ) {
    this.db = db;
    this.uid = uid;
    this.onSaveResult = onSaveResult;

    // v0.27.0 (Pass 3, D2): register BOTH beforeunload and pagehide with
    // distinct function references so removeEventListener targets each
    // independently. Both handlers are idempotent: whichever fires first
    // clears pendingData; the second finds it null and returns.
    // pagehide also fires on bfcache entry (event.persisted === true), so
    // pending edits are committed before mobile-safari suspends the tab.
    // Known limitations:
    //   - onSnapshot listeners may not resume after bfcache restoration.
    //   - executeSave is fire-and-forget; a fast mobile OS kill can interrupt.
    this.beforeUnloadHandler = () => this.sendAtClose();
    this.pageHideHandler = () => this.sendAtClose();
    // Back online: a queued save waiting for its retry goes now.
    this.onlineHandler = () => {
      if (!this.pendingData || !this.retryTimer) return;
      this.clearRetry();
      this.executeSave().catch(() => {});
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', this.beforeUnloadHandler);
      window.addEventListener('pagehide', this.pageHideHandler);
      window.addEventListener('online', this.onlineHandler);
    }
  }

  // --- GanttStorageService interface ---

  async loadAppData(): Promise<AppData | null> {
    // Saving is refused until a load succeeds; the page shows that it could
    // not reach the account. A failed reload after a good load changes nothing:
    // saves continue against that load.
    this.loadsBegun += 1;
    const began = this.loadsBegun;
    try {
      const read = await this.readCloudAppData();
      if (!read || this.disposed) return null;
      const evictedSince = new Set<string>();
      this.gone.forEach((at, id) => { if (at >= began) evictedSince.add(id); });
      const appData = withoutProjects(read.data, evictedSince);
      this.adopt(appData, read.unconfirmed, read.nextOrder);
      return appData;
    } catch (error) {
      console.error('Failed to load cloud data:', sanitizeFirebaseError(error));
      return null;
    }
  }

  /**
   * What loadAppData returns, read without adopting it: the data saves are
   * compared with, the load that may be set aside and the failed-load report
   * stay as they are.
   */
  async readAppData(): Promise<AppData | null> {
    try {
      return (await this.readCloudAppData())?.data ?? null;
    } catch (error) {
      console.error('Failed to read cloud data:', sanitizeFirebaseError(error));
      return null;
    }
  }

  /**
   * AppDataContext did not apply this load (see GanttStorageService), so put
   * back the baseline from before it. Only the latest load can be set aside:
   * once a newer load or a save has replaced it, it is no longer the baseline.
   * With nothing to put back (a first load), saving stays refused.
   */
  setAsideLoad(loaded: AppData): void {
    if (!this.lastLoad || this.lastLoad.returned !== loaded) return;
    this.lastSavedState = this.lastLoad.previous;
    this.lastDelivered = this.lastLoad.previousDelivered;
    this.lastLoad = null;
  }

  canWrite(): boolean {
    return !this.disposed && this.lastSavedState !== null;
  }

  async saveAppData(data: AppData): Promise<void> {
    // Refused, silently, until a load has succeeded (see lastSavedState).
    if (!this.canWrite()) return;
    this.pendingData = data;
    this.resent = false;
    // The page's data carries these now, so they need no protection.
    data.projects.forEach(p => this.added.delete(p.id));
    // A project gone from the screen has no listener to compare with.
    this.lastDelivered.forEach((_releases, projectId) => {
      if (!data.projects.some(p => p.id === projectId)) this.lastDelivered.delete(projectId);
    });

    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }
    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null;
      this.executeSave();
    }, DEBOUNCE_MS);
    this.notifySettle();
  }

  /** Immediate save — bypasses debounce for structural mutations. */
  async saveAppDataImmediate(data: AppData): Promise<void> {
    if (!this.canWrite()) return;
    this.pendingData = data;
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    await this.executeSave();
  }

  async loadSnapshots(): Promise<Snapshot[]> {
    try {
      const allSnapshots: Snapshot[] = [];

      const memberDocs = await this.listMemberProjects();
      // v0.27.0 (Pass 6, I1a): bail if user changed during the listing await.
      if (auth?.currentUser?.uid !== this.uid) return [];
      for (const projectDoc of memberDocs) {
        const snapshotsSnap = await getDocs(
          collection(this.db, `ganttapp_projects/${projectDoc.id}/snapshots`)
        );
        // v0.27.0 (Pass 6, I1a): bail mid-loop if user changed.
        if (auth?.currentUser?.uid !== this.uid) return [];
        for (const snapDoc of snapshotsSnap.docs) {
          // v0.29.10: a snapshot the converter cannot read is left out, and
          // the others still load.
          const snapshot = firestoreSnapshotToFlat(
            snapDoc.id, projectDoc.id, snapDoc.data() as FirestoreSnapshot, this.reportSetAside
          );
          if (snapshot) allSnapshots.push(snapshot);
        }
      }

      return allSnapshots;
    } catch (error) {
      console.error('Failed to load cloud snapshots:', sanitizeFirebaseError(error));
      return [];
    }
  }

  /**
   * Every snapshot of every project this user is a member of, each read from
   * the server, for an action that then replaces them all: saveSnapshots
   * deletes every snapshot it is not given. Rejects with
   * SnapshotsNotLoadedError, and never returns part of the list, when a read
   * fails (a document the converter cannot read included), when the member
   * list or a project's snapshots are answered from the cache (offline, the
   * SDK answers getDocs from it with no error), or when the signed-in user
   * changes during the reads. loadSnapshots returns [] for the first and last
   * of these, and the cached list for the second.
   */
  async loadSnapshotsStrict(): Promise<Snapshot[]> {
    try {
      const allSnapshots: Snapshot[] = [];
      const memberDocs = await this.listMemberProjects(true);
      if (auth?.currentUser?.uid !== this.uid) throw new SnapshotsNotLoadedError();
      for (const projectDoc of memberDocs) {
        const snapshotsSnap = await getDocs(
          collection(this.db, `ganttapp_projects/${projectDoc.id}/snapshots`)
        );
        if (snapshotsSnap.metadata?.fromCache) throw new SnapshotsNotLoadedError();
        if (auth?.currentUser?.uid !== this.uid) throw new SnapshotsNotLoadedError();
        for (const snapDoc of snapshotsSnap.docs) {
          const snapshot = firestoreSnapshotToFlat(
            snapDoc.id, projectDoc.id, snapDoc.data() as FirestoreSnapshot, this.reportSetAside
          );
          // v0.29.10: a snapshot the converter cannot read is one this list
          // cannot leave out, since saveSnapshots deletes what it is not given.
          if (!snapshot) throw new SnapshotsNotLoadedError();
          allSnapshots.push(snapshot);
        }
      }
      return allSnapshots;
    } catch (error) {
      console.error('Failed to load cloud snapshots:', sanitizeFirebaseError(error));
      throw new SnapshotsNotLoadedError();
    }
  }

  async saveSnapshots(snapshots: Snapshot[]): Promise<void> {
    this.refuseUntilLoaded();
    const byProject = new Map<string, Snapshot[]>();
    for (const snap of snapshots) {
      const group = byProject.get(snap.projectId) ?? [];
      group.push(snap);
      byProject.set(snap.projectId, group);
    }
    // The projects it writes under, not the member projects it clears.
    await this.waitForFirstSaves(snapshots.map(s => s.projectId));

    const batch = writeBatch(this.db);

    const memberDocs = await this.listMemberProjects();
    for (const projectDoc of memberDocs) {
      const existingSnaps = await getDocs(
        collection(this.db, `ganttapp_projects/${projectDoc.id}/snapshots`)
      );
      for (const existing of existingSnaps.docs) {
        batch.delete(existing.ref);
      }
    }

    byProject.forEach((projectSnapshots, projectId) => {
      for (const snap of projectSnapshots) {
        const ref = doc(this.db, `ganttapp_projects/${projectId}/snapshots/${snap.id}`);
        batch.set(ref, snapshotToFirestore(snap));
      }
    });

    await this.untilEnded(batch.commit());
  }

  async addSnapshots(snapshots: Snapshot[]): Promise<void> {
    this.refuseUntilLoaded();
    if (snapshots.length === 0) return;
    await this.waitForFirstSaves(snapshots.map(s => s.projectId));
    const batch = writeBatch(this.db);
    snapshots.forEach(s => batch.set(doc(this.db, `ganttapp_projects/${s.projectId}/snapshots/${s.id}`), snapshotToFirestore(s)));
    await this.untilEnded(batch.commit());
  }

  async addSnapshot(snapshot: Snapshot): Promise<Snapshot[] | null> {
    this.refuseUntilLoaded();
    await this.waitForFirstSaves([snapshot.projectId]);
    const all = await this.loadSnapshots();
    if (all.length >= MAX_SNAPSHOTS_TOTAL) return null;

    const projectCount = all.filter(s => s.projectId === snapshot.projectId).length;
    if (projectCount >= MAX_SNAPSHOTS_PER_PROJECT) return null;

    const ref = doc(this.db, `ganttapp_projects/${snapshot.projectId}/snapshots/${snapshot.id}`);
    await this.untilEnded(setDoc(ref, snapshotToFirestore(snapshot)));

    all.push(snapshot);
    return all;
  }

  async deleteSnapshot(snapshotId: string): Promise<Snapshot[]> {
    this.refuseUntilLoaded();
    const all = await this.loadSnapshots();
    const toDelete = all.find(s => s.id === snapshotId);
    if (toDelete) {
      await this.untilEnded(deleteDoc(
        doc(this.db, `ganttapp_projects/${toDelete.projectId}/snapshots/${snapshotId}`)
      ));
    }
    return all.filter(s => s.id !== snapshotId);
  }

  async deleteSnapshotsForProject(projectId: string): Promise<Snapshot[]> {
    this.refuseUntilLoaded();
    const all = await this.loadSnapshots();
    const toDelete = all.filter(s => s.projectId === projectId);
    const batch = writeBatch(this.db);
    for (const snap of toDelete) {
      batch.delete(doc(this.db, `ganttapp_projects/${projectId}/snapshots/${snap.id}`));
    }
    await this.untilEnded(batch.commit());
    return all.filter(s => s.projectId !== projectId);
  }

  // --- Cloud-specific methods (delegated) ---

  /**
   * B: a listener opens only on a project the baseline holds. A listen on a
   * project the cloud does not hold yet (added, copied or imported here) is
   * refused, because the rules read its document, and the refusal evicts it.
   * So it waits for the save that writes the project: it starts once that
   * whole save is acknowledged (not at phase 1, which could show the project
   * before its releases). A save that is dropped or fails starts nothing. The
   * unsubscribe returned cancels the wait, and stops the listener if it started.
   */
  subscribeToProject(projectId: string, callback: ReleaseCallback): () => void {
    if (this.holdsInBaseline(projectId)) return this.openListener(projectId, callback);
    const deferral: DeferredListener = { projectId, callback, stop: null };
    this.deferred.add(deferral);
    return () => {
      this.deferred.delete(deferral);
      deferral.stop?.();
    };
  }

  private openListener(projectId: string, callback: ReleaseCallback): () => void {
    const releasesRef = collection(this.db, `ganttapp_projects/${projectId}/releases`);
    const q = query(releasesRef);

    let unsubscribe: () => void = () => {};

    unsubscribe = onSnapshot(
      q,
      (querySnapshot) => {
        // v0.27.0 (Pass 6, I1a): uid guard. Discard if the authenticated user
        // has changed since this subscription was set up — e.g., token expired
        // and a different user signed in before dispose() could run. Also fires
        // briefly during user-initiated sign-out (auth.currentUser is cleared
        // before dispose). Acceptable: dispose() cancels subscriptions before
        // firebaseSignOut in performSignOutWithCleanup.
        if (auth?.currentUser?.uid !== this.uid) return;
        const entries = querySnapshot.docs.map(d => ({
          id: d.id,
          data: d.data() as FirestoreRelease,
        }));
        const releases = firestoreReleasesToFlat(projectId, entries, this.reportSetAside);
        // H (R46): while this browser holds release changes for the project
        // that it has not sent (in the pending save, or in a save in flight
        // until it settles), delivering would replace them on screen, and the
        // save that follows would undo them in the cloud. The snapshot is
        // dropped: a change it carries to the project's other releases shows
        // at the next snapshot, and this user's save overwrites a change to
        // the same release.
        if (this.holdsUnsentReleaseChanges(projectId)) return;
        if (!querySnapshot.metadata?.hasPendingWrites) this.lastDelivered.set(projectId, releases);
        callback(releases, querySnapshot);
      },
      (error) => {
        const message = sanitizeFirebaseError(error);
        // v0.38.3 (A-01): a denial for a project this user is leaving, or has
        // left, is the leave taking effect, and may arrive before the leave's
        // own write resolves. It is not an error to show: tear the listener
        // down and evict (again, harmlessly, when the leave already has).
        const deniedCode = (error as { code?: string }).code;
        if (deniedCode === 'permission-denied' && (this.leaving.has(projectId) || this.gone.has(projectId))) {
          unsubscribe();
          this.unsubscribers = this.unsubscribers.filter(u => u !== unsubscribe);
          this.evict(projectId);
          return;
        }
        console.error('Project subscription error:', message);
        // Surface the error through the same channel as auto-save failures.
        this.report(message);
        // v0.22.2 (S9): on permission-denied, the listener has been
        // permanently rejected (e.g., the owner just removed this user
        // from the project). Tear down the subscription and remove our
        // entry from the unsubscribers list so dispose() doesn't run a
        // dead handle.
        //
        // v0.28.25: per the SDK's onSnapshot contract, no further callbacks
        // follow onError, so whatever the code this listener is finished.
        // Nothing here re-subscribes it, deliberately: any re-subscribe
        // would need a code filter and a backoff. For any code other than
        // permission-denied, the log and onSaveResult above are all that
        // happens; AppDataContext re-creates listeners only when its
        // subscription effect re-runs. In emulator tests (@firebase/firestore
        // 4.14.0 via firebase 12.12.1; Node, and one Chromium run per failure
        // mode), no dropped, stalled or dead connection reached an error
        // callback registered this way. In Node the SDK retried dropped
        // connections itself; in the browser its WebChannel transport
        // re-opened the channel; and the listener caught up afterwards
        // without the app's help, except in Node, where a connection that
        // died without closing stayed silent until the client next wrote.
        const code = (error as { code?: string }).code;
        if (code === 'permission-denied') {
          unsubscribe();
          this.unsubscribers = this.unsubscribers.filter(u => u !== unsubscribe);
          this.evict(projectId);
        }
      }
    );

    this.unsubscribers.push(unsubscribe);
    return unsubscribe;
  }

  async removeCollaborator(projectId: string, targetUid: string): Promise<void> {
    return removeCollaboratorFn(this.db, this.uid, projectId, targetUid);
  }

  async leaveProject(projectId: string): Promise<void> {
    if (this.disposed) throw new Error('This cloud session has ended.');
    // Before the write: hold every save, and let any save already in flight
    // settle, so nothing reaches the server for this project after the Leave
    // (the rules would refuse it, and the whole save with it).
    this.leaving.add(projectId);
    this.holdSaves();
    let left = false;
    try {
      await Promise.all(Array.from(this.inFlight, save => save.settled));
      await leaveProjectFn(this.db, this.uid, projectId);
      left = true;
    } finally {
      this.leaving.delete(projectId);
      // After it: the project leaves every cache here and the screen, as a
      // revoke does, with no cloud delete; the held save, without it, goes.
      // Refused: the held save goes as it was, and nothing else changed.
      if (left) this.evict(projectId);
      this.releaseSaves();
      this.notifySettle();
    }
  }

  async getProjectMembers(projectId: string): Promise<{ uid: string; role: ProjectRole; email?: string }[]> {
    return getProjectMembersFn(this.db, projectId);
  }

  async listPendingInvites(projectId: string): Promise<PendingInvite[]> {
    return listPendingInvitesFn(this.db, this.uid, projectId);
  }

  async revokeInvite(tokenId: string): Promise<void> {
    const callable = getRevokeInvite();
    if (!callable) throw new Error('Cloud invitations not configured.');
    await callable({ tokenId });
  }

  async resendInvite(tokenId: string): Promise<void> {
    const callable = getResendInvite();
    if (!callable) throw new Error('Cloud invitations not configured.');
    await callable({ tokenId });
  }

  // --- Lifecycle ---

  async flushPendingWrites(): Promise<void> {
    this.takeHeld();
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    if (this.pendingData) {
      await this.executeSave();
    }
  }

  async flush(boundMs: number): Promise<void> {
    const sent = this.flushPendingWrites().then(() => this.savesSettled()).catch(() => {});
    await withBound(Promise.race([sent, this.ended]), boundMs);
  }

  async whenSettled(onRefused?: (refused: boolean) => void): Promise<boolean> {
    while (!this.disposed) {
      if (!this.pendingData && this.inFlight.size === 0 && this.moving === 0 && this.leaving.size === 0) return true;
      const stuck = !!this.pendingData && !this.debounceTimer && !this.retryTimer
        && this.inFlight.size === 0 && this.moving === 0 && this.leaving.size === 0;
      if (stuck && !this.resent) {
        this.resent = true;
        void this.executeSave();
        continue;
      }
      onRefused?.(stuck);
      await new Promise<void>((resolve) => { this.settleWaiters.add(resolve); });
    }
    return false;
  }

  /** Called at every change of what whenSettled judges. */
  private notifySettle(): void {
    const waiters = Array.from(this.settleWaiters);
    this.settleWaiters.clear();
    waiters.forEach(wake => wake());
  }

  hasUnsent(): boolean {
    return !!this.pendingData || !!this.heldData || this.inFlight.size > 0;
  }

  unsentChanges(): UnsentChanges {
    const saves = Array.from(this.inFlight);
    const newest = this.heldData ?? this.pendingData ?? (saves.length > 0 ? saves[saves.length - 1].data : null);
    if (!newest || !this.lastSavedState) return { projects: [], other: false };
    return unsentChangesOf(this.withoutGone(this.withAdded(newest)), this.lastSavedState, this.lastDelivered, this.uid);
  }

  stageHeld(data: AppData | null): void {
    this.heldData = data && this.canWrite() ? data : null;
  }

  setUnloadCommit(commit: (() => void) | null): void {
    this.unloadCommit = commit;
  }

  onSaveLanded(cb: () => void): () => void {
    this.landedListeners.add(cb);
    return () => { this.landedListeners.delete(cb); };
  }

  // The app's own listeners report changes to data, not a return to the
  // server, so after an outage with nothing to deliver nothing else would say
  // the account answers again. Offline this listen reports only the cache.
  onServerReachable(cb: () => void): () => void {
    let stop: (() => void) | null = null;
    let done = false;
    const end = () => { done = true; stop?.(); };
    stop = onSnapshot(
      doc(this.db, `ganttapp_settings/${this.uid}`),
      { includeMetadataChanges: true },
      (snap) => {
        if (done || snap.metadata.fromCache) return;
        end();
        cb();
      },
      () => {},
    );
    if (done) stop();
    return end;
  }

  accountRows(): AccountRows | null {
    return this.rows;
  }

  takeNextOrder(): number {
    this.nextOrder += 1;
    return this.nextOrder - 1;
  }

  withoutGone(data: AppData): AppData {
    return withoutProjects(data, new Set(Array.from(this.gone.keys())));
  }

  /** At a close: the focused field's draft is committed, then the queue, or what a reload holds, is sent. */
  private sendAtClose(): void {
    try {
      this.unloadCommit?.();
    } catch (e) {
      console.error('Could not commit the focused field at the close:', e instanceof Error ? e.message : 'unknown');
    }
    this.takeHeld();
    if (this.pendingData) this.executeSave().catch(() => {});
  }

  private takeHeld(): void {
    if (this.pendingData || !this.heldData) return;
    this.pendingData = this.heldData;
    this.heldData = null;
  }

  /** `work`, or a SessionEndedError when the session ends first: a write of an ended Firestore instance never settles. */
  private untilEnded<T>(work: Promise<T>): Promise<T> {
    work.catch(() => {});
    return Promise.race([work, this.ended.then((): never => { throw new SessionEndedError(); })]);
  }

  async beginMove(boundMs: number): Promise<void> {
    if (this.pendingData) void this.flushPendingWrites().catch(() => {});
    this.moving += 1;
    this.holdSaves();
    this.notifySettle();
    const settled = this.untilEnded(this.savesSettled()).then(() => true);
    if (!(await withBound(settled, boundMs))) throw Object.assign(new Error('The saves in progress did not finish.'), { code: 'unavailable' });
  }

  endMove(moved: MovedProject): void {
    this.added.set(moved.project.id, moved);
    if (this.lastSavedState) this.lastSavedState = this.withAdded(this.lastSavedState);
    if (this.pendingData) this.pendingData = this.withAdded(this.pendingData);
  }

  finishMove(): void {
    this.moving = Math.max(0, this.moving - 1);
    this.releaseSaves();
    this.notifySettle();
  }

  noteApplied(loaded: AppData): void {
    // As the load holds them; one it lacks was deleted elsewhere since the move, and no save may create it again.
    const held = new Map(loaded.projects.map(p => [p.id, p] as [string, Project]));
    Array.from(this.added.entries()).forEach(([id, moved]) => {
      const project = held.get(id);
      if (project) this.added.set(id, { ...moved, project, releases: loaded.releases.filter(r => r.projectId === id) });
      else this.added.delete(id);
    });
    if (this.pendingData) this.pendingData = this.withAdded(this.pendingData);
    this.added.clear();
  }

  private withAdded(data: AppData): AppData {
    const held = new Set(data.projects.map(p => p.id));
    const missing = Array.from(this.added.values()).filter(m => !held.has(m.project.id) && !this.gone.has(m.project.id));
    return missing.reduce(withMovedProject, data);
  }

  /**
   * Cancel any pending debounced save without executing it. Pending edits
   * are intentionally discarded. Idempotent and safe to call after dispose().
   * Used by sign-out and cloud→local switch when we want to abandon in-flight
   * writes rather than commit them with about-to-be-revoked credentials.
   */
  cancelPendingSaves(): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    this.pendingData = null;
    this.heldData = null;
    this.clearRetry();
    this.notifySettle();
  }

  dispose(): void {
    // v0.27.0 (Pass 1 — explicit idempotency): the individual cleanups below
    // are each safe to call repeatedly (null timer, empty unsubscribers, null
    // handler), but an early return makes double-dispose visibly a no-op for
    // future readers and prevents an extra render in the rare double-cleanup
    // path where E1 + user-initiated sign-out both fire performSignOutWithCleanup.
    if (this.disposed) return;
    this.disposed = true;
    this.deferred.clear();
    this.lastDelivered.clear();
    this.leaving.clear();
    this.gone.clear();
    // v0.29.10: the notices named this account's projects.
    clearCloudSetAsideNotices();

    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }

    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];

    if (typeof window !== 'undefined') {
      if (this.beforeUnloadHandler) {
        window.removeEventListener('beforeunload', this.beforeUnloadHandler);
        this.beforeUnloadHandler = null;
      }
      // v0.27.0 (Pass 3, D2): mirror unload listener removal.
      if (this.pageHideHandler) {
        window.removeEventListener('pagehide', this.pageHideHandler);
        this.pageHideHandler = null;
      }
      if (this.onlineHandler) {
        window.removeEventListener('online', this.onlineHandler);
        this.onlineHandler = null;
      }
    }
    this.clearRetry();

    this.lastSavedState = null;
    this.lastLoad = null;
    this.pendingData = null;
    this.heldData = null;
    this.added.clear();
    this.rows = null;
    this.endSession();
    this.notifySettle();
  }

  // --- Private ---

  /**
   * v0.29.10: a value the cloud-load checks set aside. Its project is named
   * in the notice banner, its rule in the console, and it is left out of
   * state. The load writes nothing. A release set aside at a load is missing
   * from the save baseline too, so no save deletes it. One set aside from a
   * listener delivery, when the baseline holds its earlier version, is
   * deleted by the next save, as a release a collaborator deleted is. Only a
   * release whose dates are not date strings is set aside, and the app never
   * writes one. A snapshot set aside is never deleted: loadSnapshotsStrict,
   * which every saveSnapshots caller reads first, refuses instead.
   */
  private readonly reportSetAside: CloudSetAsideReport = (projectId, rule) => {
    if (!this.disposed) noteCloudSetAside(projectId, rule);
  };

  /**
   * The project leaves this service and the screen, with no cloud delete: by
   * a Leave, or a revoke (the listener's permission-denied). Idempotent: a
   * second call for the same project does nothing.
   */
  private evict(projectId: string): void {
    if (this.gone.has(projectId)) return;
    this.gone.set(projectId, this.loadsBegun);
    // v0.27.0 (Pass 5, I2): prune driver state BEFORE dispatching the
    // eviction event. Without this, the next executeFirestoreSave diff
    // would treat the revoked project as "removed" and delete it, which
    // the rules refuse (a non-owner's delete, or a delete of a missing
    // document) → re-queue → every later save fails until sign-out.
    //
    // D: a save already in flight captured its data before this prune.
    // Its batch may still fail on the revoked project: its catch reports
    // that through onSaveResult (Settings -> Storage), and queues its data
    // again without the pruned project. If it succeeds, its acknowledgement
    // installs its result without the pruned project too, whichever of it
    // and the next save's capture comes first. Without that, the
    // acknowledgement would put the project back in the baseline and the
    // next save would delete it, refused, every later save failing.
    this.inFlight.forEach(save => save.pruned.add(projectId));
    this.lastDelivered.delete(projectId);
    // A revoke moves the baseline on, so the load before it can no
    // longer be set aside.
    this.lastLoad = null;
    const without = new Set([projectId]);
    if (this.lastSavedState) this.lastSavedState = withoutProjects(this.lastSavedState, without);
    if (this.pendingData) this.pendingData = withoutProjects(this.pendingData, without);
    if (this.heldData) this.heldData = withoutProjects(this.heldData, without);
    this.added.delete(projectId);
    // v0.40.0: a save refused for this project (changed here after it was
    // deleted or left elsewhere) is never retried, and would hold up every
    // other change in it. Without the project, it goes.
    this.releaseSaves();

    // Notify AppDataContext and useSnapshots to evict in-memory state.
    // Event name is 'ganttapp:' prefixed — app-scoped, not suite-wide.
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('ganttapp:project-revoked', { detail: { projectId } }),
      );
    }
  }

  /** No save fires while a Leave or a move runs; its data stays queued. */
  private holdSaves(): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    this.clearRetry();
  }

  /** Once no Leave or move runs, a save held meanwhile goes. */
  private releaseSaves(): void {
    if (this.disposed || this.leaving.size > 0 || this.moving > 0 || !this.pendingData || this.debounceTimer) return;
    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null;
      this.executeSave();
    }, DEBOUNCE_MS);
  }

  private report(message: string | null): void {
    this.onSaveResult?.(message);
  }

  /** Snapshot writes throw, so the action that asked can say it did not happen. */
  private refuseUntilLoaded(): void {
    if (!this.canWrite()) throw new CloudDataNotLoadedError();
  }

  /**
   * Take a load's result as the data later saves are compared with, keeping
   * the baseline it replaces in case AppDataContext does not apply this load.
   */
  private adopt(appData: AppData, unconfirmed: Set<string>, nextOrder: number): void {
    this.loads += 1;
    this.lastLoad = { returned: appData, previous: this.lastSavedState, previousDelivered: this.lastDelivered };
    this.lastSavedState = structuredClone(appData);
    this.rows = { data: appData, unconfirmed };
    this.nextOrder = Math.max(this.nextOrder, nextOrder);
    // A project evicted here before this load began, which it holds again (the
    // owner added this user back), is saved again.
    appData.projects.forEach(p => this.gone.delete(p.id));
    // What the listeners last delivered described the baseline this load replaces.
    this.lastDelivered = new Map();
  }

  /**
   * Read the projects, their releases and the settings. Null when the signed-in
   * user changes during the reads; a failed read throws, and so does one
   * answered from the cache (v0.40.0): offline, the SDK answers from it with no
   * error, and the account would show as empty, or as it was. Changes nothing.
   */
  private async readCloudAppData(): Promise<CloudRead | null> {
    // Step 1: List projects via the shared member-scoped helper (v0.22.1).
    const memberDocs = await this.listMemberProjects(true);
    // v0.27.0 (Pass 6, I1a): bail if user changed during the await.
    if (auth?.currentUser?.uid !== this.uid) return null;
    const unconfirmed = new Set(memberDocs.filter(isUnconfirmed).map(d => d.id));
    const projects: { id: string; meta: FirestoreProjectMeta }[] =
      memberDocs.map(d => ({ id: d.id, meta: d.data() }));

    // Sort projects by order (v12.5 — preserves drag-and-drop reorder)
    projects.sort((a, b) => cloudOrder(a.meta.order) - cloudOrder(b.meta.order));

    // Step 2: Load releases for each project
    const releasesMap = new Map<string, { id: string; data: FirestoreRelease }[]>();
    for (const project of projects) {
      const releasesSnap = await getDocs(
        collection(this.db, `ganttapp_projects/${project.id}/releases`)
      );
      // v0.27.0 (Pass 6, I1a): bail mid-loop if user changed.
      if (auth?.currentUser?.uid !== this.uid) return null;
      requireServer(releasesSnap);
      if (releasesSnap.docs.some(isUnconfirmed)) unconfirmed.add(project.id);
      releasesMap.set(
        project.id,
        releasesSnap.docs.map(d => ({ id: d.id, data: d.data() as FirestoreRelease }))
      );
    }

    // Step 3: Load user settings
    const settingsDoc = await getDoc(doc(this.db, `ganttapp_settings/${this.uid}`));
    // v0.27.0 (Pass 6, I1a): final uid check before returning data.
    if (auth?.currentUser?.uid !== this.uid) return null;
    requireServer(settingsDoc);
    const settings = settingsDoc.exists() ? (settingsDoc.data() as FirestoreUserSettings) : null;

    // Reconstruct flat AppData
    const data: AppData = {
      projects: projects.map(p => firestoreToProject(p.id, p.meta, this.reportSetAside)),
      releases: projects.flatMap(p => {
        const entries = releasesMap.get(p.id) ?? [];
        return firestoreReleasesToFlat(p.id, entries, this.reportSetAside);
      }),
      ...((settings ? userSettingsToAppData(settings) : {}) as Partial<AppData>),
    };
    const last = projects.length > 0 ? cloudOrder(projects[projects.length - 1].meta.order) : -1;
    return { data, unconfirmed, nextOrder: Math.max(last + 1, projects.length) };
  }

  /**
   * List the project documents the current user is a member of.
   *
   * Server-side membership filtering via `where('members.${uid}', 'in', [...])`
   * is required by the `list` rule on `ganttapp_projects`. The comment at the
   * top of the method body says why, and what pins the rule and this query
   * together.
   *
   * Defense-in-depth: even though the server-side `where()` guarantees
   * membership, we keep the client-side filter to protect against future
   * query-shape regressions. Cost is one map lookup per project.
   *
   * Extracted in v0.22.1 to dedupe the preamble previously inlined in
   * loadAppData, loadSnapshots, and saveSnapshots.
   *
   * `fromServer` (every account load, and loadSnapshotsStrict): throw when the
   * list is answered from the cache, as it is offline, with no error.
   */
  private async listMemberProjects(fromServer = false): Promise<QueryDocumentSnapshot<FirestoreProjectMeta>[]> {
    // ⚠️ This filter's SHAPE is a security boundary, not a convenience.
    // firestore.rules constrains `list` on this collection to
    // members[request.auth.uid] in ['owner', 'editor', 'viewer'], and Firestore
    // permits a list query ONLY when its filter PROVES that constraint. Drop or
    // change this filter and you do not get more rows — you get
    // PERMISSION_DENIED, and no project loads at all.
    // Until 2026-08-19 the rule was `allow list: if isAuth()`, which let any
    // signed-in SPERT user read every project in this collection.
    // ⚠️ The rule and this query are pinned together by
    // rules-tests/project-collections-list.test.ts in the spert-landing-page
    // repo (`npm run test:rules`). That test encodes this query AS WRITTEN and
    // lives in a DIFFERENT repository, so it will NOT fail when you edit this
    // line. Change one, change the other.
    const snap = await getDocs(
      query(
        collection(this.db, 'ganttapp_projects'),
        where(`members.${this.uid}`, 'in', ['owner', 'editor', 'viewer'])
      )
    );
    if (fromServer && snap.metadata?.fromCache) throw new SnapshotsNotLoadedError();
    return snap.docs.filter((d) => {
      const data = d.data() as FirestoreProjectMeta;
      return !!(data.members && data.members[this.uid]);
    }) as QueryDocumentSnapshot<FirestoreProjectMeta>[];
  }

  private async executeSave(): Promise<void> {
    // Held while a Leave or a move runs; releaseSaves sends it after.
    if (this.leaving.size > 0 || this.moving > 0) return;
    // v0.38.3: a project evicted here (a Leave, a revoke) is never written:
    // not created again from data the screen still holds, and not deleted,
    // since the baseline no longer holds it.
    const data = this.pendingData && this.withoutGone(this.withAdded(this.pendingData));
    const baseline = this.lastSavedState;
    if (!data || this.disposed) return;
    this.pendingData = null;
    // No baseline, so nothing to compare the save with: the load it was queued
    // against has been set aside. The save is dropped rather than kept for the
    // next flush, which would write it against whatever baseline exists by then.
    if (!baseline) return this.notifySettle();

    // v0.27.0 (Pass 6, I1a / save-side): abort without re-queuing if the
    // authenticated user has changed since this save was queued. Without
    // this, a stale save would fire under the new user's auth token, hit
    // Firestore's membership check, fail with permission-denied, re-queue
    // (in the catch block below), and loop forever — same failure shape
    // as I2 (eviction infinite loop).
    if (auth?.currentUser?.uid !== this.uid) return this.notifySettle();

    // Registered in the turn that captured the data, so the guards that read
    // in-flight saves never miss one.
    let settle!: () => void;
    const save: InFlightSave = {
      data,
      pruned: new Set(),
      created: [],
      load: this.loads,
      settled: new Promise<void>((resolve) => { settle = resolve; }),
    };
    this.inFlight.add(save);
    try {
      const skipped: ViewerSkip[] = [];
      const saved = await executeFirestoreSave(
        this.db, this.uid, data, baseline, skipped, (created) => { save.created = created; },
      );
      // D: what the cloud holds after this save, less what was pruned meanwhile.
      // v0.39.3: unless a load was adopted while it was in flight. The load is
      // the baseline then, and stays so (see `loads`).
      if (save.load === this.loads) {
        this.lastSavedState = withoutProjects(saved, save.pruned);
        this.lastLoad = null; // the baseline is now this save's
      }
      this.retryAttempts = 0;
      this.resent = false;
      this.landedListeners.forEach(cb => cb());
      this.startDeferred();
      // Clears any prior surfaced error after a successful recovery save,
      // unless the save skipped a viewer's own change (R53).
      this.report(this.viewerChangeSkipped(skipped, data, baseline) ? VIEWER_CHANGE_NOT_SAVED_MESSAGE : null);
    } catch (error) {
      const message = sanitizeFirebaseError(error);
      console.error('Failed to save cloud data:', message);
      // If disposed, do not re-queue — the caller has moved on (e.g., sign-out
      // or cloud→local switch) and this data is intentionally dropped.
      // v0.27.0 (Pass 6, I1a): also do not re-queue if uid changed mid-save.
      if (
        !this.disposed
        && !this.pendingData
        && auth?.currentUser?.uid === this.uid
      ) {
        // D: without the projects pruned while it was in flight.
        this.pendingData = withoutProjects(data, save.pruned);
      }
      this.adoptCreated(save);
      if (this.pendingData && isRetryableSaveError(error)) this.scheduleRetry();
      this.report(message);
    } finally {
      this.inFlight.delete(save);
      settle();
      this.notifySettle();
    }
  }

  /**
   * G1b: the projects a failed save's phase 1 did create are in the cloud
   * now, so the baseline holds them and the next save updates them rather
   * than creating them again over whatever has changed since.
   */
  private adoptCreated(save: InFlightSave): void {
    if (save.created.length === 0 || !this.lastSavedState || this.disposed) return;
    const created = save.created.filter(p => !save.pruned.has(p.id));
    this.lastSavedState = withCreatedProjects(this.lastSavedState, created);
    this.lastLoad = null; // the baseline is no longer that load's
  }

  /** The queued save, tried again after a wait that doubles each time (see RETRY_FIRST_MS). */
  private scheduleRetry(): void {
    if (this.disposed || this.retryTimer) return;
    const delay = Math.min(RETRY_FIRST_MS * Math.pow(2, this.retryAttempts), RETRY_MAX_MS);
    this.retryAttempts += 1;
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      this.executeSave().catch(() => {});
    }, delay);
  }

  private clearRetry(): void {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
  }

  private holdsInBaseline(projectId: string): boolean {
    return !!this.lastSavedState?.projects.some(p => p.id === projectId);
  }

  /** B: open each deferred listener whose project the baseline now holds. */
  private startDeferred(): void {
    if (this.disposed || auth?.currentUser?.uid !== this.uid) return;
    this.deferred.forEach((deferral) => {
      if (!this.holdsInBaseline(deferral.projectId)) return;
      this.deferred.delete(deferral);
      deferral.stop = this.openListener(deferral.projectId, deferral.callback);
    });
  }

  /** H: whether the pending save, or a save in flight, holds release changes of this project not yet sent. */
  private holdsUnsentReleaseChanges(projectId: string): boolean {
    const baseline = this.lastSavedState;
    if (!baseline) return false;
    const delivered = this.lastDelivered.get(projectId);
    const unsent = (data: AppData | null) =>
      !!data && unsentReleaseIds(projectId, data, baseline, delivered).length > 0;
    return unsent(this.pendingData) || Array.from(this.inFlight).some(save => unsent(save.data));
  }

  /**
   * R53: whether a save skipped this user's own change to a project they may
   * only view: a content field, or a release that differs both from the
   * baseline and from what the listener last delivered. A delivered change of
   * the owner's, sent back by the app, and an order shift are not.
   */
  private viewerChangeSkipped(skipped: ViewerSkip[], data: AppData, baseline: AppData): boolean {
    return skipped.some(skip => skip.contentChanged
      || unsentReleaseIds(skip.projectId, data, baseline, this.lastDelivered.get(skip.projectId))
        .some(id => skip.releaseIds.includes(id)));
  }

  private awaitingFirstSave(projectId: string): boolean {
    if (this.holdsInBaseline(projectId)) return false;
    return this.pendingHolds(projectId)
      || Array.from(this.inFlight).some(save => save.data.projects.some(p => p.id === projectId));
  }

  private pendingHolds(projectId: string): boolean {
    return !!this.pendingData?.projects.some(p => p.id === projectId);
  }

  /** Until no save is in flight; each round takes in the saves started meanwhile. */
  private async savesSettled(): Promise<void> {
    while (this.inFlight.size > 0) {
      await Promise.all(Array.from(this.inFlight, save => save.settled));
    }
  }

  /**
   * S: a snapshot write under a project waits for that project's first save,
   * since the rules refuse a snapshot under a project the cloud does not hold.
   * Only a target awaiting its first save waits: one not in the baseline AND
   * in the pending save or a save in flight. (A project added on another
   * device, or shared since the load, is in the cloud but not the baseline.)
   * First it waits until no save is in flight: a save run beside another
   * diffs against the same baseline and repeats its writes. Then it runs the
   * pending save at once if that holds a target, at most once per call, and
   * waits again. It throws if a target is still not in the baseline: its save
   * failed, or it left the pending save before any save took it.
   */
  private async waitForFirstSaves(projectIds: string[]): Promise<void> {
    const waiting = Array.from(new Set(projectIds)).filter(id => this.awaitingFirstSave(id));
    if (waiting.length === 0) return;
    await this.savesSettled();
    if (waiting.some(id => this.awaitingFirstSave(id) && this.pendingHolds(id))) {
      await this.flushPendingWrites();
    }
    await this.savesSettled();
    if (waiting.some(id => !this.holdsInBaseline(id))) throw new ProjectNotSavedError();
  }
}
