// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// When an account session ends (v0.40.0; ACCOUNT-CONTRACT §9.1 C1). Every sign-out and a change of person raise the
// generation. The sign-in handler checks it after every await, so a session that ended meanwhile never settles; a step
// waiting on the network gives up instead of holding the account's lock for every tab.

let generation = 0;
let resolveEnded: () => void = () => {};
let ended = new Promise<void>((resolve) => { resolveEnded = resolve; });

export const sessionGeneration = (): number => generation;

/** Resolves when the current session ends. Take it before the first await of a step. */
export const currentSessionEnd = (): Promise<void> => ended;

export function endSession(): void {
  generation += 1;
  const done = resolveEnded;
  ended = new Promise<void>((resolve) => { resolveEnded = resolve; });
  done();
}
