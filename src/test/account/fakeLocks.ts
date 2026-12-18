// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The part of Web Locks the account uses, which jsdom lacks: exclusive locks, first come first served, and
// `ifAvailable`. A test takes a lock itself to be the other tab.

type Step = (lock: { name: string } | null) => unknown;

export function createFakeLocks() {
  const tails = new Map<string, Promise<unknown>>();
  const held = new Set<string>();
  const request = async (name: string, a: { ifAvailable?: boolean } | Step, b?: Step): Promise<unknown> => {
    const [options, step] = typeof a === 'function' ? [{}, a] : [a, b!];
    if ('ifAvailable' in options && options.ifAvailable && tails.has(name)) return step(null);
    const before = tails.get(name) ?? Promise.resolve();
    const run = before.then(async () => {
      held.add(name);
      try {
        return await step({ name });
      } finally {
        held.delete(name);
      }
    });
    const tail = run.catch(() => {}).then(() => { if (tails.get(name) === tail) tails.delete(name); });
    tails.set(name, tail);
    return run;
  };
  return {
    request,
    held,
    /** Another tab takes the lock; the answer lets it go. */
    byAnotherTab: async (name: string): Promise<() => void> => {
      let release = () => {};
      await new Promise<void>((taken) => {
        void request(name, () => { taken(); return new Promise<void>((r) => { release = r; }); });
      });
      return release;
    },
  };
}

/** Until the test is cleaned up, the page has Web Locks. */
export function installFakeLocks(): ReturnType<typeof createFakeLocks> {
  const locks = createFakeLocks();
  Object.defineProperty(navigator, 'locks', { value: locks, configurable: true });
  return locks;
}
export function removeFakeLocks(): void {
  delete (navigator as { locks?: unknown }).locks;
}
