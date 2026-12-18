// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// How the account session, which runs outside React so that each step's order is the code's order, reaches the page
// (v0.40.0). AppDataProvider sits inside the providers the session feeds, so it registers here what the session needs
// of it, and the page registers how to show Projects.

import type { AppData } from '../../../shared/types';

export interface PageData {
  /** Commits a focused field's draft, and its save, before returning. */
  commitFocusedField: () => void;
  /** Empties memory, and closes the write target: nothing is saved anywhere until the next load is applied. */
  reset: () => void;
  updateData: (change: (latest: AppData) => AppData) => void;
  /** Resolves when a reload of the account that began after this call has been applied. */
  requestReload: () => Promise<void>;
  whenNotReading: () => Promise<void>;
}

let page: PageData | null = null;
let showProjects: (() => void) | null = null;

export function registerPageData(next: PageData): () => void {
  page = next;
  return () => { if (page === next) page = null; };
}

export function pageData(): PageData | null {
  return page;
}

/** The app's page registers its way to Projects. The 404 page registers none: a sign-in or sign-out there stays there. */
export function registerShowProjects(show: () => void): () => void {
  showProjects = show;
  return () => { if (showProjects === show) showProjects = null; };
}

export function goToProjects(): void {
  showProjects?.();
}
