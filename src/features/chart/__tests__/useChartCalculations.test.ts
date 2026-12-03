// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

import { describe, it, expect, vi, afterEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useChartCalculations } from '../useChartCalculations';
import { Release, ChartDisplaySettings } from '../../../shared/types/models';
import { DEFAULT_DISPLAY_SETTINGS } from '../../../shared/utils/colors';
import { parseDateLocal } from '../../../shared/utils/dates';

function makeRelease(overrides: Partial<Release> = {}): Release {
  return {
    id: 'r1',
    projectId: 'p1',
    name: 'Release 1',
    startDate: '2026-01-01',
    earlyFinishDate: '2026-03-01',
    lateFinishDate: '2026-06-01',
    ...overrides,
  };
}

const defaultSettings: ChartDisplaySettings = DEFAULT_DISPLAY_SETTINGS;

describe('useChartCalculations', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  describe('dimensions', () => {
    it('calculates chart height based on release count and display settings', () => {
      const releases = [makeRelease({ id: 'r1' }), makeRelease({ id: 'r2' }), makeRelease({ id: 'r3' })];
      const { result } = renderHook(() => useChartCalculations(releases, defaultSettings));

      // barHeight=30 + rowSpacing=25 = 55 rowHeight; 3 * 55 + 80 = 245
      expect(result.current.dimensions.chartHeight).toBe(245);
    });

    it('returns fixed dimensions for chart width and margins', () => {
      const releases = [makeRelease()];
      const { result } = renderHook(() => useChartCalculations(releases, defaultSettings));

      expect(result.current.dimensions.chartWidth).toBe(1100);
      expect(result.current.dimensions.leftMargin).toBe(280);
      expect(result.current.dimensions.rightMargin).toBe(50);
      expect(result.current.dimensions.topMargin).toBe(50);
      expect(result.current.dimensions.barHeight).toBe(30);
      expect(result.current.dimensions.rowHeight).toBe(55);
    });

    it('increases height with more releases', () => {
      const oneRelease = [makeRelease()];
      const threeReleases = [
        makeRelease({ id: 'r1' }),
        makeRelease({ id: 'r2' }),
        makeRelease({ id: 'r3' }),
      ];

      const { result: result1 } = renderHook(() => useChartCalculations(oneRelease, defaultSettings));
      const { result: result3 } = renderHook(() => useChartCalculations(threeReleases, defaultSettings));

      expect(result3.current.dimensions.chartHeight).toBeGreaterThan(result1.current.dimensions.chartHeight);
      expect(result3.current.dimensions.chartHeight - result1.current.dimensions.chartHeight).toBe(110); // 2 * 55
    });

    it('respects custom barHeight and rowSpacing from displaySettings', () => {
      const releases = [makeRelease()];
      const customSettings: ChartDisplaySettings = { ...defaultSettings, barHeight: '50', rowSpacing: '30' };
      const { result } = renderHook(() => useChartCalculations(releases, customSettings));

      expect(result.current.dimensions.barHeight).toBe(50);
      expect(result.current.dimensions.rowHeight).toBe(80); // 50 + 30
    });
  });

  describe('dateInfo', () => {
    it('calculates min and max dates from releases', () => {
      const releases = [
        makeRelease({ startDate: '2026-01-01', lateFinishDate: '2026-06-01' }),
        makeRelease({ id: 'r2', startDate: '2026-03-01', lateFinishDate: '2026-09-01' }),
      ];
      const { result } = renderHook(() => useChartCalculations(releases, defaultSettings));

      const minDate = new Date(result.current.dateInfo.minDate);
      const maxDate = new Date(result.current.dateInfo.maxDate);

      expect(minDate.getFullYear()).toBe(2026);
      expect(minDate.getMonth()).toBe(0); // January
      expect(maxDate.getMonth()).toBe(8); // September
    });

    it('calculates dateRange as difference between min and max', () => {
      const releases = [makeRelease({ startDate: '2026-01-01', lateFinishDate: '2026-06-01' })];
      const { result } = renderHook(() => useChartCalculations(releases, defaultSettings));

      expect(result.current.dateInfo.dateRange).toBe(
        result.current.dateInfo.maxDate - result.current.dateInfo.minDate
      );
      expect(result.current.dateInfo.dateRange).toBeGreaterThan(0);
    });

    it('determines if today is within chart range', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 2, 15)); // March 15, 2026

      const releases = [makeRelease({ startDate: '2026-01-01', lateFinishDate: '2026-06-01' })];
      const { result } = renderHook(() => useChartCalculations(releases, defaultSettings));

      expect(result.current.dateInfo.todayInRange).toBe(true);
      expect(result.current.dateInfo.todayX).not.toBeNull();
    });

    it('sets todayX to null when today is outside chart range', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2027, 0, 1)); // January 1, 2027

      const releases = [makeRelease({ startDate: '2026-01-01', lateFinishDate: '2026-06-01' })];
      const { result } = renderHook(() => useChartCalculations(releases, defaultSettings));

      expect(result.current.dateInfo.todayInRange).toBe(false);
      expect(result.current.dateInfo.todayX).toBeNull();
    });

    // v0.28.0 — status-date override
    describe('todayDateOverride (v0.28.0)', () => {
      const releases = [makeRelease({ startDate: '2026-01-01', lateFinishDate: '2026-06-01' })];

      it('draws the line at the override instead of the real date', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(2026, 2, 15)); // March 15, 2026

        const { result: real } = renderHook(() => useChartCalculations(releases, defaultSettings));
        const { result: overridden } = renderHook(() =>
          useChartCalculations(releases, defaultSettings, undefined, false, '2026-05-20')
        );

        expect(real.current.dateInfo.todayDateString).toBe('2026-03-15');
        expect(overridden.current.dateInfo.todayDateString).toBe('2026-05-20');
        expect(overridden.current.dateInfo.todayX).not.toBe(real.current.dateInfo.todayX);
      });

      it('positions the line exactly where the same date maps on the axis', () => {
        const { result } = renderHook(() =>
          useChartCalculations(releases, defaultSettings, undefined, false, '2026-05-20')
        );

        expect(result.current.dateInfo.todayX).toBeCloseTo(result.current.dateToX('2026-05-20'), 5);
      });

      it('falls back to the real date when the override is empty', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(2026, 2, 15));

        const { result } = renderHook(() =>
          useChartCalculations(releases, defaultSettings, undefined, false, '')
        );

        expect(result.current.dateInfo.todayDateString).toBe('2026-03-15');
      });

      it('falls back to the real date when the override is malformed or out of the allowed year range', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(2026, 2, 15));

        for (const bad of ['not-a-date', '2026-02-30', '1999-05-20', '2051-01-01']) {
          const { result } = renderHook(() =>
            useChartCalculations(releases, defaultSettings, undefined, false, bad)
          );
          expect(result.current.dateInfo.todayDateString).toBe('2026-03-15');
          expect(Number.isNaN(result.current.dateInfo.todayX ?? 0)).toBe(false);
        }
      });

      it('hides the line when the override falls after the last release', () => {
        const { result } = renderHook(() =>
          useChartCalculations(releases, defaultSettings, undefined, false, '2026-09-01')
        );

        expect(result.current.dateInfo.todayInRange).toBe(false);
        expect(result.current.dateInfo.todayX).toBeNull();
      });

      it('hides the line when the override falls before the first release', () => {
        const { result } = renderHook(() =>
          useChartCalculations(releases, defaultSettings, undefined, false, '2025-01-01')
        );

        expect(result.current.dateInfo.todayInRange).toBe(false);
        expect(result.current.dateInfo.todayX).toBeNull();
      });

      it('shows the line for an override inside the range even when the real date is outside it', () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(2027, 0, 1)); // real date is past the chart

        const { result } = renderHook(() =>
          useChartCalculations(releases, defaultSettings, undefined, false, '2026-04-01')
        );

        expect(result.current.dateInfo.todayInRange).toBe(true);
        expect(result.current.dateInfo.todayX).not.toBeNull();
      });
    });

    it('includes quarter boundaries within the date range', () => {
      const releases = [makeRelease({ startDate: '2026-01-01', lateFinishDate: '2026-12-31' })];
      const { result } = renderHook(() => useChartCalculations(releases, defaultSettings));

      // Full year should have 4 quarter boundaries (Jan 1, Apr 1, Jul 1, Oct 1)
      expect(result.current.dateInfo.quarterBoundaries.length).toBeGreaterThanOrEqual(3);
    });
  });

  describe('finishDateInfo', () => {
    it('returns finishDateInRange false when no finish date provided', () => {
      const releases = [makeRelease()];
      const { result } = renderHook(() => useChartCalculations(releases, defaultSettings));

      expect(result.current.finishDateInfo.finishDateInRange).toBe(false);
      expect(result.current.finishDateInfo.finishDateX).toBeNull();
    });

    it('calculates finish date position when in range', () => {
      const releases = [makeRelease({ startDate: '2026-01-01', lateFinishDate: '2026-12-01' })];
      const { result } = renderHook(() => useChartCalculations(releases, defaultSettings, '2026-06-01'));

      expect(result.current.finishDateInfo.finishDateInRange).toBe(true);
      expect(result.current.finishDateInfo.finishDateX).not.toBeNull();
    });

    it('returns null position when finish date is outside range', () => {
      const releases = [makeRelease({ startDate: '2026-01-01', lateFinishDate: '2026-06-01' })];
      const { result } = renderHook(() => useChartCalculations(releases, defaultSettings, '2027-01-01'));

      expect(result.current.finishDateInfo.finishDateInRange).toBe(false);
      expect(result.current.finishDateInfo.finishDateX).toBeNull();
    });
  });

  // v0.36.4: while Show Finish Date is on, the span reaches the project finish date, so its line is always drawn.
  describe('the span reaches the finish date while its line is shown', () => {
    const releases = [makeRelease({ startDate: '2026-01-01', lateFinishDate: '2026-06-01' })];
    const plotRight = 1100 - 50; // chartWidth - rightMargin
    const plotLeft = 280; // leftMargin
    const calc = (finish: string | undefined, show: boolean | undefined, today?: string, rels = releases) =>
      renderHook(() => useChartCalculations(rels, defaultSettings, finish, false, today, show)).result.current;

    it('extends the span to a finish date after the last release, and draws the line at its right end', () => {
      const c = calc('2027-01-01', true);
      expect(c.dateInfo.minDate).toBe(parseDateLocal('2026-01-01'));
      expect(c.dateInfo.maxDate).toBe(parseDateLocal('2027-01-01'));
      expect(c.finishDateInfo.finishDateInRange).toBe(true);
      expect(c.finishDateInfo.finishDateX).toBe(plotRight);
    });

    it('extends the span to a finish date before the first release, and draws the line at its left end', () => {
      const c = calc('2025-09-01', true);
      expect(c.dateInfo.minDate).toBe(parseDateLocal('2025-09-01'));
      expect(c.dateInfo.maxDate).toBe(parseDateLocal('2026-06-01'));
      expect(c.finishDateInfo.finishDateX).toBe(plotLeft);
    });

    it('leaves the span alone when the finish date is already inside it', () => {
      const without = calc(undefined, true);
      const inside = calc('2026-03-15', true);
      expect(inside.dateInfo.minDate).toBe(without.dateInfo.minDate);
      expect(inside.dateInfo.maxDate).toBe(without.dateInfo.maxDate);
      expect(inside.finishDateInfo.finishDateInRange).toBe(true);
    });

    it('with the line hidden, the span is the releases\' alone, as before', () => {
      for (const show of [false, undefined]) {
        const c = calc('2027-01-01', show);
        expect(c.dateInfo.maxDate).toBe(parseDateLocal('2026-06-01'));
        expect(c.finishDateInfo.finishDateX).toBeNull();
      }
    });

    it('ignores a finish date that does not parse, so nothing becomes NaN', () => {
      const c = calc('2027-02-30x', true);
      expect(c.dateInfo.maxDate).toBe(parseDateLocal('2026-06-01'));
      expect(Number.isNaN(c.dateInfo.dateRange)).toBe(false);
    });

    it('with no releases the span stays empty, as before', () => {
      const c = calc('2027-01-01', true, undefined, []);
      expect(c.dateInfo.minDate).toBe(Infinity);
      expect(c.dateInfo.maxDate).toBe(-Infinity);
    });

    it('a status date between the last release and the finish date is drawn once the span reaches it', () => {
      expect(calc('2027-01-01', false, '2026-09-01').dateInfo.todayX).toBeNull();
      expect(calc('2027-01-01', true, '2026-09-01').dateInfo.todayX).not.toBeNull();
    });
  });

  describe('dateToX', () => {
    it('converts start date to left margin position', () => {
      const releases = [makeRelease({ startDate: '2026-01-01', lateFinishDate: '2026-06-01' })];
      const { result } = renderHook(() => useChartCalculations(releases, defaultSettings));

      const x = result.current.dateToX('2026-01-01');
      expect(x).toBe(result.current.dimensions.leftMargin);
    });

    it('converts end date to rightmost position', () => {
      const releases = [makeRelease({ startDate: '2026-01-01', lateFinishDate: '2026-06-01' })];
      const { result } = renderHook(() => useChartCalculations(releases, defaultSettings));

      const x = result.current.dateToX('2026-06-01');
      const expectedRight = result.current.dimensions.chartWidth - result.current.dimensions.rightMargin;
      expect(x).toBe(expectedRight);
    });

    it('converts mid-range date to proportional position', () => {
      const releases = [makeRelease({ startDate: '2026-01-01', lateFinishDate: '2026-07-01' })];
      const { result } = renderHook(() => useChartCalculations(releases, defaultSettings));

      const leftX = result.current.dateToX('2026-01-01');
      const rightX = result.current.dateToX('2026-07-01');
      const midX = result.current.dateToX('2026-04-01');

      expect(midX).toBeGreaterThan(leftX);
      expect(midX).toBeLessThan(rightX);
    });

    it('returns increasing X values for chronologically ordered dates', () => {
      const releases = [makeRelease({ startDate: '2026-01-01', lateFinishDate: '2026-12-01' })];
      const { result } = renderHook(() => useChartCalculations(releases, defaultSettings));

      const x1 = result.current.dateToX('2026-02-01');
      const x2 = result.current.dateToX('2026-05-01');
      const x3 = result.current.dateToX('2026-09-01');

      expect(x1).toBeLessThan(x2);
      expect(x2).toBeLessThan(x3);
    });

    it('returns a finite number when all dates are the same (zero dateRange)', () => {
      const sameDate = '2026-03-01';
      const releases = [makeRelease({ startDate: sameDate, earlyFinishDate: sameDate, lateFinishDate: sameDate })];
      const { result } = renderHook(() => useChartCalculations(releases, defaultSettings));

      const x = result.current.dateToX(sameDate);
      expect(Number.isFinite(x)).toBe(true);
      expect(Number.isNaN(x)).toBe(false);

      // Should place at center of drawable area
      const center = result.current.dimensions.leftMargin +
        (result.current.dimensions.chartWidth - result.current.dimensions.leftMargin - result.current.dimensions.rightMargin) / 2;
      expect(x).toBe(center);
    });
  });

  describe('years', () => {
    it('returns all years spanning the date range', () => {
      const releases = [makeRelease({ startDate: '2025-06-01', lateFinishDate: '2027-03-01' })];
      const { result } = renderHook(() => useChartCalculations(releases, defaultSettings));

      expect(result.current.years).toEqual([2025, 2026, 2027]);
    });

    it('returns single year when range is within one year', () => {
      const releases = [makeRelease({ startDate: '2026-01-01', lateFinishDate: '2026-06-01' })];
      const { result } = renderHook(() => useChartCalculations(releases, defaultSettings));

      expect(result.current.years).toEqual([2026]);
    });
  });

  describe('getReleaseColors', () => {
    it('returns chart colors for normal releases', () => {
      const releases = [makeRelease()];
      const { result } = renderHook(() => useChartCalculations(releases, defaultSettings));

      const colors = result.current.getReleaseColors(makeRelease(), { solidBar: '#0070f3', hatchedBar: '#0070f3', completedBar: '#90ee90', inProgressBar: '#f59e0b' });
      expect(colors.solidBar).toBe('#0070f3');
    });

    it('returns completed colors for completed releases', () => {
      const releases = [makeRelease()];
      const { result } = renderHook(() => useChartCalculations(releases, defaultSettings));

      const colors = result.current.getReleaseColors(makeRelease({ status: 'complete' }), { solidBar: '#0070f3', hatchedBar: '#0070f3', completedBar: '#90ee90', inProgressBar: '#f59e0b' });
      expect(colors.solidBar).toBe('#90ee90');
      expect(colors.hatchedBar).toMatch(/^#[0-9a-f]{6}$/);
    });

    it('uses custom completedBar color for completed releases', () => {
      const releases = [makeRelease()];
      const { result } = renderHook(() => useChartCalculations(releases, defaultSettings));

      const colors = result.current.getReleaseColors(makeRelease({ status: 'complete' }), { solidBar: '#0070f3', hatchedBar: '#0070f3', completedBar: '#ff0000', inProgressBar: '#f59e0b' });
      expect(colors.solidBar).toBe('#ff0000');
    });

    it('returns inProgressBar color for in-progress releases', () => {
      const releases = [makeRelease()];
      const { result } = renderHook(() => useChartCalculations(releases, defaultSettings));

      const colors = result.current.getReleaseColors(makeRelease({ status: 'in-progress' }), { solidBar: '#0070f3', hatchedBar: '#0070f3', completedBar: '#90ee90', inProgressBar: '#f59e0b' });
      expect(colors.solidBar).toBe('#f59e0b');
      expect(colors.hatchedBar).toBe('#0070f3');
    });
  });

  // v0.29.10: a date read from the cloud can be any year. Before v0.29.10,
  // this release made the chart compute 1,175,689 month marks, 391,897
  // quarter marks and 97,975 years, and then draw them.
  describe('chart span (v0.29.10)', () => {
    it('bounds the marks for a release dated far in the future', () => {
      const releases = [makeRelease({ startDate: '2026-01-01', lateFinishDate: '100000-01-01' })];
      const { result } = renderHook(() => useChartCalculations(releases, defaultSettings));

      expect(result.current.dateInfo.monthBoundaries.length).toBeLessThanOrEqual(3012);
      expect(result.current.dateInfo.quarterBoundaries.length).toBeLessThanOrEqual(1004);
      expect(result.current.years.length).toBeLessThanOrEqual(251);
      expect(result.current.years[result.current.years.length - 1]).toBe(2250);
    });

    it('keeps the real releases on the chart when another is dated far in the past', () => {
      const releases = [
        makeRelease({ id: 'r1', startDate: '1066-10-14', lateFinishDate: '1066-12-25' }),
        makeRelease({ id: 'r2', startDate: '2026-01-01', lateFinishDate: '2026-12-31' }),
      ];
      const { result } = renderHook(() => useChartCalculations(releases, defaultSettings));

      expect(result.current.years[0]).toBe(2000);
      expect(result.current.dateToX('2026-12-31')).toBeLessThanOrEqual(
        result.current.dimensions.chartWidth - result.current.dimensions.rightMargin
      );
    });

    it('draws the widest span the release form allows exactly as before', () => {
      const releases = [makeRelease({ startDate: '2000-01-01', earlyFinishDate: '2025-01-01', lateFinishDate: '2050-12-31' })];
      const { result } = renderHook(() => useChartCalculations(releases, defaultSettings));

      expect(result.current.dateInfo.minDate).toBe(new Date(2000, 0, 1).getTime());
      expect(result.current.dateInfo.maxDate).toBe(new Date(2050, 11, 31).getTime());
      expect(result.current.dateInfo.monthBoundaries).toHaveLength(612);
      expect(result.current.years).toHaveLength(51);
    });
  });
});
