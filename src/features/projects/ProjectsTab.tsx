// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Projects Tab: the toolbar, the grid of project tiles, and the project dialog

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useAccountState } from '../account/lib/phase';
import { idsWithState } from '../account/lib/records';
import type { ChangeEvent } from 'react';
import { useProjects } from './useProjects';
import { ShareDialog } from './ShareDialog';
import { ProjectDialog } from './ProjectDialog';
import { ProjectTile } from './ProjectTile';
import { ProjectsToolbar } from './ProjectsToolbar';
import { ProjectsWelcome } from './ProjectsWelcome';
import { HeadingRow } from '../../shared/components/HeadingRow';
import { projectsTabPalette, paletteStyle, patchedColors } from './projectsTabPalette';
import { useAppData } from '../../context/AppDataContext';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useStorage } from '../../context/StorageContext';
import {
  exportData as exportDataUtil,
  exportSingleProject,
  isProjectArchived,
  moveAmongShown,
  projectPrefOf,
  shownProjects,
} from '../../shared/utils';
import { ImportPreviewSection } from './ImportPreviewSection';
import { useImportState } from './hooks/useImportState';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { TabType, Snapshot, Project } from '../../shared/types';
import type { ThemeColors } from '../../shared/utils/theme';
import type { CloudGanttStorageService } from '../../shared/storage';
import { leaveRefusalReason } from '../../shared/storage/firestore-sharing';
import { isSessionEndedError } from '../../shared/storage/cloud-data-not-loaded';

interface ProjectsTabProps {
  selectedProjectId: string;
  setSelectedProjectId: (id: string) => void;
  setActiveTab: (tab: TabType) => void;
  draggedProjectId: string | null;
  onProjectDragStart: (id: string) => void;
  /** `shownIds`: the tiles on screen, in order. A drag moves among those, past any hidden project. */
  onProjectDragOver: (e: React.DragEvent, id: string, shownIds: string[]) => void;
  onProjectDragEnd: () => void;
  onReplaceSnapshots: (snapshots: Snapshot[]) => Promise<void>;
  onChangeSnapshots: (add: Snapshot[], remove: Snapshot[]) => Promise<void>;
  /** Told what Load Sample added, after it has opened the Gantt Chart tab. */
  onSampleLoaded?: (message: string) => void;
  /** Says something after this tab has gone: its own status region goes with it. */
  onAnnounce?: (message: string) => void;
}

// `fromWelcome`: opened from the Welcome panel's Create New Project, so focus goes back there while the panel stays.
type DialogState = { mode: 'new'; fromWelcome?: boolean } | { mode: 'edit'; projectId: string } | null;

/** Where focus goes once the tiles have re-rendered. */
type PendingFocus =
  | { kind: 'open'; projectId: string }
  | { kind: 'icon'; projectId: string; label: 'Delete project' | 'Leave project' | 'Archive project' | 'Unarchive project' }
  | { kind: 'move'; projectId: string; direction: 'earlier' | 'later' }
  | { kind: 'new' };

interface ImportBannerProps {
  kind: 'error' | 'success';
  text: string;
  dark: boolean;
  colors: ThemeColors;
  onDismiss: () => void;
}

// v0.24.0 — the import result banner (success/error). Explicit dismiss, no auto-fade.
function ImportResultBanner({ kind, text, dark, colors, onDismiss }: ImportBannerProps) {
  const isError = kind === 'error';
  const tint = isError
    ? (dark ? 'rgba(239, 68, 68, 0.15)' : '#fef2f2')
    : (dark ? 'rgba(16, 185, 129, 0.15)' : '#ecfdf5');
  return (
    <div
      role={isError ? 'alert' : 'status'}
      style={{
        marginBottom: '1rem',
        padding: '0.75rem 1rem',
        background: tint,
        border: `1px solid ${isError ? '#ef4444' : '#10b981'}`,
        borderRadius: '6px',
        color: colors.text,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '0.75rem',
      }}
    >
      <span>{text}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        style={{
          padding: '0.25rem 0.6rem',
          background: 'transparent',
          color: colors.text,
          border: `1px solid ${colors.border}`,
          borderRadius: '4px',
          cursor: 'pointer',
          fontSize: '0.85rem',
        }}
      >
        Dismiss
      </button>
    </div>
  );
}

/** The element a pending focus names, if it is on screen and can take focus. */
function focusTarget(root: HTMLElement, pending: PendingFocus, newProject: HTMLElement | null): HTMLElement | null {
  if (pending.kind === 'new') return newProject;
  const tile = root.querySelector(`[data-project-tile="${pending.projectId}"]`);
  if (!tile) return null;
  if (pending.kind === 'open') return tile.querySelector<HTMLElement>('.pt-open');
  if (pending.kind === 'icon') return tile.querySelector<HTMLElement>(`button[aria-label="${pending.label}"]`);
  // The pressed Move button keeps focus; at an end it is disabled, so its partner takes it.
  const pressed = tile.querySelector<HTMLButtonElement>(`button[data-move="${pending.direction}"]`);
  if (pressed && !pressed.disabled) return pressed;
  const partner = pending.direction === 'earlier' ? 'later' : 'earlier';
  return tile.querySelector<HTMLElement>(`button[data-move="${partner}"]`);
}

/** Where focus goes when a tile leaves: the next shown tile, else the previous, else New Project. */
function focusAfterTileLeaves(shown: Project[], leavingId: string): PendingFocus {
  const i = shown.findIndex(p => p.id === leavingId);
  const neighbour = shown[i + 1] ?? shown[i - 1];
  return neighbour ? { kind: 'open', projectId: neighbour.id } : { kind: 'new' };
}

export function ProjectsTab({
  selectedProjectId,
  setSelectedProjectId,
  setActiveTab,
  draggedProjectId,
  onProjectDragStart,
  onProjectDragOver,
  onProjectDragEnd,
  onReplaceSnapshots,
  onChangeSnapshots,
  onSampleLoaded,
  onAnnounce,
}: ProjectsTabProps) {
  const { data, updateData, globalWorkDays, loading, reloading, beginImport } = useAppData();
  const { moveRunning } = useAccountState();
  // An import must not judge the workspace while the account is being read, under the open page or not, or while a move
  // is writing to it.
  const appDataLoading = loading || reloading || moveRunning;
  const { colors, resolvedTheme } = useTheme();
  const { user } = useAuth();
  const { storage } = useStorage();
  const baseFieldId = useId();
  const importIdPrefix = `${baseFieldId}-import`;
  const headingId = `${baseFieldId}-heading`;
  const showArchivedId = `${baseFieldId}-show-archived`;
  const palette = projectsTabPalette(resolvedTheme);
  const tabColors = patchedColors(colors, palette);
  const rootRef = useRef<HTMLDivElement>(null);
  const newProjectRef = useRef<HTMLButtonElement>(null);
  const pendingFocusRef = useRef<PendingFocus | null>(null);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [shareProjectId, setShareProjectId] = useState<string | null>(null);
  const [deleteConfirmProjectId, setDeleteConfirmProjectId] = useState<string | null>(null);
  // v0.38.3 (A-01): Leave project — the confirm, the write in progress, and what came of it.
  const [leaveConfirmProjectId, setLeaveConfirmProjectId] = useState<string | null>(null);
  const [leaveInProgress, setLeaveInProgress] = useState(false);
  const [leaveBanner, setLeaveBanner] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);
  const [status, setStatus] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [colorPopoverFor, setColorPopoverFor] = useState<string | null>(null);
  const isCloudMode = storage.mode === 'cloud';
  // Read once per place shown: a copy is kept only while signed in, and seen only signed out.
  const keptCopies = useMemo(() => (isCloudMode ? new Set<string>() : idsWithState('kept')), [isCloudMode]);
  const isOwner = (project: Project) => Boolean(user && project.owner === user.uid);
  // v0.38.3 (A-01): Leave is offered on a cloud project whose `owner` field is
  // not this user. By the owner FIELD, never a role: a member given the role
  // 'owner' who is not the owner may still leave. A project in the cloud list
  // is one this user is a member of (the list query asks for exactly that).
  const canLeave = (project: Project) => Boolean(isCloudMode && user && project.owner !== user.uid);
  const {
    projectName,
    setProjectName,
    projectFinishDate,
    setProjectFinishDate,
    projectWorkDays,
    setProjectWorkDays,
    addProject,
    addSampleProject,
    updateProject,
    deleteProject,
    startEditProject,
    cancelEditProject,
    cloneProject,
    setProjectColor,
    setProjectArchived
  } = useProjects();

  const prefs = data.projectPrefs;
  const archivedCount = data.projects.filter(p => isProjectArchived(prefs, p.id)).length;
  if (showArchived && archivedCount === 0) setShowArchived(false);
  // What this person sees. Reordering, focus and counts on this tab read this
  // list; a save always gets the full one.
  const shown = shownProjects(data.projects, prefs, showArchived);

  // A dialog takes over, or the tile has gone: the popover must not come back with it.
  const dialogOpen = Boolean(dialog || shareProjectId || deleteConfirmProjectId || leaveConfirmProjectId);
  if (colorPopoverFor && (dialogOpen || !shown.some(p => p.id === colorPopoverFor))) {
    setColorPopoverFor(null);
  }

  // Focus moves the tiles cannot make themselves: after a delete or a move,
  // once the list has re-rendered.
  useEffect(() => {
    const pending = pendingFocusRef.current;
    const root = rootRef.current;
    if (!pending || !root) return;
    pendingFocusRef.current = null;
    focusTarget(root, pending, newProjectRef.current)?.focus();
  });

  // v19.0 — Per-tile export downloads a single-project JSON file (no global settings).
  const handleExportProject = async (projectId: string) => {
    await exportSingleProject(projectId, data, storage, {
      storageMode: storage.mode,
      uid: user?.uid,
    });
  };

  const handleExport = async () => {
    const allSnapshots = await storage.loadSnapshots();
    exportDataUtil(data, allSnapshots, {
      account: storage.mode === 'cloud',
    });
  };

  // v0.26.0 — Smart Import state machine extracted to useImportState hook (pitfall #59).
  // NOTE: ProjectsTab unmounts on tab switch — preview state is lost on navigation.
  // Known limitation; do not lift state up to compensate. The state-machine spec
  // is the APPLYING Contract section of ARCHITECTURE.md.
  const {
    importPreview,
    importBanner,
    replaceAllPending,
    applying,
    setImportBanner,
    openReplaceAllConfirm,
    cancelReplaceAllConfirm,
    handleConfirmReplaceAll,
    handleImport,
    handleConfirmMerge,
    handleImportCancel,
    onModeChange,
    onDecisionChange,
  } = useImportState({
    data,
    storage,
    updateData,
    onReplaceSnapshots,
    onChangeSnapshots,
    beginImport,
    selectedProjectId,
    setSelectedProjectId,
    appDataLoading,
    ownerUid: isCloudMode ? user?.uid : undefined,
  });

  const openNewProject = (fromWelcome = false) => {
    cancelEditProject(); // start from an empty draft
    setDialog({ mode: 'new', fromWelcome });
  };

  const openEditProject = (project: Project) => {
    startEditProject(project);
    setDialog({ mode: 'edit', projectId: project.id });
  };

  const closeDialog = () => {
    cancelEditProject();
    setDialog(null);
  };

  const saveDialog = () => {
    if (dialog?.mode === 'edit') updateProject();
    else addProject(selectedProjectId, setSelectedProjectId);
    setDialog(null);
  };

  const dialogOpener = (): HTMLElement | null => {
    if (dialog?.mode === 'edit') {
      const edit = rootRef.current?.querySelector<HTMLElement>(
        `[data-project-tile="${dialog.projectId}"] button[aria-label="Edit project"]`,
      );
      if (edit) return edit;
    }
    if (dialog?.mode === 'new' && dialog.fromWelcome) {
      const create = rootRef.current?.querySelector<HTMLElement>('[data-sf="empty"] .pt-btn-primary');
      if (create) return create;
    }
    return newProjectRef.current;
  };

  // A reorder moves a tile among the shown ones and saves the whole list; a
  // hidden project keeps its slot.
  const moveProject = (project: Project, direction: -1 | 1) => {
    const shownIds = shown.map(p => p.id);
    const to = shownIds.indexOf(project.id) + direction;
    const projects = moveAmongShown(data.projects, shownIds, project.id, to);
    if (projects === data.projects) return;
    setColorPopoverFor(null);
    updateData({ ...data, projects });
    pendingFocusRef.current = { kind: 'move', projectId: project.id, direction: direction < 0 ? 'earlier' : 'later' };
    setStatus(`"${project.name}" moved to position ${to + 1} of ${shownIds.length}.`);
  };

  const openProject = (project: Project) => {
    if (isProjectArchived(prefs, project.id)) {
      if (!setProjectArchived(project.id, false)) return;
      onAnnounce?.(`Unarchived "${project.name}" and opened its releases.`);
    }
    setSelectedProjectId(project.id);
    setActiveTab('releases');
  };

  const archiveProject = (project: Project) => {
    if (!setProjectArchived(project.id, true)) return;
    setColorPopoverFor(null);
    if (showArchived) {
      pendingFocusRef.current = { kind: 'icon', projectId: project.id, label: 'Unarchive project' };
      setStatus(`Archived "${project.name}".`);
      return;
    }
    pendingFocusRef.current = focusAfterTileLeaves(shown, project.id);
    setStatus(`Archived "${project.name}". Show archived (${archivedCount + 1}) lists it.`);
  };

  const unarchiveProject = (project: Project) => {
    if (!setProjectArchived(project.id, false)) return;
    pendingFocusRef.current = { kind: 'icon', projectId: project.id, label: 'Archive project' };
    setStatus(`Unarchived "${project.name}".`);
  };

  const confirmDelete = (projectId: string) => {
    // The tile stays while its snapshots are removed (v0.39.1), and for good
    // when the delete is refused or fails: until it leaves, focus goes back to
    // its Delete. It moves on in the same tick as the project leaves the data.
    pendingFocusRef.current = { kind: 'icon', projectId, label: 'Delete project' };
    const afterLeave = focusAfterTileLeaves(shown, projectId);
    // v0.28.10 backstop — see pages/index.tsx.
    deleteProject(projectId, selectedProjectId, setSelectedProjectId, () => {
      pendingFocusRef.current = afterLeave;
    }).catch(err => console.error('Delete project failed:', err));
    setDeleteConfirmProjectId(null);
  };

  // v0.38.3 (A-01), after Scheduler's handleLeave: the write, then the project
  // leaves this browser without the cloud delete (the rules refuse a member's
  // delete), and its view. The storage service holds every save while it
  // writes, and evicts the project through ganttapp:project-revoked, as when
  // the owner removes a member. A refusal is always shown, never swallowed:
  // it is also what would show a rollback of the landing page's Leave rule.
  // Once the session has ended there is nobody to tell (v0.40.6): not the
  // next person, whose selection this would also change.
  const confirmLeave = async (project: Project) => {
    setLeaveInProgress(true);
    setLeaveBanner(null);
    try {
      await (storage as CloudGanttStorageService).leaveProject(project.id);
    } catch (error) {
      if (isSessionEndedError(error)) return;
      pendingFocusRef.current = { kind: 'icon', projectId: project.id, label: 'Leave project' };
      setLeaveBanner({
        kind: 'error',
        text: `You couldn’t leave “${project.name}”: ${leaveRefusalReason(error)}. Nothing was changed.`,
      });
      return;
    } finally {
      setLeaveInProgress(false);
      setLeaveConfirmProjectId(null);
    }
    pendingFocusRef.current = focusAfterTileLeaves(shown, project.id);
    // The selection falls back to the first project shown (pages/index.tsx).
    if (selectedProjectId === project.id) setSelectedProjectId('');
    setLeaveBanner({ kind: 'success', text: `You left “${project.name}”.` });
  };

  // The toolbar's Load Sample and the Welcome panel's Load Sample Project both call this (contract §7 "Load Sample").
  const loadSample = () => {
    const sample = addSampleProject();
    setSelectedProjectId(sample.id);
    setActiveTab('chart');
    onSampleLoaded?.(`Added “${sample.name}” to your projects and opened it.`);
  };

  const deleteTarget = deleteConfirmProjectId
    ? data.projects.find(p => p.id === deleteConfirmProjectId)
    : undefined;
  const leaveTarget = leaveConfirmProjectId && isCloudMode
    ? data.projects.find(p => p.id === leaveConfirmProjectId)
    : undefined;
  const shareTarget = shareProjectId && isCloudMode
    ? data.projects.find(p => p.id === shareProjectId)
    : undefined;

  return (
    <div ref={rootRef} className="pt-root" style={paletteStyle(palette)}>
      {/* The frame's heading row (FRAME26, v0.34.0): the page's h1 and the toolbar. It stays inside this tab, and so
          inside the tab's error boundary, because the toolbar's state lives here. */}
      <HeadingRow
        id={headingId}
        className="pt-head"
        toolbar={
          <ProjectsToolbar
            hasProjects={data.projects.length > 0}
            applying={applying || appDataLoading}
            newProjectRef={newProjectRef}
            onExportAll={handleExport}
            onImport={handleImport}
            onLoadSample={loadSample}
            onNewProject={() => openNewProject()}
          />
        }
      >
        Projects
      </HeadingRow>

      {/* The collection's filter row (contract §3, `data-sf="filters"`): 16 px below the heading row. */}
      {archivedCount > 0 && (
        <div className="sf-below" data-sf="filters">
          <label className="pt-check" htmlFor={showArchivedId}>
            <input
              type="checkbox"
              id={showArchivedId}
              name="showArchived"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
            />
            Show archived ({archivedCount})
          </label>
        </div>
      )}

      {/* v0.24.0 — Smart Import preview, rendered between toolbar and project list. */}
      {importPreview && (
        <ImportPreviewSection
          imported={importPreview.imported}
          conflicts={importPreview.conflicts}
          decisions={importPreview.decisions}
          mode={importPreview.mode}
          applying={applying}
          waiting={appDataLoading}
          idPrefix={importIdPrefix}
          colors={tabColors}
          noteColor={palette.note}
          onModeChange={onModeChange}
          onDecisionChange={onDecisionChange}
          onConfirm={handleConfirmMerge}
          onRequestReplaceAll={openReplaceAllConfirm}
          onCancel={handleImportCancel}
          dismissalSuppressed={replaceAllPending}
        />
      )}

      {importBanner && (
        <ImportResultBanner
          kind={importBanner.kind}
          text={importBanner.text}
          dark={resolvedTheme === 'dark'}
          colors={tabColors}
          onDismiss={() => setImportBanner(null)}
        />
      )}

      {leaveBanner && (
        <ImportResultBanner
          kind={leaveBanner.kind}
          text={leaveBanner.text}
          dark={resolvedTheme === 'dark'}
          colors={tabColors}
          onDismiss={() => setLeaveBanner(null)}
        />
      )}

      <p className="pt-sr-only" aria-live="polite" aria-atomic="true">{status}</p>

      {data.projects.length === 0 && (
        <ProjectsWelcome onCreate={() => openNewProject(true)} onLoadSample={loadSample} />
      )}
      {/* Every project archived (contract §7): one plain line, 16 px below the filter row. Not the Welcome panel. */}
      {data.projects.length > 0 && shown.length === 0 && (
        <p className="pt-empty sf-below" data-sf="empty">{`All projects are archived. Select "Show archived (${archivedCount})" to see them.`}</p>
      )}
      {shown.length > 0 && (
        <ul className="sf-tiles" data-sf="tiles" aria-labelledby={headingId}>
          {shown.map((project, index) => (
            <ProjectTile
              key={project.id}
              project={project}
              index={index}
              count={shown.length}
              releaseCount={data.releases.filter(r => r.projectId === project.id).length}
              globalWorkDays={globalWorkDays}
              color={projectPrefOf(prefs, project.id).color}
              archived={isProjectArchived(prefs, project.id)}
              colorOpen={colorPopoverFor === project.id}
              // In cloud mode only the owner may delete or share a project.
              canDelete={!isCloudMode || isOwner(project)}
              canShare={isCloudMode && isOwner(project)}
              canLeave={canLeave(project)}
              kept={keptCopies.has(project.id)}
              onLeave={() => setLeaveConfirmProjectId(project.id)}
              dragging={draggedProjectId === project.id}
              onOpen={() => openProject(project)}
              onDelete={() => setDeleteConfirmProjectId(project.id)}
              onShare={() => setShareProjectId(project.id)}
              onExport={() => handleExportProject(project.id)}
              onEdit={() => openEditProject(project)}
              onClone={() => {
                // v0.28.10 backstop — see pages/index.tsx.
                cloneProject(project.id)
                  .catch(err => console.error('Clone project failed:', err));
              }}
              onArchive={() => archiveProject(project)}
              onUnarchive={() => unarchiveProject(project)}
              onColorOpenChange={(open) => setColorPopoverFor(open ? project.id : null)}
              onPickColor={(color) => setProjectColor(project.id, color)}
              onMove={(direction) => moveProject(project, direction)}
              onDragStart={() => onProjectDragStart(project.id)}
              onDragOver={(e) => onProjectDragOver(e, project.id, shown.map(p => p.id))}
              onDragEnd={onProjectDragEnd}
            />
          ))}
        </ul>
      )}

      {dialog && (
        <ProjectDialog
          mode={dialog.mode}
          name={projectName}
          onNameChange={setProjectName}
          finishDate={projectFinishDate}
          onFinishDateChange={setProjectFinishDate}
          workDays={projectWorkDays}
          onWorkDaysChange={setProjectWorkDays}
          globalWorkDays={globalWorkDays}
          onSave={saveDialog}
          onCancel={closeDialog}
          returnFocusTo={dialogOpener}
          colors={colors}
          palette={palette}
        />
      )}

      {/* Share dialog (cloud mode only) */}
      {shareProjectId && shareTarget && (
        <ShareDialog
          projectId={shareProjectId}
          projectName={shareTarget.name}
          cloudStorage={storage as CloudGanttStorageService}
          onClose={() => setShareProjectId(null)}
        />
      )}

      {/* Delete project confirmation modal */}
      {deleteTarget && (
        <ConfirmDialog
          modal
          title="Delete Project"
          message={`Delete project "${deleteTarget.name}"? This will also delete all its releases.`}
          colors={tabColors}
          buttons={[
            {
              label: 'Cancel',
              variant: 'secondary',
              onClick: () => setDeleteConfirmProjectId(null),
            },
            {
              label: 'Delete',
              variant: 'danger',
              onClick: () => confirmDelete(deleteTarget.id),
            },
          ]}
        />
      )}

      {/* v0.38.3 (A-01) — Leave project confirmation modal */}
      {leaveTarget && (
        <ConfirmDialog
          modal
          title="Leave this project?"
          message={`You will no longer see “${leaveTarget.name}” or be able to open it. Its owner can add you back at any time, without asking you.`}
          colors={tabColors}
          buttons={[
            {
              label: 'Cancel',
              variant: 'secondary',
              disabled: leaveInProgress,
              onClick: () => setLeaveConfirmProjectId(null),
            },
            {
              label: 'Leave project',
              variant: 'danger',
              disabled: leaveInProgress,
              onClick: () => { void confirmLeave(leaveTarget); },
            },
          ]}
        />
      )}

      {/* v0.24.0 — Replace-All confirmation modal. Gated on replaceAllPending &&
          importPreview !== null so it can never render without an active preview. */}
      {replaceAllPending && importPreview && (
        <ConfirmDialog
          modal
          onEscape={cancelReplaceAllConfirm}
          title="Replace All Data"
          message="This will replace all existing projects, releases, snapshots, and settings with the contents of this file. This cannot be undone. Export your current data first if you want to keep it."
          colors={tabColors}
          buttons={[
            {
              label: 'Cancel',
              variant: 'secondary',
              onClick: cancelReplaceAllConfirm,
            },
            {
              label: 'Replace',
              variant: 'danger',
              disabled: appDataLoading,
              onClick: handleConfirmReplaceAll,
            },
          ]}
        />
      )}
    </div>
  );
}
