// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The boot phase (v0.40.0; ACCOUNT-CONTRACT §3.4): once per browser, before anything is read, with no account needed. It
// records what the older releases left, so release day shows a signed-in person their account and not this browser's
// projects first. It never throws, writes each record only where there is none, and writes its marker last, so a page
// that died part way runs it again. It decides nothing about `ganttAppData`: that is this browser's own whatever the old
// storage mode says, because a page on cloud storage never wrote it.

import { TOS_VERSION } from '../../../lib/version';
import {
  KEYS, OLD_HAS_UPLOADED_KEY, OLD_MODE_KEY, OLD_TOS_PENDING_KEY, TOS_ACCEPTED_KEY, readKey, removeKey, writeKey,
} from './keys';

export type OldMode = 'local-signed-in' | 'cloud' | 'signed-out';

function writeIfAbsent(key: string, value: string): boolean {
  return readKey(key) !== null || writeKey(key, value);
}

/**
 * Every earlier release removed the stored acceptance and the pending flag at each sign-out and at each load that found
 * nobody signed in, so either one still here means the last page closed with a session live. A false positive (an
 * acceptance whose sign-in window was then closed) costs one wait of at most 8 s.
 */
function oldModeNow(): OldMode {
  const live = readKey(TOS_ACCEPTED_KEY) !== null || readKey(OLD_TOS_PENDING_KEY) === 'true';
  if (!live) return 'signed-out';
  return readKey(OLD_MODE_KEY) === 'cloud' ? 'cloud' : 'local-signed-in';
}

export function runBoot(): void {
  if (typeof window === 'undefined') return;
  if (readKey(KEYS.boot) !== null) {
    // A later load than the one that recorded them.
    removeKey(OLD_TOS_PENDING_KEY);
    removeKey(OLD_HAS_UPLOADED_KEY);
    return;
  }
  const mode = oldModeNow();
  let held = writeIfAbsent(KEYS.oldMode, mode);
  if (mode !== 'signed-out') held = writeIfAbsent(KEYS.hint, '1') && held;
  // `'*'`: an acceptance some account may still owe its record for. The first Terms check verifies it.
  if (readKey(OLD_TOS_PENDING_KEY) === 'true' && readKey(TOS_ACCEPTED_KEY) === TOS_VERSION) {
    held = writeIfAbsent(KEYS.tosPending, '"*"') && held;
  }
  if (held) writeKey(KEYS.boot, '1');
}

runBoot();
