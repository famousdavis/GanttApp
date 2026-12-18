// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// What counts as this person's unsent change (v0.40.0; fix round 1b, row G34).

import { describe, expect, it } from 'vitest';
import { unsentChangesOf } from '../unsent-changes';
import type { AppData } from '../../types/app';
import type { Release } from '../../types/models';

const release = (name: string): Release => ({
  id: 'r1', projectId: 'p1', name, startDate: '2026-01-01', earlyFinishDate: '2026-02-01', lateFinishDate: '2026-03-01',
});
const data = (r: Release): AppData => ({ projects: [{ id: 'p1', name: 'Shared', owner: 'bob' }], releases: [r] });

describe('unsentChangesOf', () => {
  it('G34: a release a collaborator changed, as its listener delivered it, is not this person\'s change', () => {
    const baseline = data(release('Before'));
    const page = data(release('From bob'));
    const delivered = new Map([['p1', [release('From bob')]]]);
    expect(unsentChangesOf(page, baseline, delivered, 'ann')).toEqual({ projects: [], other: false });
  });

  it('the same change, not delivered, is this person\'s', () => {
    const baseline = data(release('Before'));
    const page = data(release('Typed here'));
    expect(unsentChangesOf(page, baseline, new Map(), 'ann').projects.map((p) => p.project.id)).toEqual(['p1']);
  });
});
