// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The last failed save (v0.40.0), for the notice at the top of the page. Every failure shows it again, "Got it" hides it
// until the next one, and a save that succeeds clears it. Until v0.40.0 a cloud failure showed only in Settings and a
// refused browser save nowhere.

export type SavePlace = 'cloud' | 'browser';

export interface SaveNotice {
  place: SavePlace;
  message: string;
}

let current: SaveNotice | null = null;
const listeners = new Set<() => void>();

function set(next: SaveNotice | null): void {
  if (current === next) return;
  current = next;
  listeners.forEach((listener) => listener());
}

export function reportSave(place: SavePlace, message: string | null): void {
  if (message !== null) set({ place, message });
  else if (current?.place === place) set(null);
}

export const dismissSaveNotice = (): void => set(null);
export const getSaveNotice = (): SaveNotice | null => current;
export const getNoSaveNotice = (): SaveNotice | null => null;

export function subscribeSaveNotice(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
