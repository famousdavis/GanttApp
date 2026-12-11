# GanttApp Architecture

This document describes the technical architecture of GanttApp, a browser-based Gantt chart application for visualizing release date uncertainty.

## Technology Stack

| Layer | Technology | Version |
|-------|------------|---------|
| Framework | Next.js (Pages Router) | 16.2.11 |
| UI Library | React | 19 |
| Language | TypeScript | 6.0.3 |
| Bundler | Turbopack (default in Next.js 16) | - |
| Storage (default) | Browser localStorage | - |
| Storage (optional) | Firebase Firestore | 12.12.1 (exact-pinned) |
| Auth (optional) | Firebase Auth (Google/Microsoft SSO) | 12.12.1 (exact-pinned) |
| Chart Export | html2canvas | 1.4.1 |
| Testing | Vitest + React Testing Library | 4.1.5 |
| Linting | ESLint 9 (flat config) | 9.39.4 |
| Hosting | Vercel (serverless) | - |

## Directory Structure (key files)

> **Illustrative, not exhaustive.** This tree names the files worth orienting by; it is not a
> complete listing of the source, and files absent from it are not thereby undocumented. A
> `git ls-files` regeneration would flatten the hand-written annotations that make it useful,
> so it is maintained by hand. The guard in `src/lib/__tests__/architecture-doc.test.ts`
> enforces the direction that matters: **everything named here must exist.** Nothing here
> promises the converse.

```
GanttApp/
├── pages/
│   ├── index.tsx              # Main app entry + orchestration
│   ├── _app.tsx               # Provider hierarchy (Auth > Storage > Theme > AppData)
│   └── _document.tsx          # Document shell + pre-hydration theme script
│
├── src/
│   ├── context/
│   │   ├── AppDataContext.tsx  # Global state provider + storage sync
│   │   ├── AuthContext.tsx     # Firebase Auth provider (v11.0)
│   │   ├── StorageContext.tsx  # Storage mode switching (v10.0/v11.0)
│   │   └── ThemeContext.tsx    # Dark mode theme provider
│   │
│   ├── features/              # Feature-based modules
│   │   ├── about/
│   │   │   └── AboutTab.tsx
│   │   ├── changelog/
│   │   │   └── ChangelogTab.tsx
│   │   ├── chart/
│   │   │   ├── GanttChart.tsx        # SVG chart component
│   │   │   ├── ChartReleaseBar.tsx   # Per-release bar rendering (v7.1)
│   │   │   ├── ChartLegend.tsx       # Legend with editable labels
│   │   │   ├── ChartSettings.tsx     # Display/color settings panel
│   │   │   ├── SnapshotBar.tsx       # Snapshot chip navigation bar
│   │   │   ├── useSnapshots.ts       # Snapshot state management hook
│   │   │   ├── useChartEditing.ts    # Inline editing state hook
│   │   │   ├── useChartCalculations.ts
│   │   │   └── useEffectiveChartProps.ts # Snapshot vs live data resolver (v7.1)
│   │   ├── projects/
│   │   │   ├── ProjectsTab.tsx       # Toolbar + tile grid; dialogs, Move, Load Sample (grid v0.30.0)
│   │   │   ├── ProjectTile.tsx       # One project tile: open button, Delete, revealed icons (v0.30.0)
│   │   │   ├── ProjectDialog.tsx     # New Project / Edit Project modal dialog (v0.30.0)
│   │   │   ├── projectsTabPalette.ts # The tab's own AA colours, by theme (v0.30.0)
│   │   │   ├── sampleProject.ts      # Load Sample's project and releases (v0.30.0)
│   │   │   ├── ImportPreviewSection.tsx # Smart Import preview (v0.24.0)
│   │   │   ├── ShareDialog.tsx       # Project sharing modal (v11.0)
│   │   │   └── useProjects.ts
│   │   ├── releases/
│   │   │   ├── ReleasesTab.tsx
│   │   │   └── useReleases.ts
│   │   └── settings/
│   │       ├── SettingsTab.tsx        # Settings orchestrator
│   │       ├── DefaultLegendLabelsSection.tsx # 5 default legend labels (v16.2)
│   │       ├── ExportAttributionSection.tsx   # Name + Identifier (v11.1)
│   │       └── ExportProjectsSection.tsx # Settings export-projects picker (v19.0)
│   │
│   ├── lib/
│   │   └── firebase.ts               # Conditional Firebase init (v11.0)
│   │
│   ├── shared/
│   │   ├── components/
│   │   │   ├── ColorPickers/
│   │   │   │   ├── ColorSwatchPicker.tsx
│   │   │   │   ├── GrayscaleSwatchPicker.tsx
│   │   │   │   ├── PresetButtonGroup.tsx
│   │   │   │   └── index.ts
│   │   │   ├── DragHandle.tsx               # 6-dot grab handle (v0.23.0)
│   │   │   ├── InlineDateEditor.tsx
│   │   │   ├── InlineTextEditor.tsx
│   │   │   ├── TrashIconButton.tsx          # Destructive list action (v17.1, 18×18 v0.23.0)
│   │   │   ├── PencilIconButton.tsx         # Edit list action (v19.0, 18×18 v0.23.0, active prop v0.25.0)
│   │   │   ├── ExportIconButton.tsx         # Per-project export (v19.0, 18×18 v0.23.0)
│   │   │   ├── CloneIconButton.tsx          # Per-project clone (v19.0, 18×18 v0.23.0)
│   │   │   ├── ShareIconButton.tsx          # Per-project share, owner+cloud only (v0.23.0)
│   │   │   ├── MoveIconButton.tsx           # Move earlier / Move later, reorder without dragging (v0.30.0)
│   │   │   └── Tabs.tsx
│   │   ├── hooks/
│   │   │   ├── useBufferedField.ts          # Buffered cloud-write text inputs (v0.27.0)
│   │   │   ├── useDragAndDrop.ts
│   │   │   └── useKeyboardShortcuts.ts
│   │   ├── storage/                   # Storage abstraction layer (v10.0/v11.0)
│   │   │   ├── index.ts              # Barrel exports
│   │   │   ├── snapshot-limits.ts            # Shared snapshot caps (v19.0)
│   │   │   ├── local-storage-driver.ts      # LocalStorageDriver
│   │   │   ├── local-gantt-storage-service.ts # LocalGanttStorageService
│   │   │   ├── firestore-gantt-storage-service.ts # Cloud service (v11.0)
│   │   │   ├── firestore-save-executor.ts   # Extracted diff-based save logic (v11.1)
│   │   │   └── firestore-sharing.ts         # Membership + invitation calls (v11.1/v18.0.0)
│   │   ├── types/
│   │   │   ├── models.ts      # Core data models (Project, Release, etc.)
│   │   │   ├── app.ts         # App-level types (AppData, TabType)
│   │   │   ├── firestore.ts   # Firestore document types (v11.0)
│   │   │   ├── storage.ts     # StorageDriver, GanttStorageService (v10.0)
│   │   │   ├── snapshots.ts   # Snapshot type definition
│   │   │   └── index.ts       # Re-exports
│   │   └── utils/
│   │       ├── colors.ts      # Color constants, presets, defaults
│   │       ├── dates.ts       # Date parsing, formatting, ID generation
│   │       ├── export.ts      # JSON export/import + Smart Import logic (v0.24.0)
│   │       ├── cloud-load-guards.ts # Shape checks on project data read from the cloud (v0.29.10)
│   │       ├── firestore-converters.ts # Flat AppData ↔ Firestore translation (v11.0)
│   │       ├── modalSurface.ts # Marks modal overlays; page shortcuts wait while one is open (v0.30.0)
│   │       ├── snapshots.ts   # validateSnapshot + getSnapshotsForProject
│   │       ├── storage.ts     # localStorage wrapper with validation
│   │       ├── theme.ts       # Theme color constants
│   │       ├── validation.ts  # Input validation + security sanitization
│   │       └── index.ts       # Re-exports
│   │
│   └── test/
│       ├── setup.ts           # Test configuration
│       ├── ThemeWrapper.tsx    # Test utility for themed components
│       └── FullWrapper.tsx    # Test utility with all providers (v10.0)
│
├── styles/
│   ├── globals.css            # Global styles + date input styling
│   └── projects-tab.css       # Projects tab: grid columns, hover/focus reveal, (hover: none) (v0.30.0)
│
├── public/
│   ├── CHANGELOG.md           # Served copy, byte-identical to root (gate-checked)
│   ├── GanttApp_Quick_Reference_Guide.pdf
│   ├── spert-favicon-ganttapp.png
│   └── spert-favicon-ganttapp-dark.png
│
├── .env.local.example         # Firebase config template (v11.0)
├── eslint.config.mjs          # ESLint 9 flat config
├── vitest.config.ts           # Vitest test configuration
├── tsconfig.json              # TypeScript configuration
├── next.config.js             # Next.js configuration
└── package.json
```

## Provider Hierarchy (v11.0)

```
AuthProvider > StorageProvider > ThemeProvider > AppDataProvider
```

- **AuthProvider** (outermost): Wraps `onAuthStateChanged`. No dependencies on other providers.
- **StorageProvider**: Uses `useAuth()` for cloud mode switching and session restoration. Provides `storage`, `mode`, `switchMode()`, `isSwitching`, `switchError`.
- **ThemeProvider**: Dark mode theme, independent of storage.
- **AppDataProvider** (innermost): Uses `useStorage()` for all data load/save. Has `[storage]` in its load `useEffect` dependency array — switching the storage instance automatically triggers data reload.

## Data Flow

```
┌───────────────────────────────────────────────────────────────────────────┐
│                              Browser                                       │
│                                                                            │
│  ┌──────────────────┐         ┌──────────────────────────┐                │
│  │   localStorage    │         │   Firebase Firestore      │               │
│  │  (default mode)   │◄───┐   │   (cloud mode, optional)  │◄──┐          │
│  └──────────────────┘    │   └──────────────────────────┘   │          │
│                           │                                   │          │
│  ┌────────────────────────┴───────────────────────────────────┴──────┐  │
│  │              Storage Abstraction Layer (v10.0)                      │  │
│  │                                                                     │  │
│  │  StorageDriver (I/O)         GanttStorageService (app logic)       │  │
│  │  ├── LocalStorageDriver      ├── LocalGanttStorageService          │  │
│  │                              └── FirestoreGanttStorageServiceImpl  │  │
│  └────────────────────────────────────────────────────────────────────┘  │
│         ▲                                      │                          │
│         │ save                                 │ load                     │
│         │                                      ▼                          │
│  ┌─────────────────────────────────────────────────────────┐             │
│  │              AppDataContext (Provider)                    │             │
│  │  State: data, chartColors, displaySettings,              │             │
│  │         legendLabels, toggles, preparedBy,               │             │
│  │         exportAttribution                                │             │
│  │  Cloud: real-time sync via onSnapshot (v11.0)            │             │
│  └─────────────────────────────────────────────────────────┘             │
│         │                                                                  │
│         │ useAppData() hook                                                │
│         ▼                                                                  │
│  ┌─────────────────────────────────────────────────────────┐             │
│  │  index.tsx (Orchestration)                                │             │
│  │  - useSnapshots() → effective props (live vs snapshot)   │             │
│  │  - useChartEditing() → inline edit state                 │             │
│  └─────────────────────────────────────────────────────────┘             │
│         │                                                                  │
│         ▼                                                                  │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐      │
│  │ProjectsTab│ │ReleasesTab│ │GanttChart│ │ Settings │ │ AboutTab │      │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘      │
└───────────────────────────────────────────────────────────────────────────┘
```

## Core Data Models

```typescript
// Per-project legend label overrides (v16.1). Absent keys fall through to the global AppData.legendLabels.
interface ProjectLegendLabels {
  solidBar?: string;
  hatchedBar?: string;
  finishDateLine?: string;
  mostLikelyLine?: string;
  inProgress?: string;
}

// Project - a container for releases
interface Project {
  id: string;           // Unique ID (timestamp-based)
  name: string;         // Display name (max 100 chars)
  finishDate?: string;  // Optional YYYY-MM-DD
  workDays?: number[];  // Optional per-project work-week override (v15.0). Array of 0=Sun..6=Sat. Undefined = use global default.
  legendLabels?: ProjectLegendLabels;  // v16.1 — per-project overrides. Precedence: snapshot → project override → global. Resolved via resolveLabel() in validation.ts.
}

// Release status (v16.0 — replaces v9.0 completed boolean)
type ReleaseStatus = 'not-started' | 'in-progress' | 'complete';

// Release - a time-boxed work item
interface Release {
  id: string;
  projectId: string;           // Foreign key to Project
  name: string;
  startDate: string;           // YYYY-MM-DD
  earlyFinishDate: string;     // YYYY-MM-DD (optimistic)
  lateFinishDate: string;      // YYYY-MM-DD (pessimistic)
  hidden?: boolean;            // Hide from chart
  status?: ReleaseStatus;      // v16.0 — undefined treated as 'not-started' at render. In-progress uses split-bar in inProgressBar color; complete renders as single solid bar in completedBar color. Legacy completed:true auto-migrates to status:'complete' at read time via migrateReleaseStatus() in validation.ts
  mostLikelyFinishDate?: string; // Optional YYYY-MM-DD, >= early and <= late (v8.0)
}

// Snapshot - frozen historical release plan record (v7.0)
interface Snapshot {
  id: string;                  // Unique ID
  projectId: string;           // Which project this belongs to
  timestamp: string;           // ISO 8601 — frozen as Date Prepared
  name: string;                // User label or auto-generated date
  releases: Release[];         // Deep copy of releases at snapshot time
  projectFinishDate?: string;
  chartColors?: ChartColors;
  legendLabels?: { solidBar?: string; hatchedBar?: string; finishDateLine?: string; mostLikelyLine?: string; inProgress?: string };  // v16.2: all fields optional
  preparedBy?: string;
  // v0.28.0 — frozen status date. UNLIKE every other frozen field above, this one
  // deliberately has NO fallback to the live value in useEffectiveChartProps: a
  // snapshot saved without an override must keep drawing at the real current date,
  // and pre-v0.28.0 snapshots must not inherit an override chosen months later.
  // `?? live.todayDateOverride` here would rewrite history on every view.
  todayDateOverride?: string;
}

// Chart color customization
interface ChartColors {
  solidBar: string;       // Hex color for solid bar
  hatchedBar: string;     // Hex color for hatched bar
  todayLine: string;      // Hex color for today line
  finishDateLine: string; // Hex color for finish date line
  mostLikelyLine: string; // Hex color for most likely line (v8.0)
  completedBar: string;   // Hex color for completed release bar (v9.0)
  inProgressBar: string;  // Hex color for in-progress release bar (v16.0)
}

// Display settings
interface ChartDisplaySettings {
  releaseNameFontSize: '14' | '16' | '18';
  dateLabelFontSize: '11' | '13' | '15';
  dateLabelColor: '#999' | '#666' | '#333' | '#000';
  verticalLineWidth: '2' | '3' | '4';
  barHeight: '30' | '40' | '50';
  rowSpacing: '20' | '25' | '30';
}

// One person's own choices for a project. Absent means no colour and not archived.
type ProjectColor = 'blue' | 'teal' | 'slate' | 'purple' | 'pink';
interface ProjectPref {
  color?: ProjectColor;
  archived?: true;
}
type ProjectPrefs = Record<string, ProjectPref>;  // keyed by project id

// Export attribution (v11.0)
interface ExportAttribution {
  name: string;
  identifier: string;
}

// Top-level app data structure
interface AppData {
  projects: Project[];
  releases: Release[];
  chartColors?: ChartColors;
  activePreset?: string;
  legendLabels?: {
    solidBar?: string;            // v16.2: optional (empty/absent = use DEFAULT_LEGEND_LABELS.solidBar)
    hatchedBar?: string;          // v16.2: optional (same)
    finishDateLine?: string;
    mostLikelyLine?: string;      // v8.0
    inProgress?: string;          // v16.0
  };
  // v16.2: DEFAULT_LEGEND_LABELS constant in validation.ts is the single source of truth
  // for the 5 hardcoded defaults. Used as HTML placeholder in Settings inputs AND as the
  // `||` fallback at every consumption point (useEffectiveChartProps, useChartEditing,
  // handleSaveSnapshot). First-time users have no legendLabels entries in storage at all —
  // the field is stripped by AppDataContext when the payload is empty.
  showTodayLine?: boolean;        // v8.0 (persisted, was transient)
  // v0.28.0 — status-date override: the date the "today" line is drawn at.
  // Absent = the real current date (pre-v0.28.0 behaviour). Surfaced in the UI as
  // the "Status Date"; the legend switches wording when set so the chart never
  // labels a future date as today. Does NOT affect "Date Prepared", which is
  // computed separately from getTodayFormatted() and always reports the real date.
  // Stripped from the payload by AppDataContext when empty (field-deletion via
  // the full set() in appDataToUserSettings) — note that `...data` in the save
  // effect carries the previous value, so clearing requires an explicit delete.
  todayDateOverride?: string;
  showFinishDateLine?: boolean;
  showMostLikelyLine?: boolean;   // v8.0
  showMonths?: boolean;           // v13.5 — month labels + separator lines
  chartDisplaySettings?: ChartDisplaySettings;
  preparedBy?: string;
  showPreparedBy?: boolean;
  exportAttribution?: ExportAttribution; // v11.0
  globalWorkDays?: number[];  // Optional global work-week setting (v15.0). Same encoding as Project.workDays. Undefined = feature not configured.
  // v0.31.0 — this person's tile colours and archived projects. Left out when empty.
  // Logic in src/shared/utils/projectPrefs.ts. Read entries with projectPrefOf(), which
  // checks own properties: a project id can be the name of a prototype member.
  projectPrefs?: ProjectPrefs;
}
```

## Storage Architecture (v10.0/v11.0)

### Two-Layer Abstraction

```
┌──────────────────────────────────────────────────────────────┐
│  GanttStorageService (app logic)                              │
│  loadAppData, readAppData, saveAppData,                      │
│  loadSnapshots, loadSnapshotsStrict, saveSnapshots,          │
│  addSnapshot, deleteSnapshot, deleteSnapshotsForProject      │
│  cancelPendingSaves, canWrite, setAsideLoad (cloud only)     │
├──────────────────────────────────────────────────────────────┤
│  StorageDriver (raw I/O)                                      │
│  load<T>, save<T>, remove, onRemoteChange                    │
└──────────────────────────────────────────────────────────────┘
```

- **StorageDriver**: Thin I/O wrapper. `LocalStorageDriver` wraps `window.localStorage`. The cloud path does not use a driver — `FirestoreGanttStorageServiceImpl` calls the Firestore SDK directly.
- **GanttStorageService**: App-level operations. Translates between flat `AppData` and storage backend. `LocalGanttStorageService` uses validation/sanitization. `FirestoreGanttStorageServiceImpl` adds debouncing, diff-based writes, real-time subscriptions.

### CloudGanttStorageService (v11.0)

Extends `GanttStorageService` with cloud-specific methods:

```typescript
interface CloudGanttStorageService extends GanttStorageService {
  subscribeToProject(projectId, callback): () => void;
  removeCollaborator(projectId, targetUid): Promise<void>;   // renamed from removeProjectMember in v18.0.0 (D3)
  getProjectMembers(projectId): Promise<{ uid, role, email? }[]>;
  listPendingInvites(projectId): Promise<PendingInvite[]>;   // v18.0.0
  revokeInvite(tokenId): Promise<void>;                      // v18.0.0
  resendInvite(tokenId): Promise<void>;                      // v18.0.0
  flushPendingWrites(): Promise<void>;
  cancelPendingSaves(): void;                                // v16.6 (A3) — discard, do not flush
  dispose(): void;
  setAsideLoad(loaded: AppData): void;                       // v0.29.0 — a load AppDataContext did not apply
}
```

Key behaviors:
- **Write debouncing**: `DEBOUNCE_MS` (200 ms since v0.27.0, reduced from 500 ms) `setTimeout` with coalescing. Every save goes through it: `saveAppDataImmediate` has no production caller. The exceptions run the pending save at once: the `beforeunload` and `pagehide` handlers, and the snapshot wait below when the pending save holds a project's first save.
- **Diff-based saves**: In-memory `lastSavedState` cache — only writes changed data: new project documents in a batch committed first, then everything else in one transaction (v0.36.1; a batch before).
- **A save never writes members, owner, origin or creation date of an existing project** (v0.36.1, `firestore-save-executor.ts`): it updates only the fields it changed (`projectUpdateFields`: name, finish date, order, work week and legend labels, removed with `deleteField()` when cleared, `schemaVersion`, `updatedAt`) and the change log, built from the transaction's own read and capped at 50. All reads come first; if a project document changes on the server after the transaction read it, Firestore aborts the attempt and runs it again on a fresh read. Before, the save read the document and `set()` all of it back outside a transaction, so a member removed or added meanwhile (by the owner elsewhere, an invitation or the admin tool), or an account id the admin tool had replaced in `_changeLog` or `_originRef`, was undone. An editor's save that met such a change was refused by the rules and failed. No rules change was needed: every field the update writes is in `ganttAppProjectFields()`, and `owner` and `members` are never affected keys.
- **A project created by a failed save stays created** (v0.36.1): phase 1 reports the projects it committed (`onNewProjectsCommitted`). If phase 2 then fails, the cloud service adds them to `lastSavedState`, so the retry updates them instead of `set()`-ing them again, which dropped any member added in between and reset the change log. The deferred listener still waits for a save that succeeds; a snapshot write under such a project no longer throws `ProjectNotSavedError`, since its document exists. A transaction cannot check first: the rules refuse a read of a project document that does not exist (measured on the emulator).
- **Automatic retry** (v0.36.1): a save that fails with a transient code (`unavailable`, `deadline-exceeded`, `aborted`, `resource-exhausted`, `internal`, `unknown`, `cancelled`; see `isRetryableSaveError`) stays queued and is sent again after 2 s, doubling to 30 s, and at once on the browser's `online` event. The SDK's own transaction retries (5 attempts) come first, so an offline save reports its error after a few seconds. A refusal by the rules is not retried on a timer: it stays queued for the next save, flush or unload. The timer stops on `dispose()` and `cancelPendingSaves()`.
- **No save before a load** (v0.29.0): `lastSavedState` is null until a load succeeds, and nothing is written while it is — a diff against nothing would write every project as new and every setting over the stored ones. `saveAppData` and `saveAppDataImmediate` are refused silently; a failed first load is reported through `onSaveResult`; the four snapshot writes throw `CloudDataNotLoadedError` (`src/shared/storage/cloud-data-not-loaded.ts`), so the action that asked can say it did not happen (and `saveSnapshots` and `addSnapshot` can also throw `ProjectNotSavedError`, below). `canWrite()` (local: always true) tells callers in advance. `setAsideLoad(loaded)` restores the baseline from before a load that `AppDataContext` did not apply (its empty-result guard, or a newer load or storage swap); it is called in the same continuation as that decision. `readAppData()` returns the same data as `loadAppData()` without adopting it: the download of every project reads through it, and leaves the baseline, the load that may be set aside and the failed-load report as they were.
- **No replace after an incomplete load** (v0.29.3): a merge import and a copy load every snapshot and then replace them all with `saveSnapshots`, which deletes every snapshot it is not given, so they load through `loadSnapshotsStrict()`. It rejects with `SnapshotsNotLoadedError` (`src/shared/storage/snapshots-not-loaded.ts`), and never returns part of the list, when a read fails (a document the converter cannot read included), when the member list or a project's snapshots are answered from the cache (offline, the SDK answers `getDocs` from it with no error), or when the signed-in user changes during the reads. The import checks `canWrite()` first, then stops before anything changes; the copy keeps the project and its releases and copies no snapshots. `loadSnapshots()` is unchanged for every other caller: an empty list for a failed read or a user change, and the cached list offline. Local: `loadSnapshotsStrict()` is `loadSnapshots()`.
- **Saves follow the load** (v0.29.0): `AppDataContext` keeps `loadedFromRef`, the storage whose load produced the data on screen, and sends saves, `updateData` and cloud listeners only there. A storage swap therefore writes nothing to the new storage before its load applies.
- **beforeunload handler**: Flushes pending writes on tab close. Removed on `dispose()`.
- **Real-time sync**: `subscribeToProject()` returns an unsubscribe: it stops the project's `onSnapshot` listener, or cancels a deferred one and stops it if it has started. Echo prevention via `snapshot.metadata.hasPendingWrites` in `AppDataContext`.
- **Saves in flight** (v0.29.1): every save is registered from the turn that captures its data until it settles. Two can be in flight at once (`executeSave` does not serialise). The four guards below read this registry.
- **No listener before the project is confirmed** (v0.29.1): a listener opens only on a project the baseline holds. A project added, copied or imported here is not in the cloud yet, and the rules refuse a listen on it (they read its document), which used to evict it from the screen. Its listener waits for the save that writes it, and starts once that whole save is acknowledged; a save that is dropped or fails starts nothing, and `dispose()` drops what is waiting.
- **Snapshot writes wait for their project's first save** (v0.29.1): `saveSnapshots` and `addSnapshot` wait while a project they write under is awaiting its first save (not in the baseline, and in the pending save or one in flight): until no save is in flight, then they run the pending save at once (at most once per call), and wait again. If the project is still not in the baseline they throw `ProjectNotSavedError` (`src/shared/storage/cloud-not-saved.ts`), before anything of theirs is sent. Deletes do not wait.
- **The viewer guard** (v0.29.1, `firestore-save-executor.ts`): a save writes nothing under a project this user may only view: no update of its document (content or order) and no release set or delete, which the rules refuse and which, queued again, used to fail every later save. The role is read from the live document only for a project the user does not own. A project delete is never skipped. A skipped change of the viewer's own (a content field, or a release that differs from both the baseline and what the listener last delivered) is reported through `onSaveResult` as *"You can only view this project, so your change was not saved."*; the owner's changes, which the app's echo sends back, are not. The skipped values go into the baseline, so the edit stays on screen until a reload or a remote change replaces it, and no later save retries it.
- **Unsent release changes** (v0.29.1, `src/shared/storage/unsent-release-changes.ts`): a listener's snapshot is not delivered while the pending save, or a save in flight until it settles, holds a change to that project's releases that differs both from the baseline and from what the listener last delivered (the baseline never takes in a delivered snapshot, so the app's echo of one is not counted). A dropped snapshot is not delivered again: a change it carries to the project's other releases shows at the next snapshot, and this user's save overwrites a collaborator's change to the same release, or undoes its delete.

### localStorage Keys

| Key | Content | Purpose |
|-----|---------|---------|
| `ganttAppData` | AppData (live) | Current projects, releases, settings |
| `ganttAppSnapshots` | Snapshot[] | All historical snapshots across projects |
| `gantt-theme` | Theme preference | Light/dark/system |
| `ganttapp-storage-mode` | `"local"` or `"cloud"` | Storage mode preference (v11.0) |
| `spert_firstRun_seen` | `"true"` | First-run banner dismissed (v13.0) |
| `spert_tos_accepted_version` | ToS version string | Locally cached ToS acceptance (v13.0) |
| `spert_tos_write_pending` | `"true"` | Firestore ToS write owed after auth (v13.0) |
| `ganttapp-suppress-local-warning` | `"true"` | Suppress the local-storage warning banner (v13.7) |

All eight live keys are listed. `ganttapp_pending_invite_token` is **sessionStorage**, not
localStorage, and is deliberately absent from this table.

### Firestore Structure (Cloud Mode)

```
ganttapp_projects/{projectId}/   ← one document per project (name, owner, members, finishDate, workDays, _originRef, _changeLog)
  releases/{releaseId}           ← one doc per release with explicit `order` field
  snapshots/{snapshotId}         ← embedded releases array (same shape as local)
ganttapp_profiles/{uid}          ← displayName, email, createdAt, lastLogin
ganttapp_settings/{uid}          ← chartColors, displaySettings, toggles, legendLabels, preparedBy, globalWorkDays, projectPrefs
```

Top-level collections use underscore-separated names (`ganttapp_projects`, not `ganttapp/projects`) because Firestore's `doc()` requires an even number of path segments.

### Firestore Security Rules

Defined in `spert-landing-page/firestore.rules` — this repo keeps no copy. See the `match /ganttapp_projects/` block, marked `LIST-1`. Key rules:
- Projects: `allow list` is **membership-constrained** — `resource.data.members[request.auth.uid]` must be `owner`, `editor` or `viewer`; the client `where()` query mirrors that predicate rather than substituting for it. `allow get/update/delete` gated on the `members` map
- Subcollections (releases, snapshots): derived from parent project's `members` via `get()`
- User profile (`ganttapp_profiles`): `get` by any authenticated user, but `list` is constrained to `request.query.limit <= 1` — bulk profile enumeration is blocked across the shared auth tenant; writable only by owner
- User settings (`ganttapp_settings`): readable and writable only by owner

**If this file and the canonical ruleset ever disagree, the ruleset is right and this section has rotted.**

### Key Firestore Patterns

- **2-phase batch commit:** Parent project documents must be committed before subcollection documents because security rules use `get()` on the parent. See `StorageContext.switchMode()` (3 phases) and `executeSave()` (2 phases: a batch for new projects, then one transaction).
- **Conditional spread for optional fields:** Firestore rejects explicit `undefined` — use `...(value && { field: value })` in converters.
- **Memory cache:** Uses `memoryLocalCache()` (not persistent) to avoid stale security rule cache in IndexedDB.
- **Nothing per-user goes on a project.** A person's own choices about a project, such as `projectPrefs` (tile colour, archived), live in `AppData`: inside `ganttAppData` in local mode, and in that person's `ganttapp_settings/{uid}` in cloud mode, keyed by project id. They never go on the project document, a release or a snapshot, so no other member sees them, and any member, viewers included, can set them: the project-write checks that stop a viewer do not reach the settings write. An archive hides a project from that person's Projects tab and pickers only; the Show archived count, every count that decides an upload or a prompt, name checks and import conflicts read the whole of `data.projects`, never the shown list; only a tile's position and the Move message count the shown list. The settings write is a full `set`, so an empty map can replace a full one, and two open tabs or devices are last-write-wins for this field, as for every other setting. Uploading local projects overwrites that document too, so `switchToCloudMode` reads it first and writes the cloud's entries, with each uploaded project's replaced by exactly what the local project says, so an uploaded project with no local entry has none. A failed read stops the upload.

### Sign-Out Cleanup Sequence (v16.6, extended v0.27.0)

`StorageContext.performSignOutWithCleanup` runs these steps synchronously (1–7) before the one async step (8). All steps are individually idempotent so the externally-revoked path (`onAuthStateChanged(null) → runSignOutCleanup` — v0.27.0) and a concurrent user-initiated sign-out can both invoke this safely.

1. `cancelPendingSaves` on the cloud service (discard, don't flush) — cloud mode only.
2. `runAppDataReset()` — clears in-memory AppData state; sets `isResettingRef` to suppress the save effect.
3. `dispose()` on the cloud service — cloud mode only. `dispose()` has an `if (this.disposed) return` guard so double-dispose is a no-op.
4. **(v0.27.0, F1/F3/E2-gap)** `clearLocalProjectData()` — cloud mode ONLY. Removes `ganttAppData` and `ganttAppSnapshots` from `localStorage`. Closes the cross-user data leak where `switchToCloudMode` would otherwise read stale localStorage on the next user's sign-in and upload the previous user's data into the new user's Firestore account. **Must NOT be called in local mode** — destroys the user's only data copy.
5. Reset `STORAGE_MODE_KEY` to `'local'`.
6. `setStorage(new LocalGanttStorageService())` — triggers the `[storage]` load effect in `AppDataContext`.
7. Clear stale transition state (isSwitching, switchError, saveError, uploadResult, needsUploadPrompt); remove the v16.5 dead localStorage key.
8. `firebaseSignOut(auth)` — the only async step.

### Real-Time Subscription Sentinel (v0.27.0, I1)

`AppDataContext` carries a `useRef<Set<string>>` named `seenFirstSnapshotRef` at provider scope. The data-loss guard in the `subscribeToProject` callback (which blocks an empty-releases snapshot from wiping a non-empty in-memory release list) now fires **only on the first snapshot per project per cloud session**. Without this, the guard would block every empty snapshot, indefinitely preventing legitimate collaborator deletions from propagating.

Three correctness requirements (all required):
- Sentinel must be at provider scope, not inside the subscription effect closure — a per-effect sentinel would reset on every projectIds change and miss the second-snapshot case.
- Sentinel mutation must happen **before** `setData` — React StrictMode invokes updaters twice; the mutation outside the updater keeps the updater pure regardless of double-invocation.
- A separate effect keyed on `[storage]` clears the sentinel on every new cloud session (storage swap).

### `ganttapp:project-revoked` Event (v0.27.0, I2)

App-scoped `CustomEvent` dispatched **only** by `FirestoreGanttStorageServiceImpl` when an `onSnapshot` listener fires with `code === 'permission-denied'` (the project owner removed this user). The driver:

1. Prunes the revoked project from `lastSavedState` and `pendingData` **before** dispatching — otherwise the next `executeFirestoreSave` diff treats the project as "removed" and deletes it, which the rules refuse (a non-owner's delete, or a delete of a missing document); queued again, every later save failed.
2. Records the prune on every save in flight (v0.29.1). Such a save captured its data before the prune: its acknowledgement installs its result without the pruned project, and if it fails, its data is queued again without it. Before v0.29.1 an acknowledgement landing after the prune put the project back in the baseline, and the next save's refused delete failed every later save.
3. Dispatches `new CustomEvent('ganttapp:project-revoked', { detail: { projectId } })`.

The same path runs for a project deleted elsewhere: its listener is refused the same way. In emulator tests (v0.29.1) an open listener was not refused by the revoke or the deletion itself, only at the next re-subscription (any add, copy, import or delete) or the next change pushed to its releases; production may differ.

Handlers:
- `AppDataContext` listens (gated on `storage.mode === 'cloud'`) and removes the project and its releases from in-memory state.
- `useSnapshots` listens (ungated — driver is sole dispatcher; ungated keeps the hook free of `useStorage` dependency cascade) and removes snapshots for the project.

Known limitation: a save in flight that writes to the revoked project fails once with permission-denied; its data is queued again without the project, and the next save succeeds. The error reaches the user through the `onSaveResult` channel, which renders **only** in Settings → Storage as "Cloud sync error: …" (v17.3.2) — a user on any other tab sees nothing.

### Save-Side and Real-Time UID Guards (v0.27.0, I1a)

The driver imports `auth` from `src/lib/firebase` and checks `auth?.currentUser?.uid !== this.uid` at six points:
- `subscribeToProject` success callback (discard stale data after user switch)
- After each async boundary in `loadAppData` (returns `null`)
- After each async boundary in `loadSnapshots` (returns `[]`)
- After each async boundary in `loadSnapshotsStrict` (rejects with `SnapshotsNotLoadedError`)
- At the top of `startDeferred` (a deferred listener does not open for another user)
- At the top of `executeSave` and in the catch-block re-queue branch (prevents an infinite save-fail loop when a pending save would otherwise fire under the new user's auth token)

### `useBufferedField` Hook (v0.27.0, A3)

Shared hook in `src/shared/hooks/useBufferedField.ts` for controlled text inputs that write to cloud storage. Commits on **blur, Enter, or unmount** (if focused AND draft differs from stored value). Escape reverts and clears focus. Refs (kept current via a render-effect, not direct assignment during render — `react-hooks/refs`) hold the latest values for the unmount-cleanup, which has empty deps to avoid re-registering on every render.

In use at:
- `ChartSettings.tsx` — Prepared By
- `DefaultLegendLabelsSection.tsx` — 5 default legend labels (via a `BufferedLabelInput` sub-component)
- `ExportAttributionSection.tsx` — Name + Identifier

Explicitly NOT used at: the inline chart editors (`ChartLegend.tsx`, `useChartEditing.ts`, `InlineTextEditor.tsx`, `InlineDateEditor.tsx`) — these are per-project and shared with collaborators; they need different conflict-resolution semantics. v0.28.16 gave them commit-on-blur directly (blur only — not Enter-or-unmount, and with an invalid date discarded rather than sanitised to `''`, which is what `useBufferedField` would do to a REQUIRED date field); adopting the hook itself remains deferred. `InlineDateEditor.tsx` was missing from this list until v0.28.16.

## Snapshot Architecture (v7.0)

Snapshots provide read-only historical records of release plans, stored separately from live data.

### Effective Props Pattern

`useEffectiveChartProps` computes "effective" props depending on whether a snapshot is active:

```
effectiveReleases   = activeSnapshot?.releases          ?? visibleReleases
effectiveColors     = activeSnapshot?.chartColors        ?? chartColors
effectiveLabels     = activeSnapshot?.legendLabels       ?? currentLabels (incl. mostLikelyLine)
effectivePreparedBy = activeSnapshot?.preparedBy         ?? preparedBy
effectiveFinishDate = activeSnapshot?.projectFinishDate  ?? project.finishDate
datePreparedOverride = activeSnapshot ? formatTimestamp(snapshot.timestamp) : undefined
readOnly             = isViewingSnapshot
```

GanttChart receives the same props regardless of data source. It does not know whether data comes from live state or a snapshot.

### Read-Only Mode

When `readOnly=true`:
- All inline editing disabled (release names, dates, legend labels)
- Cursor changes from pointer to default on editable elements
- Read-only banner displayed below the chart (not above, to prevent layout shift)
- Chart Settings remain functional (display settings are view preferences, not data)

### Snapshot Lifecycle

```
Save: Current view → window.prompt() → structuredClone(releases) → addSnapshot() → storage
View: Click chip → setActiveSnapshotId → effective props swap → chart re-renders
Delete: Click trash → ConfirmDialog (v13.1, replaced window.confirm) → deleteSnapshot() → reset to Current
Cascade: Delete project → deleteSnapshotsForProject() → all project snapshots removed → then the project (v0.39.1: snapshots first; a failure keeps the project)
Export: loadSnapshots() → included in JSON alongside AppData
Import: parseImportedData() → validateSnapshot() each → saveSnapshots()
```

### Smart Import Flow (v0.24.0)

```
File picked → readFileAsText → parseImportedData → detectImportConflicts
                                                          │
                ┌─────────────────────────────────────────┼──────────────────────────┐
                │                                         │                          │
       Fast Path 1                              Fast Path 2                Show preview
  (project-export, 0 conflicts)         (replace-all shape, empty WS)      (all other cases)
                │                          AND !appDataLoading                       │
                │                                         │                          │
                ▼                                         ▼                          │
         applyMergeDecisions(_,_,[])            applyReplaceAll(imported)            │
                │                                         │                          │
                │                                         │                          ▼
                │                                         │              ImportPreviewSection
                │                                         │              (between toolbar + list)
                │                                         │                          │
                │                                         │              User edits decisions, clicks
                │                                         │              Confirm Merge / Replace All Data
                │                                         │                          │
                │                                         │                          ▼
                │                                         │              handleConfirmMerge —
                │                                         │              pre-async early-exit guard
                │                                         │              (detectImportConflicts +
                │                                         │              conflictsEqual vs preview)
                │                                         │                          │
                │                                         │              ┌───────────┴───────────┐
                │                                         │              │                       │
                │                                         │              │                Replace All Data
                │                                         │              │              → ConfirmDialog modal
                │                                         │              │              → confirm captures
                │                                         │              │                imported, sets
                │                                         │              │                replaceAllPending=false,
                │                                         │              │                applyReplaceAll
                │                                         │              ▼                       │
                │                                         │      applyMergeDecisions             │
                │                                         │      → setApplying(true)             │
                │                                         │      → loadSnapshots                 │
                │                                         │      → POST-AWAIT GUARD              │
                │                                         │        (authoritative; catches       │
                │                                         │         onSnapshot mid-await)        │
                │                                         │      → applyImportDecisions          │
                │                                         │        (3-pass slot-preserving)      │
                │                                         │      → updateData                    │
                │                                         │      → onReplaceSnapshots            │
                │                                         │      → replacedIdMap → rebind sel    │
                │                                         │      → showBanner(success)           │
                │                                         │                                      │
                ▼                                         ▼                                      ▼
                            showBanner({ kind: 'success' | 'error' })
                            (role="status" / role="alert", explicit dismiss, no auto-fade)
```

State machine has three permitted transitions: `showPreview`, `showBanner`, `clearImportFlow`. Banner dismiss uses the raw setter directly (not a flow transition). `importPreview` and `importBanner` are mutually exclusive. During apply: Confirm, Replace-All, Cancel, mode selector, toolbar Import label + input are all disabled.

`applyImportDecisions(existing, incoming, existingSnapshots, decisions, idGenerator?)` is the v0.24.0 replacement for `mergeImportedProjects`. Self-contained: recomputes conflicts internally. Slot-preserves on `'replace'` (avoids cloud reorder rewrites). `'copy'` regenerates project + release IDs and top-level snapshot IDs but leaves embedded `snapshot.releases[]` untouched (frozen historical record). Missing decisions key → `'skip'` (safe-by-default).

### APPLYING Contract (v0.24.0)

`applying` means *"a file is being read OR an apply is in progress."* It disables every interactive
control in the import flow, so any path that sets it and never clears it locks the UI until reload.
The authoritative statement is the comment block at the head of `useImportState.ts`; this section is
its discoverable form, and the two are kept in agreement deliberately.

**Write sites — 3.** ⚠️ Counting rule: `setApplying(true)` matches **4 lines** across `src/`, but one
is prose inside a comment, leaving three real sites — the `handleImport` entry point, and the first
synchronous line after the `applyingRef` guard in each of the two apply functions. Setting it at the
file-pick boundary is a deliberate departure from pitfall #53's "exactly two", which is specific to a
different state library; `IMPORT-DESIGN-GUIDE.md` places the write at that boundary for Context-based
apps.

**Reset sites — 4 categories, 5 call sites.** ⚠️ Counting rule: `setApplying(false)` matches **6
lines** across `src/`, of which only **5** are call sites — the sixth is prose in
`changelog-data.tsx`. Every terminal path must go through one of these four:

| category | covers |
|---|---|
| `showBanner` | pre-apply errors, drift-abort, apply failure, apply success |
| `showPreview` | the file resolves to a preview |
| `clearImportFlow` | `handleImportCancel` (defensive) |
| `try`/`finally` in both apply functions | the primary reset — one category, two call sites |

**Risk.** A new terminal path that bypasses all four locks the UI permanently. This is the reason the
contract is written down rather than inferred.

**Same-tick reentrancy.** `applyingRef` is the definitive guard inside the apply functions, immune to
stale closure because a ref is read synchronously at call time. The `if (applying) return` checks in
the confirm handlers are a belt-and-braces UI guard and *are* stale-closure-prone on the same tick,
before React commits. `readerPendingRef` guards the file-read window specifically.

⚠️ **`docs/SPEC_DEVIATIONS.md` is a deviations register and does not carry this contract.** The two
places it lives are the block in `useImportState.ts` and this section; the pointers in
`useImportState.ts` and `ProjectsTab.tsx` aim here.

## Security Architecture

### Input Validation Pipeline

```
User Input / Import File
         │
         ▼
┌─────────────────────┐
│   Type Validation   │  typeof checks, Array.isArray()
└─────────────────────┘
         │
         ▼
┌─────────────────────┐
│  Format Validation  │  Regex patterns, date ranges
└─────────────────────┘
         │
         ▼
┌─────────────────────┐
│    Sanitization     │  Control char removal, length limits
└─────────────────────┘
         │
         ▼
┌─────────────────────┐
│ Whitelist Validation│  Preset names, settings values
└─────────────────────┘
         │
         ▼
    Validated Data
```

### Cloud Read Checks (v0.29.10)

Any editor of a shared project can write its documents, so the cloud read path does not trust them.
- **Load time, shape only.** `src/shared/utils/cloud-load-guards.ts`, called by the converters in
  `firestore-converters.ts`, sets aside a release whose dates are not date strings, a snapshot whose
  releases are not a list, and any optional field of the wrong type, and loads the rest. It never
  throws and never writes. It does **not** check the 2000–2050 range: `duplicateRelease` writes
  dates past 2050, and the cloud save writes state back, so a stricter check would drop the user's
  own releases at the next save.
- **Point of use, the date range.** `clampChartSpan` (`src/shared/utils/dates.ts`) limits the
  chart's axis to 2000–2250, which bounds the month, quarter and year marks it draws.
- **Containment.** `src/shared/components/ErrorBoundary.tsx` wraps the current tab in
  `pages/index.tsx`, keyed on the tab: a change of the selected project clears an error without
  restarting a healthy tab; `src/shared/components/CloudLoadNoticeBanner.tsx` names each project in which
  something was set aside, from `src/shared/storage/cloud-load-notices.ts`.
- `loadSnapshotsStrict` still refuses when a whole snapshot cannot be read, because
  `saveSnapshots` deletes every snapshot it is not given.

### Security Functions (validation.ts)

| Function | Purpose |
|----------|---------|
| `sanitizeString(str, maxLen)` | Remove control chars, trim, limit length |
| `sanitizeId(id)` | Restrict to alphanumeric + hyphens (SVG-safe) |
| `isValidHexColor(color)` | Validate hex color format |
| `sanitizeColor(color, default)` | Return valid color or default |
| `isValidDateFormat(date)` | Validate YYYY-MM-DD in 2000-2050 range |
| `validateReleaseDateChange(release, dateType, newDate)` | Shared date cross-validation (v8.0) |
| `getMostLikelyDateError(early, late, ml)` | Most Likely date form validation (v8.0) |
| `sanitizeRelease(rel)` | Full release sanitization incl. ML date (v7.1) |
| `sanitizeChartColors(colors)` | Chart colors sanitization with defaults incl. completedBar (v7.1/v9.0) |
| `sanitizeLegendLabels(labels)` | Legend labels sanitization (v7.1) |
| `sanitizeExportAttribution(attr)` | Export attribution sanitization (v11.0) |

### Import Limits (export.ts)

| Limit | Value | Purpose |
|-------|-------|---------|
| MAX_FILE_SIZE | 2MB | Prevent DoS via large files |
| MAX_PROJECTS | 50 | Prevent array exhaustion |
| MAX_RELEASES | 500 | Prevent array exhaustion |
| MAX_SNAPSHOTS | 100 | Prevent snapshot accumulation |

### Snapshot Storage Limits (`storage/snapshot-limits.ts`)

| Limit | Value | Purpose |
|-------|-------|---------|
| MAX_SNAPSHOTS_TOTAL | 100 | Cap total snapshots across all projects |
| MAX_SNAPSHOTS_PER_PROJECT | 50 | Prevent per-project bloat |

## Component Architecture

### Tab Structure

```
index.tsx (AppContent)
├── Tabs (navigation: Projects | Releases | Gantt Chart | Settings | About)
├── App-wide notices, below the tabs (v0.32.0): InvitationBanner · FirstRunBanner · LocalStorageWarningBanner · CloudLoadNoticeBanner
├── ProjectsTab (heading row + toolbar: Export All · Import · Load Sample · New Project; v0.30.0; Export All disabled, not hidden, with no projects, v0.32.0)
│   ├── useProjects (CRUD hook + cascade snapshot delete)
│   ├── ProjectTile (one per project, in a grid of up to three columns, v0.30.0)
│   ├── ProjectDialog (New Project / Edit Project, modal; the page behind is inert, v0.30.0)
│   ├── ImportPreviewSection (Smart Import inline preview, v0.24.0)
│   └── ShareDialog (cloud mode only, v11.0)
├── ReleasesTab
│   └── useReleases (CRUD hook)
├── GanttChart
│   ├── SnapshotBar (chip navigation)
│   ├── SVG chart (gridlines, labels)
│   │   └── ChartReleaseBar (per-release: bars, ML line, date labels, inline editors)
│   ├── ChartLegend (editable labels incl. Most Likely)
│   ├── Read-only banner (snapshot view)
│   └── ChartSettings (display/color/toggle options)
├── SettingsTab (v11.0, sections since v11.3/v13.7/v15.0/v16.2/v19.0)
│   ├── StorageSection (Local/Cloud radio + sign-in/sign-out; absorbed the
│   │   separate Account section, which was removed as its own component in v11.3)
│   ├── WorkWeekSection (v15.0)
│   ├── DefaultLegendLabelsSection (v16.2)
│   ├── ExportAttributionSection (v11.1)
│   ├── ExportProjectsSection (v19.0)
│   └── Notifications (local-storage warning toggle, v13.7)
├── AboutTab
└── ChangelogTab (via footer version link)
```

### State Management Pattern

1. **Global State**: `AppDataContext` provides data and updaters
2. **Auth State**: `AuthContext` provides user, sign-in/out methods (v11.0)
3. **Storage State**: `StorageContext` provides storage service, mode, switchMode (v10.0/v11.0)
4. **Feature Hooks**: `useProjects`, `useReleases`, `useSnapshots` encapsulate CRUD logic
5. **Editing Hook**: `useChartEditing` manages inline edit state for names, dates, labels
6. **Effective Props**: `useEffectiveChartProps` resolves snapshot vs live data for chart rendering
7. **Local State**: Component-specific UI state (form fields, toggles)
8. **Persistence**: Automatic save via `GanttStorageService` on every `updateData()` call
9. **Snapshot Storage**: Managed by `useSnapshots` hook through `GanttStorageService`
10. **Real-time Sync**: Cloud mode subscribes to Firestore changes via `onSnapshot` (v11.0)

## Chart Rendering

The GanttChart component renders an SVG with:

1. **Quarterly gridlines** - Dashed vertical lines at Q2, Q3, Q4 boundaries
2. **Year labels** - Year numbers at top of chart (quarter labels suppressed when too close)
3. **Release bars** - Rendered by ChartReleaseBar for each visible release:
   - **Normal releases:**
     - Solid bar: startDate → earlyFinishDate
     - Hatched bar: earlyFinishDate → lateFinishDate (SVG pattern fill)
     - Most Likely line: optional vertical line within hatched bar (v8.0)
     - Date labels below bars (with collision detection, 40px minimum spacing)
   - **In-progress releases (v16.0):**
     - Split-bar shape, same as not-started
     - Solid section uses `chartColors.inProgressBar` (customizable, default amber `#f59e0b`)
   - **Completed releases (v9.0):**
     - Single solid bar: startDate → lateFinishDate (no hatching — no uncertainty)
     - Color: `chartColors.completedBar` (customizable, default `#90ee90`)
     - Early Finish date label hidden
     - Most Likely line and label hidden
     - Only Start Date and Late Finish Date labels shown
4. **Vertical lines** - Today's date, project finish date (configurable)
5. **Legend** - Editable labels for bar types and Most Likely line (disabled in read-only mode)

### SVG Pattern for Hatching

```jsx
<defs>
  <pattern id={`hatch-${release.id}`} patternUnits="userSpaceOnUse"
           width="8" height="8" patternTransform="rotate(45)">
    <line x1="0" y1="0" x2="0" y2="8" stroke={color} strokeWidth="4" />
  </pattern>
</defs>
<rect fill={`url(#hatch-${release.id})`} ... />
```

## Testing Strategy

- **Unit Tests**: Utility functions (validation, dates, colors, export, snapshots, firestore converters)
- **Hook Tests**: Custom hooks with renderHook (useProjects, useReleases, useChartEditing, useSnapshots)
- **Component Tests**: UI components with React Testing Library
- **Storage Tests**: StorageDriver and GanttStorageService implementations (mocked Firestore)
- **Context Tests**: AuthContext, StorageContext, AppDataContext providers
- **Suite size:** run `npx vitest run` for the current test and test-file counts. A number written here goes stale within a release and nothing checks it

## Build & Deployment

```bash
npm run dev       # Development with Turbopack (hot reload)
npm run build     # Production build
npm run lint      # ESLint 9 flat config — see the baseline note below
npm run typecheck # tsc --noEmit (its own gate step since v0.28.2)
npm test          # Vitest test runner
npm run shipgate  # Full release gate: lint · typecheck · test · build
```

⚠️ `npm run lint` exits **non-zero** at its accepted baseline (`expectProblems` in
`shipgate.config.json`). **Gate on the reported problem count, never on the exit code.**

Two measurement instruments are deliberately **not** gate steps: `npm run cc`
(cognitive complexity) and `npm run mutate` (Stryker, ~59 min).

**Deployment**: Push to `main` branch triggers Vercel auto-deploy.

## Key Design Decisions

1. **localStorage default, cloud optional** - User owns their data by default; cloud is opt-in for sharing and multi-device access (v11.0)
2. **Two-layer storage abstraction** - Driver (raw I/O) + Service (app logic) allows different backends to share sanitization/validation code (v10.0)
3. **Pages Router over App Router** - Simpler, well-tested, no RSC overhead
4. **Inline SVG over chart library** - Full control, smaller bundle
5. **Feature modules** - Scales well, reduces cognitive load
6. **Defense-in-depth** - Validate on input, sanitize on load, whitelist settings
7. **Separate snapshot storage** - Isolates historical data from live data, prevents corruption risk
8. **Effective props pattern** - Chart component is data-source agnostic (live vs snapshot)
9. **Provider hierarchy** - AuthProvider outermost (no deps), StorageProvider uses auth, AppDataProvider uses storage — switching storage instance auto-reloads data (v11.0)
10. **Write-echo prevention** - Uses Firestore's `hasPendingWrites` flag for deterministic echo prevention, not time-based (v11.0)
