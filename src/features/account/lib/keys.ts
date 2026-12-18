// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The account's own keys in this browser (v0.40.0). All outside `ganttAppData`, because a tab still running an older
// release rewrites that whole value at every edit. Storage can refuse a write, so every write says whether it held.

const PREFIX = 'ganttapp_acct:';

export const KEYS = {
  boot: `${PREFIX}boot`,
  oldMode: `${PREFIX}oldMode`,
  hint: `${PREFIX}hint`,
  tosPending: `${PREFIX}tosPending`,
  movedLine: `${PREFIX}movedLine`,
} as const;

/** The stored Terms acceptance, as every release since v13.0 writes it. */
export const TOS_ACCEPTED_KEY = 'spert_tos_accepted_version';
/** Retired in v0.40.0: the older releases' flags, and the storage mode (kept, and never read after the boot). */
export const OLD_TOS_PENDING_KEY = 'spert_tos_write_pending';
export const OLD_HAS_UPLOADED_KEY = 'ganttapp-has-uploaded-to-cloud';
export const OLD_MODE_KEY = 'ganttapp-storage-mode';
export const INVITE_TOKEN_KEY = 'ganttapp_pending_invite_token';

export const APP_DATA_KEY = 'ganttAppData';
export const SNAPSHOTS_KEY = 'ganttAppSnapshots';

export const uploadPrefix = (uid: string): string => `${PREFIX}upload:${uid}:`;
export const uploadKey = (uid: string, browserId: string): string => uploadPrefix(uid) + browserId;
export const unsentPrefix = (uid: string): string => `${PREFIX}unsent:${uid}:`;
export const sentKey = (uid: string): string => `${PREFIX}sent:${uid}`;
export const dismissedKey = (uid: string): string => `${PREFIX}dismissed:${uid}`;
export const leaseKey = (uid: string, browserId: string): string => `${PREFIX}lease:${uid}:${browserId}`;
export const unreadablePrefix = (key: string): string => `${PREFIX}unreadable:${key}:`;

/** Every upload record of any account, as `[uid, browserId]`: a uid has no colon. */
export function parseUploadKey(key: string): [string, string] | null {
  const start = `${PREFIX}upload:`;
  if (key.indexOf(start) !== 0) return null;
  const rest = key.slice(start.length);
  const at = rest.indexOf(':');
  return at > 0 ? [rest.slice(0, at), rest.slice(at + 1)] : null;
}

export function readKey(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** An invitation this browser's page was opened with has not had its answer. */
export function inviteWaiting(): boolean {
  try {
    return sessionStorage.getItem(INVITE_TOKEN_KEY) !== null;
  } catch {
    return false;
  }
}

/** Writes, and reads back. False when the browser refused it. */
export function writeKey(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return localStorage.getItem(key) === value;
  } catch {
    return false;
  }
}

export function removeKey(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // no storage: nothing to remove
  }
}

export function readJson<T>(key: string): T | null {
  const raw = readKey(key);
  if (raw === null) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function keysWithPrefix(prefix: string): string[] {
  const out: string[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key !== null && key.indexOf(prefix) === 0) out.push(key);
    }
  } catch {
    // no storage: no keys
  }
  return out;
}
