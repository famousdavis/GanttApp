// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

/**
 * JSON with every object's keys sorted and `undefined` left out: two values that say the same give the same text,
 * whatever order their keys were stored, read or rebuilt in (v0.40.0).
 */
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join()}]`;
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  const o = value as Record<string, unknown>;
  const keys = Object.keys(o).filter((k) => o[k] !== undefined).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`).join()}}`;
}

/** Whether two stored values say the same. One that is absent is only like another that is. */
export const sameValue = (a: unknown, b: unknown): boolean =>
  (a === undefined) === (b === undefined) && canonical(a) === canonical(b);
