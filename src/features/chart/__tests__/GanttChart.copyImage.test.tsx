// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// v0.36.3 — the copied chart image is as wide as the chart, not as wide as the page.
//
// html2canvas draws the box of the element it is given. Until v0.36.3 that element was a plain block, so it took the
// page column's width (1,536 px in a window 1,600 px or wider) around a chart card that is always 1,168 px, and the
// pasted image carried up to 368 px of blank space on the right. jsdom does no layout, so this pins the cause where a
// unit test can see it: the element actually handed to html2canvas sizes to its content. The widths themselves were
// measured in the browser (1920 and 1470 px windows).

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { GanttChart } from '../GanttChart';
import { ThemeWrapper } from '../../../test/ThemeWrapper';
import { DEFAULT_CHART_COLORS, DEFAULT_DISPLAY_SETTINGS } from '../../../shared/utils/colors';
import type { Release } from '../../../shared/types';

const html2canvas = vi.fn();
vi.mock('html2canvas', () => ({ default: (...args: unknown[]) => html2canvas(...args) }));

const releases: Release[] = [
  { id: 'r1', projectId: 'p1', name: 'Release 1', startDate: '2026-12-01', earlyFinishDate: '2027-02-01', lateFinishDate: '2027-03-01' },
];

function renderChart() {
  const fn = () => vi.fn();
  return render(
    <ThemeWrapper>
      <GanttChart
        releases={releases}
        projects={[{ id: 'p1', name: 'Demo Project' }]}
        selectedProjectId="p1"
        setSelectedProjectId={fn()}
        editing={{
          editingLegendLabel: null, tempLabelValue: '', setTempLabelValue: fn(), startEditLabel: fn(), saveLabelEdit: fn(),
          cancelLabelEdit: fn(), editingReleaseId: null, tempReleaseName: '', setTempReleaseName: fn(),
          startEditReleaseName: fn(), saveReleaseNameEdit: fn(), cancelReleaseNameEdit: fn(), editingDateInfo: null,
          tempDateValue: '', setTempDateValue: fn(), startEditDate: fn(), saveDateEdit: fn(), commitDateEdit: fn(),
          cancelDateEdit: fn(), dateEditError: '',
        }}
        snapshot={{
          snapshots: [], activeSnapshotId: null, onSelectSnapshot: fn(), onSaveSnapshot: fn(), onDeleteSnapshot: fn(),
          readOnly: false,
        }}
        labels={{
          solidBarLabel: 'Design, Code, Test', hatchedBarLabel: 'Delivery Uncertainty', finishDateLabel: 'Project Finish Date',
          mostLikelyLineLabel: 'Most Likely Finish', inProgressLabel: 'In Progress',
        }}
        settings={{
          displaySettings: DEFAULT_DISPLAY_SETTINGS, setDisplaySettings: fn(), chartColors: DEFAULT_CHART_COLORS,
          onColorsChange: fn(), showColorSettings: false, setShowColorSettings: fn(), showTodayLine: true,
          setShowTodayLine: fn(), liveTodayDateOverride: '', setTodayDateOverride: fn(), showFinishDateLine: false,
          setShowFinishDateLine: fn(), preparedBy: '', setPreparedBy: fn(), showPreparedBy: false, setShowPreparedBy: fn(),
          showMostLikelyLine: false, setShowMostLikelyLine: fn(), showMonths: false, setShowMonths: fn(),
        }}
      />
    </ThemeWrapper>
  );
}

async function copyAndGetCaptured() {
  renderChart();
  fireEvent.click(screen.getByTitle('Copy Chart as Image'));
  await waitFor(() => expect(html2canvas).toHaveBeenCalledTimes(1));
  const [element, options] = html2canvas.mock.calls[0] as [HTMLElement, { ignoreElements: (el: Element) => boolean }];
  return { element, options };
}

describe('Copy Chart as Image', () => {
  beforeEach(() => {
    html2canvas.mockReset();
    html2canvas.mockResolvedValue({ toBlob: (cb: (b: Blob | null) => void) => cb(new Blob(['png'])) });
    Object.assign(navigator, { clipboard: { write: vi.fn().mockResolvedValue(undefined) } });
    (globalThis as { ClipboardItem?: unknown }).ClipboardItem = class { constructor(public items: unknown) {} };
  });

  it('captures an element that sizes to its content, never wider than the column', async () => {
    const { element } = await copyAndGetCaptured();
    expect(element.style.width).toBe('fit-content');
    expect(element.style.maxWidth).toBe('100%');
  });

  it('the captured element holds the header, the chart and the legend', async () => {
    const { element } = await copyAndGetCaptured();
    expect(element.textContent).toContain('Date Prepared');
    expect(element.querySelector('svg[width="1100"]')).not.toBeNull();
    expect(element.textContent).toContain('Design, Code, Test');
  });

  it('still leaves the copy button and other tagged controls out of the image', async () => {
    const { element, options } = await copyAndGetCaptured();
    const button = element.querySelector('button.copy-image-button');
    expect(button).not.toBeNull();
    expect(options.ignoreElements(button!)).toBe(true);
    expect(options.ignoreElements(element.querySelector('svg')!)).toBe(false);
  });
});
