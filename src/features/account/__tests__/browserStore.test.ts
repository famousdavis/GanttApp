// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Taking a moved project out of this browser, and putting a kept one in (v0.40.0). Each is one synchronous edit of the
// two stored values that changes nothing but the one project. Successor of localProjectCopies.test.ts.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addHeldToBrowser, browserReadable, readBrowserItem, readBrowserProjects, removeBrowserItem } from '../lib/browserStore';
import { fingerprint } from '../lib/content';

const release = (id: string, projectId: string) =>
  ({ id, projectId, name: id, startDate: '2026-01-01', earlyFinishDate: '2026-02-01', lateFinishDate: '2026-03-01' });
const snapshot = (id: string, projectId: string) =>
  ({ id, projectId, name: id, timestamp: '2026-01-01T00:00:00.000Z', releases: [] });
const stored = (key: string) => JSON.parse(localStorage.getItem(key) ?? 'null');
const DATA = {
  projects: [{ id: 'p1', name: 'One', note: 'a field no release reads' }, { id: 'p2', name: 'Two', note: 'kept' }],
  releases: [release('r1', 'p1'), release('r2', 'p2')],
  preparedBy: 'Local Person', somethingNewer: { a: 1 }, projectPrefs: { p1: { color: 'teal' }, p2: { color: 'pink' } },
};
const fpOf = (id: string) => fingerprint(readBrowserItem(id)!);

beforeEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  localStorage.setItem('ganttAppData', JSON.stringify(DATA));
  localStorage.setItem('ganttAppSnapshots', JSON.stringify([snapshot('s1', 'p1'), { ...snapshot('s2', 'p2'), extra: 1 }]));
});

describe('removeBrowserItem', () => {
  it('takes the project, its releases, its colour and archive and its snapshots, and leaves every other field as stored', () => {
    expect(removeBrowserItem('p1', fpOf('p1'))).toBe('removed');
    expect(stored('ganttAppData')).toEqual({
      ...DATA, projects: [DATA.projects[1]], releases: [DATA.releases[1]], projectPrefs: { p2: { color: 'pink' } },
    });
    expect(stored('ganttAppSnapshots')).toEqual([{ ...snapshot('s2', 'p2'), extra: 1 }]);
  });

  it('removes nothing that has changed since it was sent: its name, a release, a snapshot, a colour or the order', () => {
    const fp = fpOf('p1');
    const changes: (() => void)[] = [
      () => localStorage.setItem('ganttAppData', JSON.stringify({ ...DATA, projects: [{ id: 'p1', name: 'Edited' }, DATA.projects[1]] })),
      () => localStorage.setItem('ganttAppData', JSON.stringify({ ...DATA, releases: [...DATA.releases, release('r9', 'p1')] })),
      () => localStorage.setItem('ganttAppSnapshots', JSON.stringify([snapshot('s1', 'p1'), snapshot('s9', 'p1')])),
      () => localStorage.setItem('ganttAppData', JSON.stringify({ ...DATA, projectPrefs: { p1: { color: 'blue' } } })),
    ];
    changes.forEach((change) => {
      localStorage.setItem('ganttAppData', JSON.stringify(DATA));
      localStorage.setItem('ganttAppSnapshots', JSON.stringify([snapshot('s1', 'p1')]));
      change();
      const before = [localStorage.getItem('ganttAppData'), localStorage.getItem('ganttAppSnapshots')];
      expect(removeBrowserItem('p1', fp)).toBe('changed');
      expect([localStorage.getItem('ganttAppData'), localStorage.getItem('ganttAppSnapshots')]).toEqual(before);
    });
  });

  it('says when it has gone, when nothing here can be read, and when this browser refuses the write', () => {
    const fp = fpOf('p1');
    expect(removeBrowserItem('nope', fp)).toBe('gone');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError'); });
    expect(removeBrowserItem('p1', fp)).toBe('refused');
    vi.restoreAllMocks();
    expect(stored('ganttAppData')).toEqual(DATA);
    localStorage.setItem('ganttAppData', '{broken');
    expect(removeBrowserItem('p1', fp)).toBe('refused');
    expect(browserReadable()).toBe(false);
    expect(readBrowserProjects().items).toEqual([]);
    expect(localStorage.getItem('ganttAppData')).toBe('{broken');
  });
});

describe('addHeldToBrowser', () => {
  const held = { sourceId: 'a1', name: 'Held', shared: false, at: '', project: { id: 'a1', name: 'Held' }, releases: [release('h1', 'a1')] };

  it('adds it under the new id, and changes nothing else', () => {
    expect(addHeldToBrowser(held, 'new')).toBe(true);
    expect(stored('ganttAppData')).toEqual({
      ...DATA, projects: [...DATA.projects, { id: 'new', name: 'Held' }], releases: [...DATA.releases, release('h1', 'new')],
    });
  });

  it('refuses to write over a value it cannot read, and works in an empty browser', () => {
    localStorage.setItem('ganttAppData', '{broken');
    expect(addHeldToBrowser(held, 'new')).toBe(false);
    expect(localStorage.getItem('ganttAppData')).toBe('{broken');
    localStorage.removeItem('ganttAppData');
    expect(addHeldToBrowser(held, 'new')).toBe(true);
    expect(stored('ganttAppData').projects).toEqual([{ id: 'new', name: 'Held' }]);
  });
});
