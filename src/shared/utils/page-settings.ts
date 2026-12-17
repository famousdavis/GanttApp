// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Every saved setting, once (v0.40.0). One table builds the page's initial settings, the reset at a sign-in or
// sign-out, the values a load sets, a reload's kept-setting comparison, the save payload, and the values a cloud save
// is compared with where the account holds none. Before v0.40.0 four hand-written lists held the same fields, and a
// field missing from one of them was silently reverted or saved over.

import type { AppData } from '../types/app';
import type { ChartColors, ChartDisplaySettings } from '../types/models';
import type { ExportAttribution, FirestoreUserSettings } from '../types/firestore';
import { DEFAULT_CHART_COLORS, DEFAULT_DISPLAY_SETTINGS } from './colors';
import { DEFAULT_WORK_DAYS, sanitizeWorkDays } from './validation';
import { appDataToUserSettings } from './firestore-converters';

/** The page's saved settings. `''` in a label means "not customized"; `''` in todayDateOverride, "the real date". */
export interface PageSettings {
  /** Chart colours and the preset travel in AppData itself, so the save payload does not write them again. */
  chartColors: ChartColors;
  activePreset: string | undefined;
  displaySettings: ChartDisplaySettings;
  solidBarLabel: string;
  hatchedBarLabel: string;
  finishDateLabel: string;
  mostLikelyLineLabel: string;
  inProgressLabel: string;
  showTodayLine: boolean;
  todayDateOverride: string;
  showFinishDateLine: boolean;
  showMostLikelyLine: boolean;
  showMonths: boolean;
  preparedBy: string;
  showPreparedBy: boolean;
  exportAttribution: ExportAttribution | undefined;
  globalWorkDays: number[] | undefined;
}

type Row<V> = {
  initial: () => V;
  /** The loaded data's value for this setting, or undefined when it holds none. */
  loaded: (data: AppData) => V | undefined;
};

const label = (key: keyof NonNullable<AppData['legendLabels']>): Row<string> => ({
  initial: () => '',
  loaded: (d) => d.legendLabels?.[key] || undefined,
});

const toggle = (
  key: 'showTodayLine' | 'showFinishDateLine' | 'showMostLikelyLine' | 'showMonths' | 'showPreparedBy',
  initial: boolean,
): Row<boolean> => ({ initial: () => initial, loaded: (d) => d[key] });

const text = (key: 'todayDateOverride' | 'preparedBy'): Row<string> => ({
  initial: () => '',
  loaded: (d) => (typeof d[key] === 'string' ? d[key] : undefined),
});

const PAGE_SETTINGS: { [K in keyof PageSettings]: Row<PageSettings[K]> } = {
  chartColors: { initial: () => DEFAULT_CHART_COLORS, loaded: (d) => d.chartColors },
  activePreset: { initial: () => undefined, loaded: (d) => d.activePreset || undefined },
  displaySettings: { initial: () => DEFAULT_DISPLAY_SETTINGS, loaded: (d) => d.chartDisplaySettings },
  solidBarLabel: label('solidBar'),
  hatchedBarLabel: label('hatchedBar'),
  finishDateLabel: label('finishDateLine'),
  mostLikelyLineLabel: label('mostLikelyLine'),
  inProgressLabel: label('inProgress'),
  showTodayLine: toggle('showTodayLine', true),
  todayDateOverride: text('todayDateOverride'),
  showFinishDateLine: toggle('showFinishDateLine', true),
  showMostLikelyLine: toggle('showMostLikelyLine', false),
  showMonths: toggle('showMonths', false),
  preparedBy: text('preparedBy'),
  showPreparedBy: toggle('showPreparedBy', false),
  exportAttribution: {
    initial: () => undefined,
    loaded: (d) => (d.exportAttribution && typeof d.exportAttribution === 'object' ? d.exportAttribution : undefined),
  },
  globalWorkDays: {
    initial: () => [...DEFAULT_WORK_DAYS],
    loaded: (d) => (Array.isArray(d.globalWorkDays) ? sanitizeWorkDays(d.globalWorkDays) : undefined),
  },
};

export const PAGE_SETTING_KEYS = Object.keys(PAGE_SETTINGS) as (keyof PageSettings)[];

function build(value: (row: Row<unknown>) => unknown): PageSettings {
  const out: Record<string, unknown> = {};
  PAGE_SETTING_KEYS.forEach((key) => { out[key] = value(PAGE_SETTINGS[key]); });
  return out as unknown as PageSettings;
}

/** The settings a page starts with, and is reset to when the place it shows changes. */
export function initialPageSettings(): PageSettings {
  return build((row) => row.initial());
}

/**
 * The settings a load sets: each one's loaded value, or its initial value where the load holds none. Never the value
 * already in the page, which at a sign-in belongs to this browser and must not reach the account.
 */
export function settingsFromLoad(data: AppData): PageSettings {
  return build((row) => row.loaded(data) ?? row.initial());
}

/** `target` with each setting the person changed between `start` and `now` kept at its value now. */
export function keepChangedSettings(
  target: PageSettings, start: PageSettings, now: PageSettings,
): { settings: PageSettings; kept: boolean } {
  const changed = PAGE_SETTING_KEYS.filter((key) => now[key] !== start[key]);
  if (changed.length === 0) return { settings: target, kept: false };
  const out: Record<string, unknown> = { ...target };
  changed.forEach((key) => { out[key] = now[key]; });
  return { settings: out as unknown as PageSettings, kept: true };
}

/**
 * What a save sends: the page's data with its settings written in. A cleared setting (every legend label, the status
 * date) is deleted, because `data` still carries the value it was loaded with and a spread cannot remove one.
 */
export function buildSettingsPayload(data: AppData, s: PageSettings): AppData {
  const labels: NonNullable<AppData['legendLabels']> = {
    ...(s.solidBarLabel && { solidBar: s.solidBarLabel }),
    ...(s.hatchedBarLabel && { hatchedBar: s.hatchedBarLabel }),
    ...(s.finishDateLabel && { finishDateLine: s.finishDateLabel }),
    ...(s.mostLikelyLineLabel && { mostLikelyLine: s.mostLikelyLineLabel }),
    ...(s.inProgressLabel && { inProgress: s.inProgressLabel }),
  };
  const hasLabels = Object.keys(labels).length > 0;
  const payload: AppData = {
    ...data,
    ...(hasLabels && { legendLabels: labels }),
    chartDisplaySettings: s.displaySettings,
    preparedBy: s.preparedBy,
    showPreparedBy: s.showPreparedBy,
    showTodayLine: s.showTodayLine,
    showFinishDateLine: s.showFinishDateLine,
    showMostLikelyLine: s.showMostLikelyLine,
    showMonths: s.showMonths,
    ...(s.todayDateOverride && { todayDateOverride: s.todayDateOverride }),
    ...(s.exportAttribution && { exportAttribution: s.exportAttribution }),
    ...(s.globalWorkDays && s.globalWorkDays.length > 0 && { globalWorkDays: s.globalWorkDays }),
  };
  if (!hasLabels) delete payload.legendLabels;
  if (!s.todayDateOverride) delete payload.todayDateOverride;
  return payload;
}

/**
 * The account's settings as a page shows them: `data`'s, with each one the account holds no value for at the page's
 * initial value. A cloud save is compared with this, so it writes only what the person changed, and never a default
 * over a value another tab has stored since (a first save to a new account included).
 */
export function shownUserSettings(data: AppData): FirestoreUserSettings {
  const none: AppData = { projects: [], releases: [] };
  return { ...appDataToUserSettings(buildSettingsPayload(none, initialPageSettings())), ...appDataToUserSettings(data) };
}
