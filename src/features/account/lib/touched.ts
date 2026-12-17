// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// This browser's projects created or edited in this page while signed out (ACCOUNT-CONTRACT §7.2). After a sign-in they
// make the move offer open by itself; what other people left here never does. Forgotten at every sign-out and at every
// signed-in settle. Page memory only.

import type { AppData } from '../../../shared/types';

const touched = new Set<string>();

/** Marks the projects that differ between `before` and `after`: their own record, a release, a colour or an archive. */
export function markTouched(before: AppData, after: AppData): void {
  const was = new Map(before.projects.map((p) => [p.id, p] as [string, unknown]));
  after.projects.forEach((p) => { if (was.get(p.id) !== p) touched.add(p.id); });
  if (before.releases !== after.releases) {
    const old = new Set<unknown>(before.releases);
    const now = new Set<unknown>(after.releases);
    after.releases.forEach((r) => { if (!old.has(r)) touched.add(r.projectId); });
    before.releases.forEach((r) => { if (!now.has(r)) touched.add(r.projectId); });
  }
  const prefs = { ...before.projectPrefs, ...after.projectPrefs };
  Object.keys(prefs).forEach((id) => {
    if (before.projectPrefs?.[id] !== after.projectPrefs?.[id]) touched.add(id);
  });
}

export function takeTouched(): Set<string> {
  const taken = new Set(Array.from(touched));
  touched.clear();
  return taken;
}

export function forgetTouched(): void {
  touched.clear();
}
