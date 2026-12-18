// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// A page for the account tests (v0.40.0): the real providers, page data, session and dialogs over the in-memory cloud.
// The test file mocks firebase/firestore, firebase/auth and lib/firebase with `cloud`, because vi.mock is per file.

import { useLayoutEffect, type ComponentType, type ReactNode } from 'react';
import { act, cleanup, render } from '@testing-library/react';
import { expect } from 'vitest';
import { FullWrapper } from '../FullWrapper';
import { useAppData } from '../../context/AppDataContext';
import { TOS_VERSION } from '../../lib/version';
import { AccountSurfaces } from '../../features/account/components/AccountSurfaces';
import { signInWith } from '../../features/account/lib/controller';
import { getSession } from '../../features/account/lib/sessionStore';
import { newPage } from './newPage';
import { cloud, fakeUser } from './fakeCloud';

export const release = (id: string, projectId: string) => ({
  id, projectId, name: id, startDate: '2026-01-01', earlyFinishDate: '2026-02-01', lateFinishDate: '2026-03-01',
});
export const BROWSER = {
  projects: [{ id: 'b1', name: 'Browser one' }, { id: 'b2', name: 'Browser two' }],
  releases: [release('r1', 'b1'), release('r2', 'b2')],
  preparedBy: 'Browser person', unknownField: 7, projectPrefs: { b1: { color: 'blue', archived: true } },
};
export const SNAPSHOTS = [{ id: 's1', projectId: 'b1', name: 'Snap', timestamp: '2026-01-02T00:00:00.000Z', releases: [release('r1', 'b1')] }];

export const live = {} as { page: ReturnType<typeof useAppData> };
function Page() {
  const page = useAppData();
  useLayoutEffect(() => { live.page = page; });
  return <ul>{page.loading || page.unreachable ? null : page.data.projects.map((p) => <li key={p.id}>{p.name}</li>)}</ul>;
}

export const names = () => live.page.data.projects.map((p) => p.name);
export const stored = () => localStorage.getItem('ganttAppData');
export const storedNames = () => (JSON.parse(stored()!).projects as { name: string }[]).map((p) => p.name);
export const settle = (ms = 0) => act(async () => { await new Promise((r) => { setTimeout(r, ms); }); });

/** Runs a step that waits on renders: React holds them back until the enclosing act ends, so each wait has its own. */
export async function run(step: () => Promise<unknown>) {
  let done = false;
  await act(async () => { void step().then(() => { done = true; }); });
  for (let i = 0; i < 200 && !done; i++) await settle(5);
  expect(done).toBe(true);
}

/** Until the page has its list, or has had every chance to: some tests hold that back. Counted, not timed, so a busy
 *  machine only makes it slower. */
async function loaded() {
  await settle(5);
  for (let i = 0; i < 20 && (live.page.loading || getSession().status === 'restoring'); i++) await settle(5);
}

/** A new page: what a reload keeps is the browser's storage and auth's own user. `extra` renders beside it. */
export async function open(extra?: ReactNode, { report = true }: { report?: boolean } = {}) {
  cleanup();
  newPage();
  render(<FullWrapper><Page /><AccountSurfaces />{extra}</FullWrapper>);
  if (!report) return settle(5);
  await act(async () => { cloud.report(cloud.auth.currentUser); });
  await loaded();
}

/** The same, with one of the app's own pages in place of the bare list. */
export async function openPage(Home: ComponentType, opts: { report?: boolean } = {}) {
  cleanup();
  newPage();
  render(<FullWrapper><Page /><Home /></FullWrapper>);
  if (opts.report === false) return settle(5);
  await act(async () => { cloud.report(cloud.auth.currentUser); });
  await loaded();
}

export async function signIn(uid: string) {
  localStorage.setItem('spert_tos_accepted_version', TOS_VERSION);
  cloud.nextUser(fakeUser(uid));
  await act(async () => { await signInWith('google'); });
  await settle(15);
  await loaded();
}

export const rename = (id: string, name: string) => act(async () => {
  live.page.updateData((d) => ({ ...d, projects: d.projects.map((p) => (p.id === id ? { ...p, name } : p)) }));
});

/** This browser's two projects and one snapshot; one project in ann's account. */
export function seed() {
  localStorage.clear();
  sessionStorage.clear();
  cloud.reset();
  localStorage.setItem('ganttAppData', JSON.stringify(BROWSER));
  localStorage.setItem('ganttAppSnapshots', JSON.stringify(SNAPSHOTS));
  cloud.seedProject('a1', 'Account one', 'ann', 0, [{ id: 'x1', name: 'x1' }]);
}

/** The projects of the account other than the seeded one: their document paths. */
export const movedPaths = () =>
  Array.from(cloud.docs.keys()).filter((k) => /^ganttapp_projects\/[^/]+$/.test(k) && !/\/a\d$/.test(k));
export const uploadKeys = () => Object.keys(localStorage).filter((k) => k.startsWith('ganttapp_acct:upload:'));
