// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// v0.36.4 — the project finish date's line is drawn whenever Show Finish Date is on, even when the date falls after
// the last release (or before the first). It used to be drawn only inside the releases' span, while the legend still
// listed it, so a user saw "Project Finish Date" in the legend and no line. useChartCalculations.test.ts covers the
// span itself; this proves the real chart passes the toggle through and draws the line.

import { describe, it, expect, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { renderGanttChart, SAMPLE_RELEASES } from '../../../test/renderGanttChart';
import { DEFAULT_CHART_COLORS, COLOR_PRESETS, darkenColor } from '../../../shared/utils/colors';
import { contrast } from '../../../test/frameTokens';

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

// v0.38.0 — the finish-date field in Chart Settings, through the real chart.
describe('the finish-date field in Chart Settings', () => {
  it('shows the project\'s current date, not the date the chart draws (a snapshot\'s), and saves through the chart', () => {
    const set = vi.fn();
    renderGanttChart({
      projectFinishDate: '2027-06-30', // what the chart draws, e.g. a snapshot's frozen date
      settings: { showColorSettings: true, liveProjectFinishDate: '2027-09-15', setProjectFinishDate: set },
    });
    const field = screen.getByLabelText(/Project finish date/);
    expect(field).toHaveValue('2027-09-15');
    fireEvent.change(field, { target: { value: '2027-10-01' } });
    fireEvent.blur(field);
    expect(set).toHaveBeenCalledWith('2027-10-01');
  });
});

// v0.37.0 — the finish date's label above its line.
describe('the finish-date label', () => {
  const label = (container: HTMLElement) => container.querySelector('svg text.finish-date-label');
  const todayLabel = (container: HTMLElement) =>
    Array.from(container.querySelectorAll('svg text')).find(t => t.getAttribute('fill') === DEFAULT_CHART_COLORS.todayLine);

  it('shows the date as "Mon d, yyyy" above the line, with the full date as a tooltip', () => {
    const { container } = renderGanttChart({ projectFinishDate: '2027-06-30', settings: { showFinishDateLine: true } });
    const t = label(container)!;
    expect(t).not.toBeNull();
    expect(t.textContent).toBe('Project finish date: June 30, 2027Jun 30, 2027');
    expect(t.querySelector('title')!.textContent).toBe('Project finish date: June 30, 2027');
    expect(t.getAttribute('x')).toBe(String(1100 - 50));
    expect(t.getAttribute('text-anchor')).toBe('middle');
    // Same row as today's label.
    expect(t.getAttribute('y')).toBe(todayLabel(container)!.getAttribute('y'));
  });

  it('is drawn in the line colour at half brightness, never the raw line colour', () => {
    const { container } = renderGanttChart({ projectFinishDate: '2027-06-30', settings: { showFinishDateLine: true } });
    expect(DEFAULT_CHART_COLORS.finishDateLine).toBe('#00ff00');
    expect(label(container)!.getAttribute('fill')).toBe('#008000');
  });

  it('is not drawn while Show Finish Date is off', () => {
    const { container } = renderGanttChart({ projectFinishDate: '2027-06-30', settings: { showFinishDateLine: false } });
    expect(label(container)).toBeNull();
  });

  it('leaves today\'s label centred when the two dates are far apart', () => {
    const { container } = renderGanttChart({
      projectFinishDate: '2027-06-30', todayDateOverride: '2027-01-15', settings: { showFinishDateLine: true },
    });
    expect(todayLabel(container)!.getAttribute('text-anchor')).toBe('middle');
    expect(label(container)!.getAttribute('text-anchor')).toBe('middle');
  });

  it('pushes the two labels apart when the dates are close', () => {
    const { container } = renderGanttChart({
      projectFinishDate: '2027-06-30', todayDateOverride: '2027-06-25', settings: { showFinishDateLine: true },
    });
    expect(todayLabel(container)!.getAttribute('text-anchor')).toBe('end');
    expect(label(container)!.getAttribute('text-anchor')).toBe('start');
  });

  it('every preset\'s finish label is at least 4.5:1 on the chart\'s white background', () => {
    const colours = [DEFAULT_CHART_COLORS, ...Object.values(COLOR_PRESETS)].map(c => c.finishDateLine);
    expect(colours.length).toBeGreaterThanOrEqual(10);
    for (const c of colours) {
      expect(contrast(darkenColor(c, 0.5), '#ffffff'), c).toBeGreaterThanOrEqual(4.5);
    }
  });
});
