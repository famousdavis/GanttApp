// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// For tests only (fix round 1b): whether anything the page holds is still on its way to the account, from what the
// service shows anyone. The service's own `hasUnsent()` was used by tests alone, and is gone.

import type { CloudGanttStorageService } from '../../shared/storage/firestore-gantt-storage-service';

export function hasUnsent(service: Pick<CloudGanttStorageService, 'unsentChanges' | 'isSettled'>): boolean {
  const unsent = service.unsentChanges();
  return unsent.projects.length > 0 || unsent.other || service.isSettled?.() === false;
}
