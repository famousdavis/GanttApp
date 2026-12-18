// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The one table of the page's saved settings (v0.40.0). Each test runs over every row, so a field added to the page
// and missed somewhere fails by its name.

import { describe, expect, it } from 'vitest';
import type { AppData } from '../../types/app';
import { appDataToUserSettings } from '../firestore-converters';
import {
  PAGE_SETTING_KEYS, buildSettingsPayload, initialPageSettings, keepChangedSettings, settingsFromLoad, shownUserSettings,
  type PageSettings,
} from '../page-settings';

const NONE: AppData = { projects: [], releases: [] };
const initial = initialPageSettings();

/** A value other than the initial one, for every row: the type makes a new row need one here. */
const CHANGED: Required<PageSettings> = {
  chartColors: { ...initial.chartColors, solidBar: '#123456' }, activePreset: 'Ocean',
  displaySettings: { ...initial.displaySettings, barHeight: '50' },
  solidBarLabel: 'Solid', hatchedBarLabel: 'Hatched', finishDateLabel: 'Finish', mostLikelyLineLabel: 'Likely', inProgressLabel: 'Going',
  showTodayLine: false, todayDateOverride: '2026-02-03', showFinishDateLine: false, showMostLikelyLine: true, showMonths: true,
  preparedBy: 'Ann', showPreparedBy: true, exportAttribution: { name: 'A', identifier: 'B' }, globalWorkDays: [1, 2],
};
/** Where each is saved; a legend label is one entry of `legendLabels`. Colours and the preset travel in the data. */
const SAVED_AS: Record<keyof PageSettings, keyof AppData | null> = {
  chartColors: null, activePreset: null, displaySettings: 'chartDisplaySettings', solidBarLabel: 'legendLabels',
  hatchedBarLabel: 'legendLabels', finishDateLabel: 'legendLabels', mostLikelyLineLabel: 'legendLabels',
  inProgressLabel: 'legendLabels', showTodayLine: 'showTodayLine', todayDateOverride: 'todayDateOverride',
  showFinishDateLine: 'showFinishDateLine', showMostLikelyLine: 'showMostLikelyLine', showMonths: 'showMonths',
  preparedBy: 'preparedBy', showPreparedBy: 'showPreparedBy', exportAttribution: 'exportAttribution', globalWorkDays: 'globalWorkDays',
};
const changed = (key: keyof PageSettings): PageSettings => ({ ...initial, [key]: CHANGED[key] });

it('has a row for every saved setting', () => {
  expect([...PAGE_SETTING_KEYS].sort()).toEqual(Object.keys(CHANGED).sort());
});

describe.each(PAGE_SETTING_KEYS.map((key) => [key]))('%s', (key) => {
  it('changed alone, is the only thing a save to the account would write', () => {
    const before = shownUserSettings(NONE) as unknown as Record<string, unknown>;
    const data = key === 'chartColors' || key === 'activePreset' ? { ...NONE, [key]: CHANGED[key] } : NONE;
    const after = appDataToUserSettings(buildSettingsPayload(data, changed(key))) as unknown as Record<string, unknown>;
    const fields = Array.from(new Set([...Object.keys(before), ...Object.keys(after)]));
    expect(fields.filter((f) => JSON.stringify(before[f]) !== JSON.stringify(after[f]))).toHaveLength(1);
  });

  it('comes back from a load as it was saved, over nothing of the page\'s', () => {
    const field = SAVED_AS[key];
    const payload = buildSettingsPayload(NONE, changed(key));
    if (field === null) expect(settingsFromLoad({ ...NONE, [key]: CHANGED[key] })[key]).toEqual(CHANGED[key]);
    else {
      expect(payload).toHaveProperty(field);
      expect(settingsFromLoad(payload)).toEqual(changed(key));
    }
    expect(settingsFromLoad(NONE)).toEqual(initial); // absent: the initial value
  });

  it('changed while a reload reads, keeps its value, and nothing else does', () => {
    const loaded = settingsFromLoad({ ...NONE, preparedBy: 'Loaded', showMonths: false });
    expect(keepChangedSettings(loaded, initial, changed(key))).toEqual({ settings: { ...loaded, [key]: CHANGED[key] }, kept: true });
    expect(keepChangedSettings(loaded, initial, { ...initial })).toEqual({ settings: loaded, kept: false });
  });
});

it('a cleared label or status date is taken out of the data it was loaded with', () => {
  const loaded: AppData = { ...NONE, legendLabels: { solidBar: 'Old' }, todayDateOverride: '2026-02-03' };
  const payload = buildSettingsPayload(loaded, initial);
  expect(payload).not.toHaveProperty('legendLabels');
  expect(payload).not.toHaveProperty('todayDateOverride');
});
