// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Settings. Signed in they are the account's, signed out this browser's. Signing in and out, and where projects are
// kept, are the account button's (v0.40.0).

import { useTheme } from '../../context/ThemeContext';
import { useStorage } from '../../context/StorageContext';
import { useAppData } from '../../context/AppDataContext';
import { DEFAULT_WORK_DAYS } from '../../shared/utils/validation';
import { LocalStorageWarningToggle } from '../../shared/components/LocalStorageWarningToggle';
import { ExportAttributionSection } from './ExportAttributionSection';
import { ExportProjectsSection } from './ExportProjectsSection';
import { WorkWeekSection } from './WorkWeekSection';
import { DefaultLegendLabelsSection } from './DefaultLegendLabelsSection';

export function SettingsTab() {
  const { colors } = useTheme();
  const { storage } = useStorage();
  const {
    data,
    exportAttribution, setExportAttribution,
    globalWorkDays, setGlobalWorkDays,
    solidBarLabel, setSolidBarLabel,
    hatchedBarLabel, setHatchedBarLabel,
    finishDateLabel, setFinishDateLabel,
    mostLikelyLineLabel, setMostLikelyLineLabel,
    inProgressLabel, setInProgressLabel,
  } = useAppData();

  return (
    <div style={{ maxWidth: '800px' }}>
      {/* The heading, "Settings", is the frame's h1, in pages/index.tsx's heading row (FRAME26, v0.34.0). */}

      <ExportAttributionSection
        colors={colors}
        exportAttribution={exportAttribution}
        onChangeAttribution={setExportAttribution}
      />

      <ExportProjectsSection
        colors={colors}
        projects={data.projects}
        data={data}
        storage={storage}
      />

      <WorkWeekSection
        colors={colors}
        globalWorkDays={globalWorkDays}
        onChange={setGlobalWorkDays}
        onReset={() => setGlobalWorkDays([...DEFAULT_WORK_DAYS])}
      />

      <DefaultLegendLabelsSection
        colors={colors}
        solidBarLabel={solidBarLabel}
        setSolidBarLabel={setSolidBarLabel}
        hatchedBarLabel={hatchedBarLabel}
        setHatchedBarLabel={setHatchedBarLabel}
        finishDateLabel={finishDateLabel}
        setFinishDateLabel={setFinishDateLabel}
        mostLikelyLineLabel={mostLikelyLineLabel}
        setMostLikelyLineLabel={setMostLikelyLineLabel}
        inProgressLabel={inProgressLabel}
        setInProgressLabel={setInProgressLabel}
      />

      <LocalStorageWarningToggle colors={colors} />
    </div>
  );
}
