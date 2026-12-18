// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The account session lives outside React (v0.40.0), so a test that renders a page resets it as a page load does.

import { resetControllerForTests } from '../../features/account/lib/controller';
import { resetSessionForTests } from '../../features/account/lib/sessionStore';
import { resetStorageForTests } from '../../features/account/lib/storageHolder';
import { reportSave } from '../../shared/storage/save-notice';
import { TOS_VERSION } from '../../lib/version';

/** Call after setting storage and before rendering. */
export function newPage(): void {
  resetControllerForTests();
  resetSessionForTests();
  resetStorageForTests();
  reportSave('cloud', null);
  reportSave('browser', null);
}

/** What a browser holds while someone is signed in, so the next page restores the session. */
export function signedInBefore(): void {
  localStorage.setItem('ganttapp_acct:boot', '1');
  localStorage.setItem('ganttapp_acct:hint', '1');
  localStorage.setItem('spert_tos_accepted_version', TOS_VERSION);
}
