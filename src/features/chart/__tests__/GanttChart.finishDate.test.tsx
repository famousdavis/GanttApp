// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// v0.36.4 — the project finish date's line is drawn whenever Show Finish Date is on, even when the date falls after
// the last release (or before the first). It used to be drawn only inside the releases' span, while the legend still
// listed it, so a user saw "Project Finish Date" in the legend and no line. useChartCalculations.test.ts covers the
// span itself; this proves the real chart passes the toggle through and draws the line.

import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import { renderGanttChart, SAMPLE_RELEASES } from '../../../test/renderGanttChart';
import { DEFAULT_CHART_COLORS } from '../../../shared/utils/colors';

// SAMPLE_RELEASES spans 2026-12-01 .. 2027-03-01.
const finishLines = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('svg line')).filter(l => l.getAttribute('stroke') === DEFAULT_CHART_COLORS.finishDateLine);

describe('the project finish date on the Gantt chart', () => {
  it('draws the line for a finish date after the last release, at the right end of the plot', () => {
    const { container } = renderGanttChart({ projectFinishDate: '2027-06-30', settings: { showFinishDateLine: true } });
    const lines = finishLines(container);
    expect(lines).toHaveLength(1);
    expect(lines[0].getAttribute('x1')).toBe(String(1100 - 50));
    expect(screen.getByText('Project Finish Date')).toBeInTheDocument();
  });

  it('draws the line for a finish date before the first release, at the left end of the plot', () => {
    const { container } = renderGanttChart({ projectFinishDate: '2026-10-01', settings: { showFinishDateLine: true } });
    const lines = finishLines(container);
    expect(lines).toHaveLength(1);
    expect(lines[0].getAttribute('x1')).toBe('280');
  });

  it('draws no line, and no legend entry, while Show Finish Date is off', () => {
    const { container } = renderGanttChart({ projectFinishDate: '2027-06-30', settings: { showFinishDateLine: false } });
    expect(finishLines(container)).toHaveLength(0);
    expect(screen.queryByText('Project Finish Date')).not.toBeInTheDocument();
  });

  it('the releases still lie inside the plot when the span is widened', () => {
    const { container } = renderGanttChart({ projectFinishDate: '2027-06-30', settings: { showFinishDateLine: true } });
    const rects = Array.from(container.querySelectorAll('svg rect'))
      .filter(r => r.getAttribute('x') !== null && r.getAttribute('width') !== null);
    expect(rects.length).toBeGreaterThan(0);
    for (const r of rects) {
      const x = Number(r.getAttribute('x'));
      const w = Number(r.getAttribute('width'));
      expect(x).toBeGreaterThanOrEqual(280);
      expect(x + w).toBeLessThanOrEqual(1100 - 50);
    }
  });

  it('uses the sample releases the comments above assume', () => {
    expect(SAMPLE_RELEASES.map(r => [r.startDate, r.lateFinishDate])).toEqual([['2026-12-01', '2027-03-01']]);
  });
});
