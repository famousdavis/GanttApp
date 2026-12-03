// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Renders the real GanttChart with inert handlers, for tests that need the whole chart (v0.36.3, shared in v0.36.4).

import { vi } from 'vitest';
import { render } from '@testing-library/react';
import { GanttChart, ChartSettingsGroupProps } from '../features/chart/GanttChart';
import { ThemeWrapper } from './ThemeWrapper';
import { DEFAULT_CHART_COLORS, DEFAULT_DISPLAY_SETTINGS } from '../shared/utils/colors';
import type { Release } from '../shared/types';

export const SAMPLE_RELEASES: Release[] = [
  { id: 'r1', projectId: 'p1', name: 'Release 1', startDate: '2026-12-01', earlyFinishDate: '2027-02-01', lateFinishDate: '2027-03-01' },
];

export interface RenderGanttChartOptions {
  releases?: Release[];
  projectFinishDate?: string;
  settings?: Partial<ChartSettingsGroupProps>;
  /** The effective status date the chart draws its today line at (v0.37.0). */
  todayDateOverride?: string;
}

export function renderGanttChart({ releases = SAMPLE_RELEASES, projectFinishDate, settings = {}, todayDateOverride }: RenderGanttChartOptions = {}) {
  const fn = () => vi.fn();
  return render(
    <ThemeWrapper>
      <GanttChart
        releases={releases}
        projectFinishDate={projectFinishDate}
        todayDateOverride={todayDateOverride}
        projects={[{ id: 'p1', name: 'Demo Project', finishDate: projectFinishDate }]}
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
          liveProjectFinishDate: projectFinishDate ?? '', setProjectFinishDate: fn(),
          ...settings,
        }}
      />
    </ThemeWrapper>
  );
}
