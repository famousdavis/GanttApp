// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// v0.39.3: the pieces of the invitation-claim reload that need no React.
// AppDataContext's `spert:models-changed` handler uses them; see the rule there.

import type { AppData } from '../shared/types';
import { THIS_APP_ID } from '../lib/claim-wording';

/**
 * How long the claim reload waits for this page's saves to land before it
 * reads the account. An ordinary save lands within a second (its 200 ms
 * debounce and one transaction). A save that failed for a passing reason is
 * tried again 2 s later, then 4 s after that, so 10 s takes in two retries.
 * A save still not landed by then is offline or refused: the SDK's own
 * transaction attempts take about 9.8 s against an unreachable server
 * (measured at v0.36.1), and a reload read then would fail or answer from the
 * cache. At the bound the reload is not applied. The screen stays as it is,
 * the queued save keeps its retries, and the claimed project appears at the
 * next load (the next page load or sign-in).
 */
export const CLAIM_RELOAD_SAVED_BOUND_MS = 10_000;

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
 * blur, and otherwise at the reload's unmount, after the account is read.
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
