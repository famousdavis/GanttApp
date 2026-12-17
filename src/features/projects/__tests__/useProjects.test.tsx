// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { ReactNode } from 'react';
import * as AppDataModule from '../../../context/AppDataContext';
import * as StorageModule from '../../../context/StorageContext';
import * as AuthModule from '../../../context/AuthContext';
import { AppDataProvider, useAppData } from '../../../context/AppDataContext';
import { StorageProvider, useStorage } from '../../../context/StorageContext';
import { AuthProvider } from '../../../context/AuthContext';
import { useProjects, buildCloneCandidateName } from '../useProjects';
import { validateLoadedData } from '../../../shared/utils/storage';
import { MAX_NAME_LENGTH } from '../../../shared/utils/validation';
import { AppData } from '../../../shared/types/app';
import { Project, Release } from '../../../shared/types/models';

// Mock firebase modules
vi.mock('../../../lib/firebase', () => ({
  auth: null,
  db: null,
  isFirebaseAvailable: false,
  getSendInvitationEmail: () => null,
  getClaimPendingInvitations: () => null,
  getRevokeInvite: () => null,
  getResendInvite: () => null,
}));

const mockOnAuthStateChanged = vi.fn();
vi.mock('firebase/auth', () => {
  class MockGoogleAuthProvider { addScope = vi.fn(); }
  class MockOAuthProvider { addScope = vi.fn(); constructor(_id: string) {} }
  return {
    onAuthStateChanged: (...args: unknown[]) => mockOnAuthStateChanged(...args),
    signInWithPopup: vi.fn(),
    signOut: vi.fn(),
    GoogleAuthProvider: MockGoogleAuthProvider,
    OAuthProvider: MockOAuthProvider,
  };
});

vi.mock('firebase/firestore', () => ({
  doc: vi.fn(),
  setDoc: vi.fn(),
  collection: vi.fn(),
  writeBatch: vi.fn(() => ({ set: vi.fn(), commit: vi.fn().mockResolvedValue(undefined) })),
}));

function wrapper({ children }: { children: ReactNode }) {
  return <AuthProvider><StorageProvider><AppDataProvider>{children}</AppDataProvider></StorageProvider></AuthProvider>;
}

function makeProject(overrides: Partial<Project> = {}): Project {
  return {
    id: 'p1',
    name: 'Test Project',
    ...overrides,
  };
}

function makeRelease(overrides: Partial<Release> = {}): Release {
  return {
    id: 'r1',
    projectId: 'p1',
    name: 'Release 1',
    startDate: '2026-01-01',
    earlyFinishDate: '2026-03-01',
    lateFinishDate: '2026-06-01',
    ...overrides,
  };
}

function seedData(data: AppData) {
  localStorage.setItem('ganttAppData', JSON.stringify(data));
}

/** Renders useProjects alongside useAppData so we can wait for async data load. */
function renderProjectsHook() {
  return renderHook(() => {
    const projects = useProjects();
    const { data, updateData } = useAppData();
    return { ...projects, data, updateData };
  }, { wrapper });
}

describe('useProjects', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    mockOnAuthStateChanged.mockImplementation((_auth: unknown, callback: (user: null) => void) => {
      callback(null);
      return vi.fn();
    });
  });

  describe('initial state', () => {
    it('initializes with empty projectName', () => {
      const { result } = renderHook(() => useProjects(), { wrapper });
      expect(result.current.projectName).toBe('');
    });

    it('initializes with empty projectFinishDate', () => {
      const { result } = renderHook(() => useProjects(), { wrapper });
      expect(result.current.projectFinishDate).toBe('');
    });

    it('initializes with null editingProjectId', () => {
      const { result } = renderHook(() => useProjects(), { wrapper });
      expect(result.current.editingProjectId).toBeNull();
    });
  });

  describe('addProject', () => {
    it('adds project with generated id and trimmed name', () => {
      const { result } = renderHook(() => useProjects(), { wrapper });
      const setSelectedProjectId = vi.fn();

      act(() => {
        result.current.setProjectName('  New Project  ');
      });

      act(() => {
        result.current.addProject('', setSelectedProjectId);
      });

      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      expect(stored.projects).toHaveLength(1);
      expect(stored.projects[0].name).toBe('New Project');
      expect(stored.projects[0].id).toBeTruthy();
    });

    it('omits owner field in local mode (v0.20.1)', () => {
      // Regression for v0.20.1: addProject only seeds `owner` in cloud mode.
      // Local mode stores plain Project objects with no owner.
      const { result } = renderHook(() => useProjects(), { wrapper });
      const setSelectedProjectId = vi.fn();

      act(() => {
        result.current.setProjectName('Local-mode Project');
      });

      act(() => {
        result.current.addProject('', setSelectedProjectId);
      });

      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      expect(stored.projects[0].owner).toBeUndefined();
    });

    it('adds project with finish date when provided', () => {
      const { result } = renderHook(() => useProjects(), { wrapper });
      const setSelectedProjectId = vi.fn();

      act(() => {
        result.current.setProjectName('Project With Date');
        result.current.setProjectFinishDate('2026-12-31');
      });

      act(() => {
        result.current.addProject('', setSelectedProjectId);
      });

      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      expect(stored.projects[0].finishDate).toBe('2026-12-31');
    });

    it('adds project without finish date when not provided', () => {
      const { result } = renderHook(() => useProjects(), { wrapper });
      const setSelectedProjectId = vi.fn();

      act(() => {
        result.current.setProjectName('Project No Date');
      });

      act(() => {
        result.current.addProject('', setSelectedProjectId);
      });

      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      expect(stored.projects[0].finishDate).toBeUndefined();
    });

    it('does not add project when name is empty', () => {
      const { result } = renderHook(() => useProjects(), { wrapper });
      const setSelectedProjectId = vi.fn();

      act(() => {
        result.current.addProject('', setSelectedProjectId);
      });

      const stored = localStorage.getItem('ganttAppData');
      if (stored) {
        expect(JSON.parse(stored).projects).toHaveLength(0);
      }
    });

    it('does not add project when name is whitespace only', () => {
      const { result } = renderHook(() => useProjects(), { wrapper });
      const setSelectedProjectId = vi.fn();

      act(() => {
        result.current.setProjectName('   ');
      });

      act(() => {
        result.current.addProject('', setSelectedProjectId);
      });

      const stored = localStorage.getItem('ganttAppData');
      if (stored) {
        expect(JSON.parse(stored).projects).toHaveLength(0);
      }
    });

    it('clears projectName and projectFinishDate after adding', () => {
      const { result } = renderHook(() => useProjects(), { wrapper });
      const setSelectedProjectId = vi.fn();

      act(() => {
        result.current.setProjectName('Test');
        result.current.setProjectFinishDate('2026-06-15');
      });

      act(() => {
        result.current.addProject('', setSelectedProjectId);
      });

      expect(result.current.projectName).toBe('');
      expect(result.current.projectFinishDate).toBe('');
    });

    it('auto-selects the new project when no project is selected', () => {
      const { result } = renderHook(() => useProjects(), { wrapper });
      const setSelectedProjectId = vi.fn();

      act(() => {
        result.current.setProjectName('Auto Select');
      });

      act(() => {
        result.current.addProject('', setSelectedProjectId);
      });

      expect(setSelectedProjectId).toHaveBeenCalledTimes(1);
      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      expect(setSelectedProjectId).toHaveBeenCalledWith(stored.projects[0].id);
    });

    it('does not change selection when a project is already selected', () => {
      const { result } = renderHook(() => useProjects(), { wrapper });
      const setSelectedProjectId = vi.fn();

      act(() => {
        result.current.setProjectName('Second Project');
      });

      act(() => {
        result.current.addProject('existing-id', setSelectedProjectId);
      });

      expect(setSelectedProjectId).not.toHaveBeenCalled();
    });
  });

  describe('updateProject', () => {
    it('updates project name and finish date', async () => {
      seedData({
        projects: [makeProject({ id: 'p1', name: 'Original' })],
        releases: [],
      });

      const { result } = renderProjectsHook();

      await waitFor(() => {
        expect(result.current.data.projects.length).toBe(1);
      });

      act(() => {
        result.current.startEditProject(makeProject({ id: 'p1', name: 'Original' }));
      });

      act(() => {
        result.current.setProjectName('Updated');
        result.current.setProjectFinishDate('2026-10-15');
      });

      act(() => {
        result.current.updateProject();
      });

      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      expect(stored.projects[0].name).toBe('Updated');
      expect(stored.projects[0].finishDate).toBe('2026-10-15');
    });

    // v0.40.0: a reload of the account leaves the form open over a newer project (R-G30).
    it.each([
      ['name', () => {}, {}],
      ['name', (h: ReturnType<typeof useProjects>) => h.setProjectName('Typed'), { name: 'Typed' }],
      ['finish date', (h: ReturnType<typeof useProjects>) => h.setProjectFinishDate('2026-10-15'), { finishDate: '2026-10-15' }],
      ['work week', (h: ReturnType<typeof useProjects>) => h.setProjectWorkDays([1]), { workDays: [1] }],
    ] as const)('writes only what was changed in the form, over what arrived since (%s)', async (_n, type, changed) => {
      const opened = makeProject({ id: 'p1', name: 'Opened', finishDate: '2026-01-31', workDays: [1, 2] });
      const newer = { id: 'p1', name: 'Newer', finishDate: '2026-02-28', workDays: [3, 4] };
      seedData({ projects: [opened], releases: [] });
      const { result } = renderProjectsHook();
      await waitFor(() => { expect(result.current.data.projects.length).toBe(1); });
      act(() => { result.current.startEditProject(opened); });
      act(() => { result.current.updateData({ projects: [newer], releases: [] }); });
      act(() => { type(result.current); });
      act(() => { result.current.updateProject(); });
      expect(JSON.parse(localStorage.getItem('ganttAppData')!).projects).toEqual([{ ...newer, ...changed }]);
    });

    it('removes finish date when cleared (sets undefined)', async () => {
      seedData({
        projects: [makeProject({ id: 'p1', name: 'With Date', finishDate: '2026-12-31' })],
        releases: [],
      });

      const { result } = renderProjectsHook();

      await waitFor(() => {
        expect(result.current.data.projects.length).toBe(1);
      });

      act(() => {
        result.current.startEditProject(makeProject({ id: 'p1', name: 'With Date', finishDate: '2026-12-31' }));
      });

      act(() => {
        result.current.setProjectFinishDate('');
      });

      act(() => {
        result.current.updateProject();
      });

      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      expect(stored.projects[0].finishDate).toBeUndefined();
    });

    it('does not update when name is empty', () => {
      seedData({
        projects: [makeProject({ id: 'p1', name: 'Keep This' })],
        releases: [],
      });

      const { result } = renderHook(() => useProjects(), { wrapper });

      act(() => {
        result.current.startEditProject(makeProject({ id: 'p1', name: 'Keep This' }));
      });

      act(() => {
        result.current.setProjectName('');
      });

      act(() => {
        result.current.updateProject();
      });

      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      expect(stored.projects[0].name).toBe('Keep This');
    });

    it('does not update when editingProjectId is null', () => {
      seedData({
        projects: [makeProject({ id: 'p1', name: 'Original' })],
        releases: [],
      });

      const { result } = renderHook(() => useProjects(), { wrapper });

      act(() => {
        result.current.setProjectName('Should Not Save');
      });

      act(() => {
        result.current.updateProject();
      });

      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      expect(stored.projects[0].name).toBe('Original');
    });

    it('clears form state after update', () => {
      seedData({
        projects: [makeProject({ id: 'p1', name: 'Original' })],
        releases: [],
      });

      const { result } = renderHook(() => useProjects(), { wrapper });

      act(() => {
        result.current.startEditProject(makeProject({ id: 'p1', name: 'Original' }));
      });

      act(() => {
        result.current.updateProject();
      });

      expect(result.current.projectName).toBe('');
      expect(result.current.projectFinishDate).toBe('');
      expect(result.current.editingProjectId).toBeNull();
    });

    it('leaves every other project exactly as it was', async () => {
      const bystander = makeProject({ id: 'p2', name: 'Bystander', finishDate: '2027-02-02', workDays: [2, 4] });
      seedData({
        projects: [makeProject({ id: 'p1', name: 'Target' }), bystander],
        releases: [],
      });

      const { result } = renderProjectsHook();
      await waitFor(() => expect(result.current.data.projects.length).toBe(2));

      act(() => {
        result.current.startEditProject(makeProject({ id: 'p1', name: 'Target' }));
      });
      act(() => {
        result.current.setProjectName('Target Renamed');
        result.current.setProjectFinishDate('2026-10-15');
      });
      act(() => {
        result.current.updateProject();
      });

      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      // The edited project changed...
      expect(stored.projects[0]).toEqual({ id: 'p1', name: 'Target Renamed', finishDate: '2026-10-15' });
      // ...and the other one did not.
      expect(stored.projects[1]).toEqual(bystander);
    });
  });

  describe('deleteProject', () => {
    it('removes the project from data', async () => {
      seedData({
        projects: [makeProject({ id: 'p1' }), makeProject({ id: 'p2', name: 'Second' })],
        releases: [],
      });

      const { result } = renderProjectsHook();
      const setSelectedProjectId = vi.fn();

      await waitFor(() => {
        expect(result.current.data.projects.length).toBe(2);
      });

      await act(async () => {
        await result.current.deleteProject('p1', 'p2', setSelectedProjectId);
      });

      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      expect(stored.projects).toHaveLength(1);
      expect(stored.projects[0].id).toBe('p2');
    });

    it('cascades: removes all releases belonging to deleted project', async () => {
      seedData({
        projects: [makeProject({ id: 'p1' })],
        releases: [
          makeRelease({ id: 'r1', projectId: 'p1' }),
          makeRelease({ id: 'r2', projectId: 'p1' }),
          makeRelease({ id: 'r3', projectId: 'p2' }),
        ],
      });

      const { result } = renderProjectsHook();
      const setSelectedProjectId = vi.fn();

      await waitFor(() => {
        expect(result.current.data.projects.length).toBe(1);
      });

      await act(async () => {
        await result.current.deleteProject('p1', 'p1', setSelectedProjectId);
      });

      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      expect(stored.releases).toHaveLength(1);
      expect(stored.releases[0].id).toBe('r3');
    });

    it('updates selectedProjectId to first remaining project when deleting selected', async () => {
      seedData({
        projects: [makeProject({ id: 'p1' }), makeProject({ id: 'p2', name: 'Second' })],
        releases: [],
      });

      const { result } = renderProjectsHook();
      const setSelectedProjectId = vi.fn();

      await waitFor(() => {
        expect(result.current.data.projects.length).toBe(2);
      });

      await act(async () => {
        await result.current.deleteProject('p1', 'p1', setSelectedProjectId);
      });

      expect(setSelectedProjectId).toHaveBeenCalledWith('p2');
    });

    // v0.39.1: in the cloud, the save that deletes the project's document
    // could land before the snapshot deletes, and the rules then refused them.
    describe('removes the snapshots before the project', () => {
      function renderWithStorage() {
        return renderHook(() => {
          const projects = useProjects();
          const { data, updateData } = useAppData();
          const { storage } = useStorage();
          return { ...projects, data, updateData, storage };
        }, { wrapper });
      }

      it('keeps the project, on screen and stored, until its snapshots are removed', async () => {
        seedData({ projects: [makeProject({ id: 'p1' }), makeProject({ id: 'p2', name: 'Second' })], releases: [] });
        const { result } = renderWithStorage();
        await waitFor(() => expect(result.current.data.projects.length).toBe(2));
        let finish: () => void = () => {};
        vi.spyOn(result.current.storage, 'deleteSnapshotsForProject')
          .mockReturnValue(new Promise(resolve => { finish = () => resolve([]); }));

        let done: Promise<boolean> = Promise.resolve(false);
        act(() => { done = result.current.deleteProject('p1', 'p2', vi.fn()); });

        expect(result.current.data.projects.map(p => p.id)).toEqual(['p1', 'p2']);
        expect(JSON.parse(localStorage.getItem('ganttAppData')!).projects).toHaveLength(2);

        await act(async () => { finish(); await done; });

        expect(result.current.data.projects.map(p => p.id)).toEqual(['p2']);
        expect(JSON.parse(localStorage.getItem('ganttAppData')!).projects).toHaveLength(1);
      });

      it('keeps a change made while the snapshots were being removed', async () => {
        seedData({ projects: [makeProject({ id: 'p1' }), makeProject({ id: 'p2', name: 'Second' })], releases: [] });
        const { result } = renderWithStorage();
        await waitFor(() => expect(result.current.data.projects.length).toBe(2));
        let finish: () => void = () => {};
        vi.spyOn(result.current.storage, 'deleteSnapshotsForProject')
          .mockReturnValue(new Promise(resolve => { finish = () => resolve([]); }));

        let done: Promise<boolean> = Promise.resolve(false);
        act(() => { done = result.current.deleteProject('p1', 'p2', vi.fn()); });
        // Arrives during the await, as a collaborator's change would.
        act(() => {
          const d = result.current.data;
          result.current.updateData({ ...d, projects: d.projects.map(p => p.id === 'p2' ? { ...p, name: 'Renamed' } : p) });
        });
        await act(async () => { finish(); await done; });

        expect(result.current.data.projects).toEqual([expect.objectContaining({ id: 'p2', name: 'Renamed' })]);
        expect(JSON.parse(localStorage.getItem('ganttAppData')!).projects[0].name).toBe('Renamed');
      });
    });

    it('sets selectedProjectId to empty string when deleting last project', async () => {
      seedData({
        projects: [makeProject({ id: 'p1' })],
        releases: [],
      });

      const { result } = renderProjectsHook();
      const setSelectedProjectId = vi.fn();

      await waitFor(() => {
        expect(result.current.data.projects.length).toBe(1);
      });

      await act(async () => {
        await result.current.deleteProject('p1', 'p1', setSelectedProjectId);
      });

      expect(setSelectedProjectId).toHaveBeenCalledWith('');
    });
  });

  describe('startEditProject', () => {
    it('populates form with project name and finish date', () => {
      const { result } = renderHook(() => useProjects(), { wrapper });

      act(() => {
        result.current.startEditProject(makeProject({ id: 'p1', name: 'Edit Me', finishDate: '2026-08-01' }));
      });

      expect(result.current.projectName).toBe('Edit Me');
      expect(result.current.projectFinishDate).toBe('2026-08-01');
      expect(result.current.editingProjectId).toBe('p1');
    });

    it('handles project without finish date (sets empty string)', () => {
      const { result } = renderHook(() => useProjects(), { wrapper });

      act(() => {
        result.current.startEditProject(makeProject({ id: 'p1', name: 'No Date' }));
      });

      expect(result.current.projectFinishDate).toBe('');
    });
  });

  describe('cancelEditProject', () => {
    it('clears projectName, projectFinishDate, and editingProjectId', () => {
      const { result } = renderHook(() => useProjects(), { wrapper });

      act(() => {
        result.current.startEditProject(makeProject({ id: 'p1', name: 'In Edit', finishDate: '2026-09-01' }));
      });

      expect(result.current.editingProjectId).toBe('p1');

      act(() => {
        result.current.cancelEditProject();
      });

      expect(result.current.projectName).toBe('');
      expect(result.current.projectFinishDate).toBe('');
      expect(result.current.editingProjectId).toBeNull();
    });
  });

  describe('projectWorkDays (v15.0)', () => {
    it('projectWorkDays state initializes as undefined', () => {
      const { result } = renderHook(() => useProjects(), { wrapper });
      expect(result.current.projectWorkDays).toBeUndefined();
    });

    it('addProject includes workDays when set', () => {
      const { result } = renderHook(() => useProjects(), { wrapper });
      const setSelectedProjectId = vi.fn();

      act(() => {
        result.current.setProjectName('Work Days Project');
        result.current.setProjectWorkDays([1, 2, 3, 4, 5]);
      });

      act(() => {
        result.current.addProject('', setSelectedProjectId);
      });

      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      expect(stored.projects[0].workDays).toEqual([1, 2, 3, 4, 5]);
    });

    it('addProject omits workDays when undefined', () => {
      const { result } = renderHook(() => useProjects(), { wrapper });
      const setSelectedProjectId = vi.fn();

      act(() => {
        result.current.setProjectName('No Work Days');
      });

      act(() => {
        result.current.addProject('', setSelectedProjectId);
      });

      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      expect(stored.projects[0].workDays).toBeUndefined();
    });

    it('updateProject clears workDays when state is undefined', async () => {
      seedData({
        projects: [makeProject({ id: 'p1', name: 'Has Days', workDays: [1, 2, 3] })],
        releases: [],
      });

      const { result } = renderProjectsHook();

      await waitFor(() => {
        expect(result.current.data.projects.length).toBe(1);
      });

      act(() => {
        result.current.startEditProject(makeProject({ id: 'p1', name: 'Has Days', workDays: [1, 2, 3] }));
      });

      act(() => {
        result.current.setProjectWorkDays(undefined);
      });

      act(() => {
        result.current.updateProject();
      });

      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      expect(stored.projects[0].workDays).toBeUndefined();
    });

    it('updateProject saves a work-week override set during the edit', async () => {
      seedData({
        projects: [makeProject({ id: 'p1', name: 'Weekend Crew' })],
        releases: [],
      });

      const { result } = renderProjectsHook();
      await waitFor(() => expect(result.current.data.projects.length).toBe(1));

      act(() => {
        result.current.startEditProject(makeProject({ id: 'p1', name: 'Weekend Crew' }));
      });
      act(() => {
        result.current.setProjectWorkDays([0, 6]);
      });
      act(() => {
        result.current.updateProject();
      });

      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      expect(stored.projects[0].name).toBe('Weekend Crew');
      expect(stored.projects[0].workDays).toEqual([0, 6]);
    });

    it('startEditProject populates projectWorkDays from project.workDays', () => {
      const { result } = renderHook(() => useProjects(), { wrapper });

      act(() => {
        result.current.startEditProject(makeProject({ id: 'p1', name: 'Custom Week', workDays: [0, 1, 2, 3, 4] }));
      });

      expect(result.current.projectWorkDays).toEqual([0, 1, 2, 3, 4]);
    });

    it('cancelEditProject resets projectWorkDays to undefined', () => {
      const { result } = renderHook(() => useProjects(), { wrapper });

      act(() => {
        result.current.startEditProject(makeProject({ id: 'p1', name: 'Custom', workDays: [1, 2, 3] }));
      });

      expect(result.current.projectWorkDays).toEqual([1, 2, 3]);

      act(() => {
        result.current.cancelEditProject();
      });

      expect(result.current.projectWorkDays).toBeUndefined();
    });
  });

  // ==========================================================================
  // v19.0 — cloneProject
  // ==========================================================================
  describe('cloneProject (v19.0)', () => {
    it('clones a project with " - Copy (1)" suffix on first clone', async () => {
      seedData({
        projects: [makeProject({ id: 'p1', name: 'Source' })],
        releases: [],
      });

      const { result } = renderProjectsHook();
      await waitFor(() => expect(result.current.data.projects.length).toBe(1));

      await act(async () => {
        await result.current.cloneProject('p1');
      });

      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      expect(stored.projects).toHaveLength(2);
      expect(stored.projects.map((p: Project) => p.name)).toEqual(['Source', 'Source - Copy (1)']);
    });

    it('does not propagate source.owner to the clone in local mode (v0.20.1)', async () => {
      // Regression for v0.20.1 Gap C: cloneProject must not blindly carry
      // source.owner into the clone. In local mode, owner should be omitted.
      // (In cloud mode it's rebound to the current user.uid, but this test
      // runs with isFirebaseAvailable=false → local mode.)
      seedData({
        projects: [makeProject({ id: 'p1', name: 'Source', owner: 'foreign-uid-from-shared-project' })],
        releases: [],
      });

      const { result } = renderProjectsHook();
      await waitFor(() => expect(result.current.data.projects.length).toBe(1));

      await act(async () => {
        await result.current.cloneProject('p1');
      });

      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      const clone = stored.projects.find((p: Project) => p.name === 'Source - Copy (1)');
      expect(clone).toBeDefined();
      expect(clone.owner).toBeUndefined();
    });

    it('uses " - Copy (2)" when " - Copy (1)" already exists', async () => {
      seedData({
        projects: [
          makeProject({ id: 'p1', name: 'Source' }),
          makeProject({ id: 'p2', name: 'Source - Copy (1)' }),
        ],
        releases: [],
      });

      const { result } = renderProjectsHook();
      await waitFor(() => expect(result.current.data.projects.length).toBe(2));

      await act(async () => {
        await result.current.cloneProject('p1');
      });

      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      const cloneNames = stored.projects.map((p: Project) => p.name).filter((n: string) => n.startsWith('Source - Copy'));
      expect(cloneNames).toContain('Source - Copy (1)');
      expect(cloneNames).toContain('Source - Copy (2)');
    });

    it('skips through " - Copy (1)" through " - Copy (3)" to land on " - Copy (4)"', async () => {
      seedData({
        projects: [
          makeProject({ id: 'p1', name: 'Source' }),
          makeProject({ id: 'p2', name: 'Source - Copy (1)' }),
          makeProject({ id: 'p3', name: 'Source - Copy (2)' }),
          makeProject({ id: 'p4', name: 'Source - Copy (3)' }),
        ],
        releases: [],
      });

      const { result } = renderProjectsHook();
      await waitFor(() => expect(result.current.data.projects.length).toBe(4));

      await act(async () => {
        await result.current.cloneProject('p1');
      });

      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      expect(stored.projects.map((p: Project) => p.name)).toContain('Source - Copy (4)');
    });

    it('inserts the cloned project immediately after the source', async () => {
      seedData({
        projects: [
          makeProject({ id: 'p1', name: 'First' }),
          makeProject({ id: 'p2', name: 'Source' }),
          makeProject({ id: 'p3', name: 'Last' }),
        ],
        releases: [],
      });

      const { result } = renderProjectsHook();
      await waitFor(() => expect(result.current.data.projects.length).toBe(3));

      await act(async () => {
        await result.current.cloneProject('p2');
      });

      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      expect(stored.projects.map((p: Project) => p.name)).toEqual([
        'First', 'Source', 'Source - Copy (1)', 'Last',
      ]);
    });

    it('clones releases with new IDs and the cloned project ID', async () => {
      seedData({
        projects: [makeProject({ id: 'p1', name: 'Source' })],
        releases: [
          makeRelease({ id: 'r1', projectId: 'p1', name: 'Rel 1' }),
          makeRelease({ id: 'r2', projectId: 'p1', name: 'Rel 2' }),
        ],
      });

      const { result } = renderProjectsHook();
      await waitFor(() => expect(result.current.data.projects.length).toBe(1));

      await act(async () => {
        await result.current.cloneProject('p1');
      });

      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      const cloned = stored.projects.find((p: Project) => p.name === 'Source - Copy (1)');
      const clonedReleases = stored.releases.filter((r: Release) => r.projectId === cloned.id);
      expect(clonedReleases).toHaveLength(2);
      expect(clonedReleases.map((r: Release) => r.name).sort()).toEqual(['Rel 1', 'Rel 2']);
      // New IDs (different from source)
      const clonedIds = clonedReleases.map((r: Release) => r.id);
      expect(clonedIds).not.toContain('r1');
      expect(clonedIds).not.toContain('r2');
    });

    describe('copies the source settings', () => {
      /** Clones a project that carries a finish date, a work week and legend labels; returns the stored copy. */
      async function cloneConfiguredSource(): Promise<Project> {
        seedData({
          projects: [makeProject({
            id: 'p1',
            name: 'Configured',
            finishDate: '2026-11-30',
            workDays: [1, 3, 5],
            legendLabels: { solidBar: 'Build', mostLikelyLine: 'Best Guess' },
          })],
          releases: [],
        });
        const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
        const { result } = renderProjectsHook();
        await waitFor(() => expect(result.current.data.projects.length).toBe(1));

        await act(async () => {
          await result.current.cloneProject('p1');
        });

        expect(alertSpy).not.toHaveBeenCalled();
        alertSpy.mockRestore();
        const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
        expect(stored.projects.map((p: Project) => p.name)).toEqual(['Configured', 'Configured - Copy (1)']);
        return stored.projects[1];
      }

      it('a copy keeps the source finish date', async () => {
        const copy = await cloneConfiguredSource();
        expect(copy.finishDate).toBe('2026-11-30');
      });

      it('a copy keeps the source work week', async () => {
        const copy = await cloneConfiguredSource();
        expect(copy.workDays).toEqual([1, 3, 5]);
      });

      it('a copy keeps the source legend labels', async () => {
        const copy = await cloneConfiguredSource();
        expect(copy.legendLabels).toEqual({ solidBar: 'Build', mostLikelyLine: 'Best Guess' });
      });
    });

    it('does nothing when projectId is unknown (no throw, no data change)', async () => {
      seedData({
        projects: [makeProject({ id: 'p1', name: 'Source' })],
        releases: [],
      });

      const { result } = renderProjectsHook();
      await waitFor(() => expect(result.current.data.projects.length).toBe(1));

      await act(async () => {
        await result.current.cloneProject('does-not-exist');
      });

      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      expect(stored.projects).toHaveLength(1);
    });

    it('does not call saveSnapshots when source has zero snapshots', async () => {
      seedData({
        projects: [makeProject({ id: 'p1', name: 'Source' }), makeProject({ id: 'p2', name: 'Other' })],
        releases: [],
      });
      // Only another project has a snapshot. A write here would rewrite the
      // whole list unchanged (in the cloud, every snapshot of every project),
      // and stored content cannot show that, so the service call is checked.
      localStorage.setItem('ganttAppSnapshots', JSON.stringify([
        { id: 's-other', projectId: 'p2', timestamp: '2026-01-01T00:00:00Z', name: 'Other Snap', releases: [] },
      ]));
      const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

      const { result } = renderHook(() => {
        const projects = useProjects();
        const { data } = useAppData();
        const { storage } = useStorage();
        return { ...projects, data, storage };
      }, { wrapper });
      await waitFor(() => expect(result.current.data.projects.length).toBe(2));
      const loadSpy = vi.spyOn(result.current.storage, 'loadSnapshotsStrict');
      const saveSpy = vi.spyOn(result.current.storage, 'saveSnapshots');

      await act(async () => {
        await result.current.cloneProject('p1');
      });

      // The copy was made, and its snapshot step read the list from this service...
      expect(result.current.data.projects.map(p => p.name)).toEqual(['Source', 'Source - Copy (1)', 'Other']);
      expect(loadSpy).toHaveBeenCalledTimes(1);
      // ...and wrote nothing back.
      expect(saveSpy).not.toHaveBeenCalled();
      expect(alertSpy).not.toHaveBeenCalled();
      alertSpy.mockRestore();
    });

    it('clones snapshots when the source has them and cap allows', async () => {
      seedData({
        projects: [makeProject({ id: 'p1', name: 'Source' })],
        releases: [],
      });
      // Seed two snapshots for the source project
      const snapshots = [
        { id: 's1', projectId: 'p1', timestamp: '2026-01-01T00:00:00Z', name: 'Snap 1', releases: [] },
        { id: 's2', projectId: 'p1', timestamp: '2026-01-02T00:00:00Z', name: 'Snap 2', releases: [] },
      ];
      localStorage.setItem('ganttAppSnapshots', JSON.stringify(snapshots));

      const { result } = renderProjectsHook();
      await waitFor(() => expect(result.current.data.projects.length).toBe(1));

      await act(async () => {
        await result.current.cloneProject('p1');
      });

      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      const cloned = stored.projects.find((p: Project) => p.name === 'Source - Copy (1)');
      const allSnapshots = JSON.parse(localStorage.getItem('ganttAppSnapshots')!);
      expect(allSnapshots).toHaveLength(4); // 2 original + 2 cloned
      const clonedSnaps = allSnapshots.filter((s: { projectId: string }) => s.projectId === cloned.id);
      expect(clonedSnaps).toHaveLength(2);
      // New IDs
      expect(clonedSnaps.map((s: { id: string }) => s.id)).not.toContain('s1');
      expect(clonedSnaps.map((s: { id: string }) => s.id)).not.toContain('s2');
    });

    it('skips snapshot cloning and alerts when it would exceed the cap', async () => {
      seedData({
        projects: [makeProject({ id: 'p1', name: 'Source' })],
        releases: [],
      });
      // Seed 99 snapshots (cap = 100). Source has 2 → would be 101, over cap.
      const snapshots = [];
      for (let i = 0; i < 97; i += 1) {
        snapshots.push({ id: `other-${i}`, projectId: 'p2', timestamp: '2026-01-01T00:00:00Z', name: `Other ${i}`, releases: [] });
      }
      snapshots.push({ id: 's1', projectId: 'p1', timestamp: '2026-01-01T00:00:00Z', name: 'Snap 1', releases: [] });
      snapshots.push({ id: 's2', projectId: 'p1', timestamp: '2026-01-02T00:00:00Z', name: 'Snap 2', releases: [] });
      localStorage.setItem('ganttAppSnapshots', JSON.stringify(snapshots));

      const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

      const { result } = renderProjectsHook();
      await waitFor(() => expect(result.current.data.projects.length).toBe(1));

      await act(async () => {
        await result.current.cloneProject('p1');
      });

      // Project + releases still cloned
      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      expect(stored.projects).toHaveLength(2);

      // Alert was fired, with the cap's own words (the other snapshot alerts
      // also mention snapshots, so a pattern match could not tell them apart)
      expect(alertSpy).toHaveBeenCalledTimes(1);
      expect(alertSpy.mock.calls[0][0]).toBe(
        'Project cloned successfully. Snapshots were not copied because the ' +
        'workspace is near the storage limit.'
      );

      // Snapshots NOT cloned (still 99)
      const allSnapshots = JSON.parse(localStorage.getItem('ganttAppSnapshots')!);
      expect(allSnapshots).toHaveLength(99);

      alertSpy.mockRestore();
    });

    it('copies the snapshots, with no alert, when the clone brings the total to exactly the cap', async () => {
      seedData({
        projects: [makeProject({ id: 'p1', name: 'Source' })],
        releases: [],
      });
      // Seed 98 snapshots (cap = 100). Source has 2 → exactly 100, which is allowed.
      const snapshots = [];
      for (let i = 0; i < 96; i += 1) {
        snapshots.push({ id: `other-${i}`, projectId: 'p2', timestamp: '2026-01-01T00:00:00Z', name: `Other ${i}`, releases: [] });
      }
      snapshots.push({ id: 's1', projectId: 'p1', timestamp: '2026-01-01T00:00:00Z', name: 'Snap 1', releases: [] });
      snapshots.push({ id: 's2', projectId: 'p1', timestamp: '2026-01-02T00:00:00Z', name: 'Snap 2', releases: [] });
      localStorage.setItem('ganttAppSnapshots', JSON.stringify(snapshots));

      const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

      const { result } = renderProjectsHook();
      await waitFor(() => expect(result.current.data.projects.length).toBe(1));

      await act(async () => {
        await result.current.cloneProject('p1');
      });

      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      expect(stored.projects).toHaveLength(2);
      const cloned = stored.projects.find((p: Project) => p.name === 'Source - Copy (1)');
      const allSnapshots = JSON.parse(localStorage.getItem('ganttAppSnapshots')!);
      expect(allSnapshots).toHaveLength(100);
      expect(allSnapshots.filter((s: { projectId: string }) => s.projectId === cloned.id)).toHaveLength(2);
      expect(alertSpy).not.toHaveBeenCalled();

      alertSpy.mockRestore();
    });

    it.each([
      { others: 98, source: 1, copies: true },
      { others: 95, source: 3, copies: false },
    ])('counts the source\'s own $source snapshot(s) against the cap, with $others others', async ({ others, source, copies }) => {
      seedData({ projects: [makeProject({ id: 'p1', name: 'Source' })], releases: [] });
      const snapshots = [];
      for (let i = 0; i < others; i += 1) {
        snapshots.push({ id: `other-${i}`, projectId: 'p2', timestamp: '2026-01-01T00:00:00Z', name: `Other ${i}`, releases: [] });
      }
      for (let i = 0; i < source; i += 1) {
        snapshots.push({ id: `s${i}`, projectId: 'p1', timestamp: '2026-01-01T00:00:00Z', name: `Snap ${i}`, releases: [] });
      }
      localStorage.setItem('ganttAppSnapshots', JSON.stringify(snapshots));
      const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
      const { result } = renderProjectsHook();
      await waitFor(() => expect(result.current.data.projects.length).toBe(1));
      await act(async () => {
        await result.current.cloneProject('p1');
      });
      const stored = JSON.parse(localStorage.getItem('ganttAppData')!);
      expect(stored.projects).toHaveLength(2);
      const allSnapshots = JSON.parse(localStorage.getItem('ganttAppSnapshots')!);
      expect(allSnapshots).toHaveLength(copies ? others + 2 * source : others + source);
      expect(alertSpy).toHaveBeenCalledTimes(copies ? 0 : 1);
      alertSpy.mockRestore();
    });
  });
});


// ==========================================================================
// v0.28.20 — clone-name overflow (Brief 09 §1). F1–F6.
//
// The defect: cloneProject built `${source.name} - Copy (N)` with no length
// cap. sanitizeString truncates to MAX_NAME_LENGTH on EVERY load, so a clone
// of a 100-character name was stored, then loaded back byte-identical to its
// source — the marker that told them apart was gone.
//
// ⚠️ Every assertion below is on the RELOADED name, not the pre-save one. The
// defect only appears after the sanitise, so asserting the in-memory value
// would pass against the broken code.
// ==========================================================================
describe('cloneProject — name length (v0.28.20)', () => {
  // Start from empty storage: without this, these tests inherit whatever the
  // previous describe left behind (99 snapshots from the cap test), and every
  // clone below hits the snapshot cap alert.
  beforeEach(() => {
    localStorage.clear();
  });

  /** Round-trip through the real load-side sanitiser, as every reload does. */
  function reload(): Project[] {
    const raw = JSON.parse(localStorage.getItem('ganttAppData')!);
    return validateLoadedData(raw)!.projects;
  }

  async function cloneOnce(sourceName: string) {
    seedData({ projects: [makeProject({ id: 'p1', name: sourceName })], releases: [] });
    const { result } = renderProjectsHook();
    await waitFor(() => expect(result.current.data.projects.length).toBe(1));
    await act(async () => { await result.current.cloneProject('p1'); });
    return reload();
  }

  it('F1 — a 100-char source keeps a distinguishable clone after reload', async () => {
    const source = 'X'.repeat(100);
    const projects = await cloneOnce(source);
    expect(projects).toHaveLength(2);
    expect(projects[1].name).not.toBe(projects[0].name);
    expect(projects[1].name.endsWith(' - Copy (1)')).toBe(true);
    expect(projects[1].name.length).toBeLessThanOrEqual(MAX_NAME_LENGTH);
  });

  it('F3 — a short source is untouched: "Short - Copy (1)"', async () => {
    const projects = await cloneOnce('Short');
    expect(projects.map(p => p.name)).toEqual(['Short', 'Short - Copy (1)']);
  });

  it.each([89, 90])('F4 — boundary %i keeps the full suffix', async (n) => {
    const projects = await cloneOnce('X'.repeat(n));
    expect(projects[1].name.endsWith(' - Copy (1)')).toBe(true);
    expect(projects[1].name.length).toBeLessThanOrEqual(MAX_NAME_LENGTH);
    expect(projects[1].name).not.toBe(projects[0].name);
  });

  it('F5 — boundary 99 is not source + " ", and stays distinct across TWO loads', async () => {
    const source = 'X'.repeat(99);
    const projects = await cloneOnce(source);
    expect(projects[1].name).not.toBe(source + ' ');
    // ⚠️ sanitizeString trims BEFORE it slices, so a trailing space survives one
    // load and is trimmed by the next. Before the fix, n=99 became byte-identical
    // to its source on the SECOND load. Assert stability across both.
    const secondLoad = validateLoadedData({ projects, releases: [] })!.projects;
    expect(secondLoad[1].name).not.toBe(secondLoad[0].name);
  });

  it('F6 — the collision loop past suffix 9 never overflows MAX_NAME_LENGTH', async () => {
    // buildCloneCandidateName is the unit the loop calls; (10)+ is where a
    // constant reserve of 11 would overflow by exactly one character.
    for (const n of [1, 9, 10, 42, 99]) {
      const name = buildCloneCandidateName('X'.repeat(100), n);
      expect(name.length).toBeLessThanOrEqual(MAX_NAME_LENGTH);
      expect(name.endsWith(` - Copy (${n})`)).toBe(true);
    }
  });

  it('F6b — successive clones with reloads stay distinct past suffix 9', async () => {
    const source = 'X'.repeat(100);
    seedData({ projects: [makeProject({ id: 'p1', name: source })], releases: [] });
    const { result } = renderProjectsHook();
    await waitFor(() => expect(result.current.data.projects.length).toBe(1));
    for (let i = 0; i < 11; i++) {
      await act(async () => { await result.current.cloneProject('p1'); });
    }
    const names = reload().map(p => p.name);
    expect(new Set(names).size).toBe(names.length);
    expect(names.every(x => x.length <= MAX_NAME_LENGTH)).toBe(true);
  });

  it('truncation does not leave a trailing space before the suffix', () => {
    // Slicing at the reserve boundary can land on a space; .trimEnd() removes it.
    const name = buildCloneCandidateName('A'.repeat(88) + ' ' + 'B'.repeat(11), 1);
    expect(name).not.toContain('  ');
    expect(name.length).toBeLessThanOrEqual(MAX_NAME_LENGTH);
  });
});

// ==========================================================================
// Who owns a new project or a copy, in memory, before any reload. The hook
// reads its data, the storage mode and the signed-in user from three
// contexts; they are stubbed here so the mode can be cloud (or local with a
// user signed in) without a Firebase backend. The assertions are on what the
// hook hands to updateData.
// ==========================================================================
describe('owner of a new project or a copy, before any reload', () => {
  const SIGNED_IN_UID = 'uid-signed-in';
  const SOURCE_OWNER_UID = 'uid-of-the-source-owner';
  let updateData: ReturnType<typeof vi.fn>;
  let alertSpy: ReturnType<typeof vi.spyOn>;

  function stubContexts(mode: 'cloud' | 'local', data: AppData) {
    updateData = vi.fn();
    const storage = {
      mode,
      canWrite: () => true,
      loadSnapshotsStrict: vi.fn(async () => []),
      saveSnapshots: vi.fn(async () => {}),
    };
    vi.spyOn(AppDataModule, 'useAppData')
      .mockReturnValue({ data, updateData } as unknown as ReturnType<typeof AppDataModule.useAppData>);
    vi.spyOn(StorageModule, 'useStorage')
      .mockReturnValue({ storage } as unknown as ReturnType<typeof StorageModule.useStorage>);
    // A signed-in user also has an email and a display name, each unlike the
    // uid, so an owner taken from the wrong field shows.
    const user = { uid: SIGNED_IN_UID, email: 'signed.in@example.com', displayName: 'Signed In' };
    vi.spyOn(AuthModule, 'useAuth')
      .mockReturnValue({ user } as unknown as ReturnType<typeof AuthModule.useAuth>);
  }

  /** The project list the hook committed to memory. */
  function committedProjects(): Project[] {
    expect(updateData).toHaveBeenCalledTimes(1);
    return (updateData.mock.calls[0][0] as AppData).projects;
  }

  function addNamed(name: string) {
    const { result } = renderHook(() => useProjects());
    act(() => {
      result.current.setProjectName(name);
    });
    act(() => {
      result.current.addProject('', vi.fn());
    });
  }

  async function cloneSharedSource() {
    const { result } = renderHook(() => useProjects());
    await act(async () => {
      await result.current.cloneProject('p1');
    });
  }

  const sharedSource: AppData = {
    projects: [{ id: 'p1', name: 'Shared Source', owner: SOURCE_OWNER_UID }],
    releases: [],
  };

  beforeEach(() => {
    alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('a project added in cloud mode is owned by the signed-in user', () => {
    stubContexts('cloud', { projects: [], releases: [] });
    addNamed('Cloud Add');

    const [added] = committedProjects();
    expect(added.name).toBe('Cloud Add');
    expect(added.owner).toBe(SIGNED_IN_UID);
  });

  it('a project added in local mode by a signed-in user has no owner', () => {
    stubContexts('local', { projects: [], releases: [] });
    addNamed('Local Add');

    const [added] = committedProjects();
    expect(added.name).toBe('Local Add');
    expect('owner' in added).toBe(false);
  });

  it('a copy made in cloud mode is owned by the signed-in user, not the source owner', async () => {
    stubContexts('cloud', sharedSource);
    await cloneSharedSource();

    const projects = committedProjects();
    expect(projects.map(p => p.name)).toEqual(['Shared Source', 'Shared Source - Copy (1)']);
    expect(projects[1].owner).toBe(SIGNED_IN_UID);
    expect(projects[0].owner).toBe(SOURCE_OWNER_UID);
    expect(alertSpy).not.toHaveBeenCalled();
  });

  it('a copy made in local mode by a signed-in user has no owner', async () => {
    stubContexts('local', sharedSource);
    await cloneSharedSource();

    const projects = committedProjects();
    expect(projects.map(p => p.name)).toEqual(['Shared Source', 'Shared Source - Copy (1)']);
    expect('owner' in projects[1]).toBe(false);
    expect(alertSpy).not.toHaveBeenCalled();
  });

  it.each([
    ['cloud', 'is owned by the signed-in user', SIGNED_IN_UID],
    ['local', 'has no owner', undefined],
  ] as const)('a sample loaded in %s mode by a signed-in user %s', (mode, _what, owner) => {
    stubContexts(mode, sharedSource);
    const { result } = renderHook(() => useProjects());
    let returned: Project | undefined;
    act(() => {
      returned = result.current.addSampleProject(new Date(2026, 10, 2));
    });

    const projects = committedProjects();
    expect(projects.map(p => p.name)).toEqual(['Shared Source', 'Sample: Mobile App Launch']);
    expect(projects[1]).toBe(returned);
    if (owner) expect(projects[1].owner).toBe(owner);
    else expect('owner' in projects[1]).toBe(false);
    expect(projects[0].owner).toBe(SOURCE_OWNER_UID);
  });

  describe('tile colours and archived projects', () => {
    const seeded = () => ({
      projects: [{ id: 'p1', name: 'One' }, { id: 'p2', name: 'Two' }],
      releases: [],
    });
    const storedPrefs = () => JSON.parse(localStorage.getItem('ganttAppData') ?? '{}').projectPrefs;

    async function ready() {
      const hook = renderProjectsHook();
      await waitFor(() => expect(hook.result.current.data.projects.length).toBeGreaterThan(0));
      return hook;
    }

    it('sets and clears a colour, and saves it', async () => {
      seedData(seeded());
      const { result } = await ready();

      let applied = false;
      act(() => { applied = result.current.setProjectColor('p1', 'purple'); });
      expect(applied).toBe(true);
      expect(result.current.data.projectPrefs).toEqual({ p1: { color: 'purple' } });
      await waitFor(() => expect(storedPrefs()).toEqual({ p1: { color: 'purple' } }));

      act(() => { result.current.setProjectColor('p1', null); });
      expect(result.current.data).not.toHaveProperty('projectPrefs');
      await waitFor(() => expect(storedPrefs()).toBeUndefined());
    });

    it('archives and unarchives, and saves it', async () => {
      seedData(seeded());
      const { result } = await ready();

      act(() => { result.current.setProjectArchived('p2', true); });
      expect(result.current.data.projectPrefs).toEqual({ p2: { archived: true } });
      await waitFor(() => expect(storedPrefs()).toEqual({ p2: { archived: true } }));

      act(() => { result.current.setProjectArchived('p2', false); });
      expect(result.current.data).not.toHaveProperty('projectPrefs');
    });

    it.each(['blue', 'teal', 'slate', 'purple', 'pink'] as const)('a clone takes the source\'s %s tile', async (color) => {
      seedData({ ...seeded(), projectPrefs: { p1: { color } } });
      const { result } = await ready();

      await act(() => result.current.cloneProject('p1'));

      const copy = result.current.data.projects.find(p => p.name.includes('Copy'))!;
      expect(result.current.data.projectPrefs).toEqual({ p1: { color }, [copy.id]: { color } });
    });

    it('a clone of an archived project is not archived', async () => {
      seedData({ ...seeded(), projectPrefs: { p1: { color: 'teal', archived: true } } });
      const { result } = await ready();

      await act(() => result.current.cloneProject('p1'));

      const copy = result.current.data.projects.find(p => p.name.includes('Copy'))!;
      expect(result.current.data.projectPrefs).toEqual({
        p1: { color: 'teal', archived: true },
        [copy.id]: { color: 'teal' },
      });
    });

    it('a clone of a project with no entry adds none', async () => {
      seedData({ ...seeded(), projectPrefs: { p2: { archived: true } } });
      const { result } = await ready();

      await act(() => result.current.cloneProject('p1'));

      expect(result.current.data.projectPrefs).toEqual({ p2: { archived: true } });
    });

    it('a delete takes the project\'s entry with it, and leaves the others', async () => {
      seedData({ ...seeded(), projectPrefs: { p1: { archived: true }, p2: { color: 'pink' } } });
      const { result } = await ready();

      await act(() => result.current.deleteProject('p1', 'p2', () => {}));

      expect(result.current.data.projectPrefs).toEqual({ p2: { color: 'pink' } });
    });

    it('Load Sample and New Project add no entry', async () => {
      seedData({ ...seeded(), projectPrefs: { p2: { color: 'pink' } } });
      const { result } = await ready();

      act(() => { result.current.addSampleProject(); });
      act(() => { result.current.setProjectName('Fresh'); });
      act(() => { result.current.addProject('p1', () => {}); });

      expect(result.current.data.projects).toHaveLength(4);
      expect(result.current.data.projectPrefs).toEqual({ p2: { color: 'pink' } });
    });

    it('a clone skips a name an archived project holds', async () => {
      seedData({
        projects: [{ id: 'p1', name: 'One' }, { id: 'p2', name: 'One - Copy (1)' }],
        releases: [],
        projectPrefs: { p2: { archived: true } },
      });
      const { result } = await ready();

      await act(async () => { await result.current.cloneProject('p1'); });

      expect(result.current.data.projects.map(p => p.name)).toEqual([
        'One',
        'One - Copy (2)',
        'One - Copy (1)',
      ]);
    });

    it('Load Sample skips a name an archived project holds', async () => {
      seedData({
        projects: [{ id: 'p1', name: 'Sample: Mobile App Launch' }],
        releases: [],
        projectPrefs: { p1: { archived: true } },
      });
      const { result } = await ready();

      act(() => { result.current.addSampleProject(new Date(2026, 10, 2)); });

      expect(result.current.data.projects.map(p => p.name)).toEqual([
        'Sample: Mobile App Launch',
        'Sample: Mobile App Launch (2)',
      ]);
    });
  });
});
