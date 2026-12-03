// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Chart settings panel with display options, colors, and presets

import { useId, useState } from 'react';
import { ChartColors, ChartDisplaySettings } from '../../shared/types';
import { useTheme } from '../../context/ThemeContext';
import { ColorSwatchPicker, GrayscaleSwatchPicker, PresetButtonGroup } from '../../shared/components/ColorPickers';
import { COLOR_PRESETS } from '../../shared/utils/colors';
import { sanitizeString, isValidDateFormat, getWorkDayWarning } from '../../shared/utils/validation';
import { finishDateError } from '../projects/ProjectDialog';
import { useBufferedField } from '../../shared/hooks';

interface ChartSettingsProps {
  showColorSettings: boolean;
  setShowColorSettings: (show: boolean) => void;
  showTodayLine: boolean;
  setShowTodayLine: (show: boolean) => void;
  /** v0.28.0 — status-date override ('' = draw the line at the real date). */
  todayDateOverride: string;
  setTodayDateOverride: (date: string) => void;
  /** True when the committed status date sits outside the chart's date span. */
  statusDateOutOfRange: boolean;
  showFinishDateLine: boolean;
  setShowFinishDateLine: (show: boolean) => void;
  showMostLikelyLine: boolean;
  setShowMostLikelyLine: (show: boolean) => void;
  showMonths: boolean;
  setShowMonths: (show: boolean) => void;
  /**
   * v0.38.0 — the shown project's CURRENT finish date ('' = none), bound to the field beside Show Finish Date. The live
   * value, not the effective one: while a snapshot is open the chart draws the snapshot's frozen date, but the field
   * keeps showing (and editing) the project's own.
   */
  projectFinishDate: string;
  /** Sets the shown project's finish date; '' removes it. */
  setProjectFinishDate: (date: string) => void;
  /** The shown project's effective work week, for the non-working-day warning. */
  workDays?: number[];
  hasMostLikelyReleases: boolean;
  displaySettings: ChartDisplaySettings;
  setDisplaySettings: (settings: ChartDisplaySettings) => void;
  chartColors: ChartColors;
  onColorsChange: (colors: ChartColors, presetName?: string) => void;
  activePreset?: string;
  preparedBy: string;
  setPreparedBy: (name: string) => void;
  showPreparedBy: boolean;
  setShowPreparedBy: (show: boolean) => void;
}

export function ChartSettings({
  showColorSettings,
  setShowColorSettings,
  showTodayLine,
  setShowTodayLine,
  todayDateOverride,
  setTodayDateOverride,
  statusDateOutOfRange,
  showFinishDateLine,
  setShowFinishDateLine,
  showMostLikelyLine,
  setShowMostLikelyLine,
  showMonths,
  setShowMonths,
  projectFinishDate,
  setProjectFinishDate,
  workDays,
  hasMostLikelyReleases,
  displaySettings,
  setDisplaySettings,
  chartColors,
  onColorsChange,
  activePreset,
  preparedBy,
  setPreparedBy,
  showPreparedBy,
  setShowPreparedBy
}: ChartSettingsProps) {
  const { colors } = useTheme();

  // v0.27.0 (Pass 4, A3): commit Prepared By on blur/Enter/unmount, not per
  // keystroke. Avoids one cloud write per typing pause and prevents
  // sanitizeString from trimming a trailing space the user is about to type.
  const preparedByField = useBufferedField({
    storeValue: preparedBy,
    onCommit: setPreparedBy,
    sanitize: (v) => sanitizeString(v, 100),
  });

  // v0.28.0 — status date. Buffered for the same reason as Prepared By, and
  // because a date input fires onChange for each completed segment while the
  // user types a year ("0002-…", "0020-…"): committing per keystroke would
  // fight the typing. A committed value is either a valid date or ''; anything
  // else clears the override, having warned via the hint below.
  const panelId = useId();
  const statusDateField = useBufferedField({
    storeValue: todayDateOverride,
    onCommit: setTodayDateOverride,
    sanitize: (v) => (v === '' || isValidDateFormat(v) ? v : ''),
  });

  const statusDateDraftInvalid = statusDateField.draft !== '' && !isValidDateFormat(statusDateField.draft);

  // v0.38.0 — the project finish date, editable here as well as on the Projects tab. Buffered like the status date,
  // with one difference: an invalid entry KEEPS the saved date instead of clearing it, because clearing a status date
  // only moves a line while clearing a finish date deletes project data. A date input reports a half-typed date as ''
  // — the same as a deliberate clear — so `validity.badInput` is what tells them apart.
  const [finishDateBadInput, setFinishDateBadInput] = useState(false);
  // A saved date that changes from elsewhere (the Projects tab) ends any half-typed entry here.
  const [prevProjectFinishDate, setPrevProjectFinishDate] = useState(projectFinishDate);
  if (projectFinishDate !== prevProjectFinishDate) {
    setPrevProjectFinishDate(projectFinishDate);
    setFinishDateBadInput(false);
  }
  const finishDateField = useBufferedField({
    storeValue: projectFinishDate,
    onCommit: (value) => {
      if (value === projectFinishDate) return;
      setProjectFinishDate(value);
      // A first finish date should show at once: tick Show Finish Date if it had been unticked.
      if (value !== '' && projectFinishDate === '' && !showFinishDateLine) setShowFinishDateLine(true);
    },
    sanitize: (v) => {
      if (finishDateBadInput) return projectFinishDate;
      return v === '' || isValidDateFormat(v) ? v : projectFinishDate;
    },
  });
  const finishDateMessage = finishDateBadInput
    ? 'Please enter a complete date'
    : finishDateField.draft !== '' && !isValidDateFormat(finishDateField.draft)
      ? (finishDateError(finishDateField.draft) || 'Please enter a valid date')
      : '';
  const finishDateWorkDayWarning = !finishDateMessage && finishDateField.draft
    ? getWorkDayWarning(finishDateField.draft, workDays)
    : '';

  return (
    <div style={{ marginTop: '2rem' }}>
      {/* A real button inside the heading (FRAME26 clean-up, v0.35.0): it was an h3 with onClick, out of the Tab order.
          The button takes the heading's font and colour, so its look is unchanged; the arrow is hidden from screen
          readers, which hear "Chart Settings, collapsed / expanded". */}
      <h3
        style={{
          fontSize: '1.2rem',
          marginBottom: '1rem',
          color: colors.text,
          userSelect: 'none'
        }}
      >
        <button
          type="button"
          className="chart-settings-toggle"
          aria-expanded={showColorSettings}
          aria-controls={panelId}
          onClick={() => setShowColorSettings(!showColorSettings)}
        >
          Chart Settings <span aria-hidden="true">{showColorSettings ? '▲' : '▼'}</span>
        </button>
      </h3>

      {showColorSettings && (
        <div id={panelId} style={{ padding: '1.5rem', background: colors.surface, borderRadius: '8px', border: `1px solid ${colors.border}` }}>
          {/* Toggle Settings */}
          <div style={{ marginBottom: '1.5rem' }}>
            {/* Wraps when the panel is narrow (125 % and 150 % zoom), rather than running off the window (v0.36.0). */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2rem', rowGap: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                  <input
                    name="showTodayLine"
                    type="checkbox"
                    checked={showTodayLine}
                    onChange={(e) => setShowTodayLine(e.target.checked)}
                    style={{ cursor: 'pointer' }}
                  />
                  <span>Show Today&apos;s Date</span>
                </label>
                <input
                  name="todayDateOverride"
                  aria-label="Status date — leave blank to use today's date"
                  title="Draw the line at a date other than today (e.g. an upcoming sprint review). Leave blank to use today. Date Prepared is unaffected."
                  type="date"
                  className={statusDateField.draft ? 'has-value' : ''}
                  value={statusDateField.draft}
                  onChange={statusDateField.handleChange}
                  onFocus={statusDateField.handleFocus}
                  onBlur={statusDateField.handleBlur}
                  onKeyDown={statusDateField.handleKeyDown}
                  min="2000-01-01"
                  max="2050-12-31"
                  style={{
                    padding: '0.3rem 0.5rem',
                    border: `1px solid ${statusDateDraftInvalid ? '#dc2626' : colors.inputBorder}`,
                    borderRadius: '4px',
                    fontSize: '0.9rem',
                    background: colors.inputBg,
                    color: colors.text,
                    width: '150px'
                  }}
                />
              </div>
              {/* v0.38.0: always shown, with the project's finish date beside it. It was hidden until the project had a
                  finish date, so nothing here pointed a new user to where one is set. */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                  <input
                    name="showFinishDateLine"
                    type="checkbox"
                    checked={showFinishDateLine}
                    onChange={(e) => setShowFinishDateLine(e.target.checked)}
                    style={{ cursor: 'pointer' }}
                  />
                  <span>Show Finish Date</span>
                </label>
                <input
                  name="projectFinishDate"
                  aria-label="Project finish date — leave blank for none"
                  aria-invalid={finishDateMessage ? true : undefined}
                  title="The finish date of the project shown on this chart. You can also set it on the Projects tab."
                  type="date"
                  className={finishDateField.draft ? 'has-value' : ''}
                  value={finishDateField.draft}
                  onChange={(e) => {
                    setFinishDateBadInput(e.target.validity?.badInput === true);
                    finishDateField.handleChange(e);
                  }}
                  onFocus={finishDateField.handleFocus}
                  onBlur={finishDateField.handleBlur}
                  onKeyDown={finishDateField.handleKeyDown}
                  min="2000-01-01"
                  max="2050-12-31"
                  style={{
                    padding: '0.3rem 0.5rem',
                    border: `1px solid ${finishDateMessage ? '#dc2626' : colors.inputBorder}`,
                    borderRadius: '4px',
                    fontSize: '0.9rem',
                    background: colors.inputBg,
                    color: colors.text,
                    width: '150px'
                  }}
                />
              </div>
              {hasMostLikelyReleases && (
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input
                    name="showMostLikelyLine"
                    type="checkbox"
                    checked={showMostLikelyLine}
                    onChange={(e) => setShowMostLikelyLine(e.target.checked)}
                    style={{ cursor: 'pointer' }}
                  />
                  <span>Show Most Likely Finish</span>
                </label>
              )}
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                <input
                  name="showMonths"
                  type="checkbox"
                  checked={showMonths}
                  onChange={(e) => setShowMonths(e.target.checked)}
                  style={{ cursor: 'pointer' }}
                />
                <span>Show Months</span>
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                  <input
                    name="showPreparedBy"
                    type="checkbox"
                    checked={showPreparedBy}
                    onChange={(e) => setShowPreparedBy(e.target.checked)}
                    style={{ cursor: 'pointer' }}
                  />
                  <span>Show Prepared By</span>
                </label>
                <input
                  name="preparedBy"
                  aria-label="Prepared by"
                  type="text"
                  value={preparedByField.draft}
                  onChange={preparedByField.handleChange}
                  onFocus={preparedByField.handleFocus}
                  onBlur={preparedByField.handleBlur}
                  onKeyDown={preparedByField.handleKeyDown}
                  placeholder="Enter your name"
                  maxLength={100}
                  autoComplete="name"
                  style={{
                    padding: '0.3rem 0.5rem',
                    border: `1px solid ${colors.inputBorder}`,
                    borderRadius: '4px',
                    fontSize: '0.9rem',
                    background: colors.inputBg,
                    color: colors.text,
                    width: '180px'
                  }}
                />
              </div>
            </div>

            {/* v0.28.0 — status-date feedback. An invalid or out-of-range date
                draws no line at all; without this the field reads as broken. */}
            {statusDateDraftInvalid && (
              <p style={{ margin: '0.5rem 0 0', fontSize: '0.85rem', color: '#dc2626' }}>
                Enter a date between 2000-01-01 and 2050-12-31. Leaving this blank uses today&apos;s date.
              </p>
            )}
            {!statusDateDraftInvalid && statusDateOutOfRange && (
              <p style={{ margin: '0.5rem 0 0', fontSize: '0.85rem', color: '#d97706' }}>
                This status date falls outside the chart&apos;s date range, so no line is drawn. Pick a date between the earliest start and the latest finish, or the project finish date while Show Finish Date is on.
              </p>
            )}
            {/* v0.38.0 — finish-date feedback: the saved date is kept while this shows. */}
            {finishDateMessage && (
              <p style={{ margin: '0.5rem 0 0', fontSize: '0.85rem', color: '#dc2626' }}>
                Project finish date: {finishDateMessage}. The saved date is unchanged.
              </p>
            )}
            {finishDateWorkDayWarning && (
              <p style={{ margin: '0.5rem 0 0', fontSize: '0.85rem', color: '#d97706' }}>
                Project finish date: {finishDateWorkDayWarning}
              </p>
            )}
          </div>

          {/* Display Settings */}
          <div style={{ marginBottom: '1.5rem' }}>
            {/* One row when it fits, wrapping when the panel is narrow (styles/globals.css, v0.36.0). */}
            <div className="chart-display-settings">
              <PresetButtonGroup
                label="Release Name Font Size"
                value={displaySettings.releaseNameFontSize}
                options={[
                  { value: '14', label: 'Small' },
                  { value: '16', label: 'Medium' },
                  { value: '18', label: 'Large' }
                ]}
                onChange={(value) => setDisplaySettings({ ...displaySettings, releaseNameFontSize: value as '14' | '16' | '18' })}
              />
              <PresetButtonGroup
                label="Date Label Font Size"
                value={displaySettings.dateLabelFontSize}
                options={[
                  { value: '11', label: 'Small' },
                  { value: '13', label: 'Medium' },
                  { value: '15', label: 'Large' }
                ]}
                onChange={(value) => setDisplaySettings({ ...displaySettings, dateLabelFontSize: value as '11' | '13' | '15' })}
              />
              <GrayscaleSwatchPicker
                label="Date Label Color"
                value={displaySettings.dateLabelColor}
                onChange={(color) => setDisplaySettings({ ...displaySettings, dateLabelColor: color as '#999' | '#666' | '#333' | '#000' })}
              />
              <PresetButtonGroup
                label="Vertical Line Width"
                value={displaySettings.verticalLineWidth}
                options={[
                  { value: '2', label: 'Thin' },
                  { value: '3', label: 'Medium' },
                  { value: '4', label: 'Thick' }
                ]}
                onChange={(value) => setDisplaySettings({ ...displaySettings, verticalLineWidth: value as '2' | '3' | '4' })}
              />
              <PresetButtonGroup
                label="Bar Height"
                value={displaySettings.barHeight}
                options={[
                  { value: '30', label: 'S' },
                  { value: '40', label: 'M' },
                  { value: '50', label: 'L' }
                ]}
                onChange={(value) => setDisplaySettings({ ...displaySettings, barHeight: value as '30' | '40' | '50' })}
              />
              <PresetButtonGroup
                label="Row Spacing"
                value={displaySettings.rowSpacing}
                options={[
                  { value: '20', label: 'S' },
                  { value: '25', label: 'M' },
                  { value: '30', label: 'L' }
                ]}
                onChange={(value) => setDisplaySettings({ ...displaySettings, rowSpacing: value as '20' | '25' | '30' })}
              />
            </div>
          </div>

          {/* Color Settings */}
          <div style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '1rem' }}>
              <ColorSwatchPicker
                label="Solid Bar"
                value={chartColors.solidBar}
                onChange={(color) => onColorsChange({ ...chartColors, solidBar: color })}
              />
              <ColorSwatchPicker
                label="Hatched Bar"
                value={chartColors.hatchedBar}
                onChange={(color) => onColorsChange({ ...chartColors, hatchedBar: color })}
                hatched
              />
              <ColorSwatchPicker
                label="In Progress"
                value={chartColors.inProgressBar}
                onChange={(color) => onColorsChange({ ...chartColors, inProgressBar: color })}
              />
              <ColorSwatchPicker
                label="Completed"
                value={chartColors.completedBar}
                onChange={(color) => onColorsChange({ ...chartColors, completedBar: color })}
              />
              <ColorSwatchPicker
                label="Today's Date"
                value={chartColors.todayLine}
                onChange={(color) => onColorsChange({ ...chartColors, todayLine: color })}
              />
              <ColorSwatchPicker
                label="Project Finish Date"
                value={chartColors.finishDateLine}
                onChange={(color) => onColorsChange({ ...chartColors, finishDateLine: color })}
              />
              {showMostLikelyLine && (
                <ColorSwatchPicker
                  label="Most Likely"
                  value={chartColors.mostLikelyLine}
                  onChange={(color) => onColorsChange({ ...chartColors, mostLikelyLine: color })}
                />
              )}
            </div>
          </div>

          {/* Color Presets */}
          <div>
            <h4 style={{ fontSize: '0.9rem', marginBottom: '0.5rem', color: colors.textSecondary }}>Color Presets</h4>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {Object.keys(COLOR_PRESETS).map(presetName => {
                const isActive = activePreset === presetName;
                return (
                  <button
                    key={presetName}
                    onClick={() => onColorsChange(COLOR_PRESETS[presetName], presetName)}
                    style={{
                      padding: '0.5rem 1rem',
                      background: isActive ? colors.activePresetBg : colors.buttonBg,
                      border: isActive ? '2px solid #0070f3' : `2px solid ${colors.borderLight}`,
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                      fontWeight: isActive ? '600' : 'normal',
                      color: colors.text
                    }}
                  >
                    {presetName}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
