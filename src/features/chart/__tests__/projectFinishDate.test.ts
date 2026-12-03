// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// v0.38.0 — setting one project's finish date from Chart Settings.

import { describe, it, expect } from 'vitest';
import { withProjectFinishDate } from '../projectFinishDate';
import type { AppData } from '../../../shared/types';

const data: AppData = {
  projects: [
    { id: 'p1', name: 'One', finishDate: '2027-08-31' },
    { id: 'p2', name: 'Two' },
  ],
  releases: [],
};

describe('withProjectFinishDate', () => {
  it('sets the date on that project only', () => {
    const next = withProjectFinishDate(data, 'p2', '2027-09-30');
    expect(next.projects[1].finishDate).toBe('2027-09-30');
    expect(next.projects[0]).toBe(data.projects[0]);
    expect(data.projects[1].finishDate).toBeUndefined();
  });

  it('changes an existing date', () => {
    expect(withProjectFinishDate(data, 'p1', '2027-10-15').projects[0].finishDate).toBe('2027-10-15');
  });

  it('removes the date with "", writing undefined as the Projects tab does', () => {
    const next = withProjectFinishDate(data, 'p1', '');
    expect(next).not.toBe(data);
    expect('finishDate' in next.projects[0]).toBe(true);
    expect(next.projects[0].finishDate).toBeUndefined();
    expect(JSON.parse(JSON.stringify(next.projects[0]))).toEqual({ id: 'p1', name: 'One' });
  });

  it('returns the same data when nothing would change', () => {
    expect(withProjectFinishDate(data, 'p1', '2027-08-31')).toBe(data);
    expect(withProjectFinishDate(data, 'p2', '')).toBe(data);
    expect(withProjectFinishDate(data, 'nope', '2027-09-30')).toBe(data);
  });

  it('refuses a date that is not a valid 2000–2050 date', () => {
    for (const bad of ['1999-12-31', '2051-01-01', '2027-02-30', '2027-9-30', 'soon']) {
      expect(withProjectFinishDate(data, 'p1', bad)).toBe(data);
    }
  });
});
