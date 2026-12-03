// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// v0.37.0 — where the two date labels above the chart go: today's (or the status date's) and the project finish
// date's. Both sit on one row, each centred over its line. When they would overlap, which happens whenever the two
// dates are close (within about 26 days on an 11-month chart, measured), the label on the left ends just before its
// line and the one on the right starts just after its own, so they read side by side. Near the drawing's edges the
// pair shifts inward together, so neither is cut off.
//
// Widths are estimated, not measured: SVG text cannot be measured before it is drawn, and jsdom cannot measure it at
// all. 6.5 px per character over-estimates the 11 px semi-bold labels slightly (measured in Chrome: "Dec 3" 31 px,
// "Aug 31, 2027" 72 px, "08/31/2027" 63 px), so an estimate errs toward separating labels that would just touch.

export type TextAnchor = 'start' | 'middle' | 'end';

export interface HeaderLabelInput {
  /** The x of the label's line. */
  x: number;
  text: string;
}

export interface HeaderLabelPlacement {
  x: number;
  anchor: TextAnchor;
}

/** Estimated px per character of an 11 px, weight-600 label. */
export const LABEL_CHAR_WIDTH = 6.5;
/** Space between a label and its line when the two labels are pushed apart, and between the two labels. */
export const LABEL_OFFSET = 3;
export const LABEL_GAP = 6;

export const estimateLabelWidth = (text: string): number => text.length * LABEL_CHAR_WIDTH;

/** One label alone: centred over its line, unless that would run past an edge of the drawing. */
function placeAlone(label: HeaderLabelInput, chartWidth: number): HeaderLabelPlacement {
  const half = estimateLabelWidth(label.text) / 2;
  if (label.x - half < 0) return { x: 0, anchor: 'start' };
  if (label.x + half > chartWidth) return { x: chartWidth, anchor: 'end' };
  return { x: label.x, anchor: 'middle' };
}

export function layoutHeaderDateLabels(
  today: HeaderLabelInput | null,
  finish: HeaderLabelInput | null,
  chartWidth: number
): { today: HeaderLabelPlacement | null; finish: HeaderLabelPlacement | null } {
  if (!today || !finish) {
    return {
      today: today ? placeAlone(today, chartWidth) : null,
      finish: finish ? placeAlone(finish, chartWidth) : null,
    };
  }

  const todayW = estimateLabelWidth(today.text);
  const finishW = estimateLabelWidth(finish.text);
  if (Math.abs(finish.x - today.x) >= (todayW + finishW) / 2 + LABEL_GAP) {
    return { today: placeAlone(today, chartWidth), finish: placeAlone(finish, chartWidth) };
  }

  // Pushed apart. On the same day the finish label goes on the right: it is the later-placed, deadline label.
  const finishOnRight = finish.x >= today.x;
  const [left, right] = finishOnRight ? [today, finish] : [finish, today];
  const leftW = estimateLabelWidth(left.text);
  const rightW = estimateLabelWidth(right.text);

  // `leftEnd` is where the left label ends (anchor end); `rightStart` where the right label starts (anchor start).
  let leftEnd = left.x - LABEL_OFFSET;
  let rightStart = right.x + LABEL_OFFSET;
  if (rightStart + rightW > chartWidth) {
    rightStart = chartWidth - rightW;
    leftEnd = Math.min(leftEnd, rightStart - LABEL_GAP);
  }
  if (leftEnd - leftW < 0) {
    leftEnd = leftW;
    rightStart = Math.max(rightStart, leftEnd + LABEL_GAP);
  }

  const leftPlaced: HeaderLabelPlacement = { x: leftEnd, anchor: 'end' };
  const rightPlaced: HeaderLabelPlacement = { x: rightStart, anchor: 'start' };
  return finishOnRight
    ? { today: leftPlaced, finish: rightPlaced }
    : { today: rightPlaced, finish: leftPlaced };
}
