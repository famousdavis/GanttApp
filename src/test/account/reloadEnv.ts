// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The account behind the reload tests (src/context/__tests__/reload.e2e.test.tsx), here the in-memory cloud. The same
// tests also run against the Firestore emulator with the deployed rules, through a module with this one's shape (the
// release's evidence), so everything a test asks of the account is asked here, and answers are promises.

import { cloud, fakeUser } from './fakeCloud';

const coded = (code: string) => Object.assign(new Error(code), { code });
const LIST = 'ganttapp_projects';
let listReads = 0;
let hold: { until: Promise<void>; seen: number } | null = null;
let failNextSettingsRead = false;
let failedSaves = 0;

export const env = {
  name: 'in-memory cloud',
  /** The module under `firebase/firestore`. */
  firestoreModule: async (_original: () => Promise<unknown>): Promise<unknown> => cloud.firestore,
  get db(): unknown { return cloud.db; },
  get auth(): unknown { return cloud.auth; },

  /** ann's project A ("Alpha", release r1) and bob's S ("Shared plan"), which ann is not a member of yet. */
  async start({ settings = true } = {}): Promise<void> {
    cloud.reset();
    cloud.auth.currentUser = fakeUser('ann');
    cloud.seedProject('A', 'Alpha', 'ann', 0, [{ id: 'r1', name: 'Release one' }]);
    cloud.seedProject('S', 'Shared plan', 'bob', 0, [{ id: 's1', name: 'Their release' }]);
    if (settings) cloud.docs.set('ganttapp_settings/ann', { schemaVersion: 1, showTodayLine: true, showMonths: false, preparedBy: '' });
    listReads = 0;
    hold = null;
    failNextSettingsRead = false;
    cloud.ctl.beforeRead = (path) => {
      if (path === LIST) {
        listReads += 1;
        if (hold) {
          hold.seen += 1;
          return hold.until;
        }
      }
      if (path === 'ganttapp_settings/ann' && failNextSettingsRead) {
        failNextSettingsRead = false;
        throw coded('unavailable');
      }
      return undefined;
    };
  },
  async stop(): Promise<void> {},

  /** bob shares S with ann, or another project is written as an administrator would. */
  async share(id = 'S'): Promise<void> {
    const path = `ganttapp_projects/${id}`;
    const doc = cloud.data(path)!;
    cloud.docs.set(path, { ...doc, members: { ...(doc.members as object), ann: 'editor' } });
  },
  async put(id: string, name: string, owner: string, releases: string[] = [], members: Record<string, string> = {}): Promise<void> {
    cloud.seedProject(id, name, owner, 2, releases.map((r) => ({ id: r, name: r })), members);
  },
  async remove(id: string): Promise<void> { cloud.docs.delete(`ganttapp_projects/${id}`); },
  /** Someone else renames a project of ann's; its listener here hears of it from the server. */
  async renameElsewhere(id: string, name: string): Promise<void> {
    const path = `ganttapp_projects/${id}`;
    cloud.docs.set(path, { ...cloud.data(path), name });
    cloud.deliverFromServer([path, `${path}/releases/r1`]); // whichever of the project's documents a listener is on
  },
  async setSetting(field: string, value: unknown): Promise<void> {
    cloud.docs.set('ganttapp_settings/ann', { ...cloud.data('ganttapp_settings/ann'), [field]: value });
  },
  /** Production refuses a project's listeners once its document is gone. Neither the emulator nor this does by itself. */
  refuseListeners: (id: string): void => cloud.refuseListeners(id),

  nameOf: async (id: string): Promise<string | undefined> => cloud.data(`ganttapp_projects/${id}`)?.name as string | undefined,
  releasesOf: async (id: string): Promise<string[]> =>
    Array.from(cloud.docs.keys()).filter((k) => k.startsWith(`ganttapp_projects/${id}/releases/`)).map((k) => k.split('/')[3]).sort(),
  setting: async (field: string): Promise<unknown> => cloud.data('ganttapp_settings/ann')?.[field],

  /** Every save fails with this code, until null. */
  failSaves(code: string | null): void {
    failedSaves = 0;
    cloud.ctl.beforeTransactionCommit = code ? () => { failedSaves += 1; throw coded(code); } : null;
  },
  /** How many saves have failed since `failSaves(code)`. Each try of a transaction counts. */
  failedSaves: (): number => failedSaves,
  /** The next save waits before it commits, until the function returned is called. */
  holdNextSave(): () => void {
    let open: () => void = () => {};
    const until = new Promise<void>((r) => { open = r; });
    let held = false;
    cloud.ctl.beforeTransactionCommit = () => {
      if (held) return undefined;
      held = true;
      return until;
    };
    return open;
  },
  /** Reads of the project list wait, until released. `seen`: one is waiting. */
  holdLists(): { release: () => void; seen: () => boolean } {
    let open: () => void = () => {};
    const mine = { until: new Promise<void>((r) => { open = r; }), seen: 0 };
    hold = mine;
    return { release: () => { if (hold === mine) hold = null; open(); }, seen: () => mine.seen > 0 };
  },
  failNextRead(): void { failNextSettingsRead = true; },
  listReads: (): number => listReads,
  setOnline(online: boolean): void { cloud.ctl.online = online; },
};

export type ReloadEnv = typeof env;
