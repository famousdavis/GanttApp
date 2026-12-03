// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// v0.38.0 — set one project's finish date from Chart Settings.

import type { AppData } from '../../shared/types';
import { isValidDateFormat } from '../../shared/utils/validation';

/**
 * The data with `projectId`'s finish date set to `date`, or removed when `date` is ''. A removed date is written as
 * `finishDate: undefined`, as the Projects tab's edit dialog does, so local storage drops the key and a cloud save
 * clears the field. Returns `data` itself when nothing would change: an unknown project, an unchanged date, or a date
 * that is not a valid YYYY-MM-DD between 2000 and 2050 (the field never sends one; this is defence in depth).
 */
export function withProjectFinishDate(data: AppData, projectId: string, date: string): AppData {
  if (date !== '' && !isValidDateFormat(date)) return data;
  const project = data.projects.find(p => p.id === projectId);
  if (!project) return data;
  if ((project.finishDate ?? '') === date) return data;
  return {
    ...data,
    projects: data.projects.map(p => (p.id === projectId ? { ...p, finishDate: date === '' ? undefined : date } : p)),
  };
}
