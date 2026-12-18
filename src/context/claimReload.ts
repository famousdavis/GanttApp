// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The pieces of a reload that need no React (v0.39.3). AppDataContext uses them;
// the rule is in reloadDriver.ts.

import type { AppData } from '../shared/types';
import { THIS_APP_ID } from '../lib/claim-wording';

/**
 * Whether a `spert:models-changed` detail may claim something for this app.
 * The claim callable answers every SPERT app's rows; another app's rows add
 * this person to that app's projects only. False only when there are rows
 * and none is this app's: any other detail (no rows, another shape) counts as
 * this app's, so the reload still runs.
 */
export function claimsThisApp(detail: unknown): boolean {
  const claimed = (detail as { claimed?: unknown } | null)?.claimed;
  if (!Array.isArray(claimed) || claimed.length === 0) return true;
  return claimed.some((row) => (row as { appId?: unknown } | null)?.appId === THIS_APP_ID);
}

/**
 * Commit a focused field's draft, as a blur does: a buffered field commits on
 * blur. At a page close, a sign-in and a sign-out.
 */
export function commitFocusedField(): void {
  if (typeof document === 'undefined') return;
  const active = document.activeElement;
  if (active instanceof HTMLElement && active !== document.body) active.blur();
}

/**
 * `latest` with the change from `before` to `after` made on it: projects and
 * releases by id (removed, replaced, or added at the end), every other field
 * as `after` has it where the change set it. A change of order is not carried.
 */
export function rebaseChange(latest: AppData, before: AppData, after: AppData): AppData {
  const result: Record<string, unknown> = { ...latest };
  const keys = Object.keys({ ...before, ...after }) as (keyof AppData)[];
  keys.forEach((key) => {
    if (key === 'projects' || key === 'releases' || before[key] === after[key]) return;
    if (after[key] === undefined) delete result[key];
    else result[key] = after[key];
  });
  return {
    ...(result as unknown as AppData),
    projects: rebaseById(latest.projects, before.projects, after.projects),
    releases: rebaseById(latest.releases, before.releases, after.releases),
  };
}

function rebaseById<T extends { id: string }>(latest: T[], before: T[], after: T[]): T[] {
  if (before === after) return latest;
  const beforeById = new Map(before.map((item) => [item.id, item] as [string, T]));
  const afterById = new Map(after.map((item) => [item.id, item] as [string, T]));
  const kept = latest
    .filter((item) => !(beforeById.has(item.id) && !afterById.has(item.id)))
    .map((item) => {
      const changed = afterById.get(item.id);
      return changed && changed !== beforeById.get(item.id) ? changed : item;
    });
  const held = new Set(kept.map((item) => item.id));
  return kept.concat(after.filter((item) => !beforeById.has(item.id) && !held.has(item.id)));
}
