// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Unsent changes held in this browser for the account that made them (v0.40.0; ACCOUNT-CONTRACT §8.1, D12). Whole
// projects, from the page's own memory. Never shown signed out, and offered only to that account, as a new project.

import type { Project, ProjectPref, Release } from '../../../shared/types/models';
import type { UnsentProject } from '../../../shared/storage/unsent-changes';
import type { Item } from './content';
import { keysWithPrefix, readJson, removeKey, unsentPrefix, writeKey } from './keys';

export interface Held {
  /** The account project the changes were made to. */
  sourceId: string;
  name: string;
  shared: boolean;
  at: string;
  project: Project;
  releases: Release[];
  pref?: ProjectPref;
}

/**
 * The key it is held under, or null when this browser refused it. `owner` is left out: a hold names no one's id.
 * `earlier`: the key of a hold of the same project that this one replaces; refused, that one stays as it was.
 */
export function hold(uid: string, unsent: UnsentProject, earlier?: string): string | null {
  const project = { ...unsent.project };
  delete project.owner;
  const held: Held = {
    sourceId: project.id, name: project.name, shared: unsent.shared, at: new Date().toISOString(), project,
    releases: unsent.releases, ...(unsent.pref && { pref: unsent.pref }),
  };
  const key = earlier ?? unsentPrefix(uid) + crypto.randomUUID();
  if (writeKey(key, JSON.stringify(held))) return key;
  if (!earlier) removeKey(key);
  return null;
}

export function readHold(key: string): Held | null {
  const held = readJson<Held>(key);
  return held && held.project && Array.isArray(held.releases) ? held : null;
}

export const itemOf = (held: Held): Item =>
  ({ project: held.project, releases: held.releases, snapshots: [], ...(held.pref && { pref: held.pref }) });

export function heldFor(uid: string): { key: string; held: Held }[] {
  return keysWithPrefix(unsentPrefix(uid))
    .map((key) => ({ key, held: readHold(key) }))
    .filter((x): x is { key: string; held: Held } => x.held !== null);
}
