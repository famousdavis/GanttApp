// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// v0.37.0 — the today and finish-date labels share one row above the chart and must never overlap or leave the drawing.

import { describe, it, expect } from 'vitest';
import {
  layoutHeaderDateLabels, estimateLabelWidth, HeaderLabelInput, HeaderLabelPlacement, LABEL_GAP, LABEL_OFFSET,
} from '../headerDateLabels';

const W = 1100;
const today = (x: number): HeaderLabelInput => ({ x, text: 'Dec 3' });
const finish = (x: number): HeaderLabelInput => ({ x, text: 'Aug 31, 2027' });

/** The estimated [left, right] extent a placed label covers. */
function extent(p: HeaderLabelPlacement, text: string): [number, number] {
  const w = estimateLabelWidth(text);
  if (p.anchor === 'start') return [p.x, p.x + w];
  if (p.anchor === 'end') return [p.x - w, p.x];
  return [p.x - w / 2, p.x + w / 2];
}

function expectApartAndInside(t: HeaderLabelPlacement, f: HeaderLabelPlacement) {
  const [tl, tr] = extent(t, 'Dec 3');
  const [fl, fr] = extent(f, 'Aug 31, 2027');
  for (const edge of [tl, tr, fl, fr]) {
    expect(edge).toBeGreaterThanOrEqual(0);
    expect(edge).toBeLessThanOrEqual(W);
  }
  const gap = tr <= fl ? fl - tr : tl - fr;
  expect(gap).toBeGreaterThanOrEqual(LABEL_GAP);
}

describe('layoutHeaderDateLabels', () => {
  it('centres each label over its line when they are far apart', () => {
    const r = layoutHeaderDateLabels(today(425), finish(1000), W);
    expect(r.today).toEqual({ x: 425, anchor: 'middle' });
    expect(r.finish).toEqual({ x: 1000, anchor: 'middle' });
  });

  it('pushes close labels apart: today ends before its line, the finish label starts after its own', () => {
    const r = layoutHeaderDateLabels(today(425), finish(441), W);
    expect(r.today).toEqual({ x: 425 - LABEL_OFFSET, anchor: 'end' });
    expect(r.finish).toEqual({ x: 441 + LABEL_OFFSET, anchor: 'start' });
    expectApartAndInside(r.today!, r.finish!);
  });

  it('mirrors when the finish date comes first', () => {
    const r = layoutHeaderDateLabels(today(441), finish(425), W);
    expect(r.finish).toEqual({ x: 425 - LABEL_OFFSET, anchor: 'end' });
    expect(r.today).toEqual({ x: 441 + LABEL_OFFSET, anchor: 'start' });
    expectApartAndInside(r.today!, r.finish!);
  });

  it('on the same day puts the finish label on the right', () => {
    const r = layoutHeaderDateLabels(today(600), finish(600), W);
    expect(r.today!.anchor).toBe('end');
    expect(r.finish!.anchor).toBe('start');
    expectApartAndInside(r.today!, r.finish!);
  });

  it('at the right edge shifts the pair inward, so the finish label is not cut off', () => {
    const r = layoutHeaderDateLabels(today(1040), finish(1050), W);
    expectApartAndInside(r.today!, r.finish!);
    expect(extent(r.finish!, 'Aug 31, 2027')[1]).toBe(W);
  });

  it('at the left edge shifts the pair inward', () => {
    const r = layoutHeaderDateLabels(today(30), finish(10), W);
    expectApartAndInside(r.today!, r.finish!);
    expect(extent(r.finish!, 'Aug 31, 2027')[0]).toBe(0);
  });

  it('keeps every close pair apart and inside, anywhere on the chart', () => {
    for (let x = 0; x <= W; x += 25) {
      for (const d of [-60, -20, -5, 0, 5, 20, 60]) {
        const fx = Math.min(W, Math.max(0, x + d));
        const r = layoutHeaderDateLabels(today(x), finish(fx), W);
        expectApartAndInside(r.today!, r.finish!);
      }
    }
  });

  it('places a lone label centred, or against the edge it would cross', () => {
    expect(layoutHeaderDateLabels(null, finish(1050), W)).toEqual({ today: null, finish: { x: 1050, anchor: 'middle' } });
    expect(layoutHeaderDateLabels(null, finish(1090), W).finish).toEqual({ x: W, anchor: 'end' });
    expect(layoutHeaderDateLabels(today(5), null, W).today).toEqual({ x: 0, anchor: 'start' });
    expect(layoutHeaderDateLabels(null, null, W)).toEqual({ today: null, finish: null });
  });

  it('estimates widths at or above the widths measured in Chrome', () => {
    expect(estimateLabelWidth('Dec 3')).toBeGreaterThanOrEqual(31);
    expect(estimateLabelWidth('Aug 31, 2027')).toBeGreaterThanOrEqual(72);
  });
});
