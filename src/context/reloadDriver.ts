// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The one driver of every reload of the account (v0.40.0): an invitation's claim, a finished move, a resumed move.
// Until v0.39.3 the claim had its own rule, which gave up after 10 s of a slow save and never tried again.
//
//   1. Wait until the service is settled (nothing queued or in flight, no move, Leave or import), with no time limit. The page
//      works as usual meanwhile.
//   2. Read, in place: `startRead` opens the hold (changes made from here are remade on the load) and runs the load.
//   3. Applied: resolve whoever waits, then wait until the page has queued the result before looking for "settled" again;
//      otherwise the next read would open a fresh hold over changes not yet saved.
//   4. Failed: try again once after 2 s, then only on a sign that the account answers, never sooner than 2 s doubling to
//      60 s after the last try. A timer loop would cost a read a minute for a page left offline.
//
// A request during a read starts the read again under the same hold.

import type { CloudGanttStorageService } from '../shared/storage';

/** `kept`: the load was set aside on purpose (an empty list over a page with projects); it is not tried again. */
export type ReadOutcome = 'applied' | 'kept' | 'failed';

const FIRST_RETRY_MS = 2_000;
const MAX_SPACING_MS = 60_000;

type Cloud = Pick<CloudGanttStorageService, 'whenSettled' | 'isSettled' | 'onSaveLanded' | 'onServerReachable'>;

export class ReloadDriver {
  private wanted = false;
  private running = false;
  private stopped = false;
  private currentRead = 0;
  private finishRead: ((outcome: ReadOutcome) => void) | null = null;
  private resultQueued: (() => void) | null = null;
  private tryAgain: (() => void) | null = null;
  private waiters: { after: number; resolve: () => void }[] = [];
  private idleWaiters: (() => void)[] = [];

  constructor(
    private readonly cloud: Cloud,
    private readonly startRead: () => void,
    private readonly onRefused: (refused: boolean) => void,
  ) {}

  /** Resolves when a read that began after this request has been applied. */
  request(): Promise<void> {
    const applied = new Promise<void>((resolve) => { this.waiters.push({ after: this.currentRead, resolve }); });
    if (this.finishRead) {
      this.currentRead += 1;
      this.startRead();
    } else {
      this.wanted = true;
      void this.run();
    }
    return applied;
  }

  /** The read a load belongs to: taken when the load starts, given back with its outcome. */
  get read(): number {
    return this.currentRead;
  }

  /** A load ended. One that a newer read replaced says nothing here. */
  ended(read: number, outcome: ReadOutcome): void {
    if (read !== this.currentRead || !this.finishRead) return;
    const finish = this.finishRead;
    this.finishRead = null;
    const idle = this.idleWaiters;
    this.idleWaiters = [];
    finish(outcome);
    idle.forEach((resolve) => resolve());
  }

  /** The page's first save after an apply has queued its result. */
  applyQueued(): void {
    const resolve = this.resultQueued;
    this.resultQueued = null;
    resolve?.();
  }

  /** A listener delivered from the server: the account answers. */
  serverSeen(): void {
    this.tryAgain?.();
  }

  /** Resolves when no read is in progress. */
  whenNotReading(): Promise<void> {
    if (!this.finishRead) return Promise.resolve();
    return new Promise((resolve) => { this.idleWaiters.push(resolve); });
  }

  stop(): void {
    this.stopped = true;
    this.wanted = false;
    this.finishRead = null;
    this.idleWaiters.forEach((resolve) => resolve());
    this.idleWaiters = [];
    this.tryAgain?.();
  }

  private async run(): Promise<void> {
    if (this.running) return;
    this.running = true;
    let failures = 0;
    try {
      while (this.wanted) {
        const settled = this.cloud.whenSettled ? await this.cloud.whenSettled(this.onRefused) : true;
        if (!settled || this.stopped) return;
        // A move or an import may have begun since it answered.
        if (this.cloud.isSettled?.() === false) continue;
        this.wanted = false;
        const outcome = await this.readOnce();
        if (this.stopped) return;
        if (outcome === 'failed') {
          failures += 1;
          this.wanted = true;
          await this.nextSign(failures);
          continue;
        }
        failures = 0;
        this.resolveWaiters();
        if (outcome === 'applied') await new Promise<void>((resolve) => { this.resultQueued = resolve; });
      }
    } finally {
      this.running = false;
    }
  }

  private readOnce(): Promise<ReadOutcome> {
    this.currentRead += 1;
    return new Promise((resolve) => {
      this.finishRead = resolve;
      this.startRead();
    });
  }

  private resolveWaiters(): void {
    const done = this.waiters.filter((w) => w.after < this.currentRead);
    this.waiters = this.waiters.filter((w) => w.after >= this.currentRead);
    done.forEach((w) => w.resolve());
  }

  private nextSign(failures: number): Promise<void> {
    const earliest = Date.now() + Math.min(FIRST_RETRY_MS * Math.pow(2, failures - 1), MAX_SPACING_MS);
    return new Promise((resolve) => {
      const offs: (() => void)[] = [];
      const go = () => {
        if (!this.tryAgain) return;
        this.tryAgain = null;
        offs.forEach((off) => off());
        setTimeout(resolve, this.stopped ? 0 : Math.max(0, earliest - Date.now()));
      };
      this.tryAgain = go;
      if (failures === 1) go();
      else {
        window.addEventListener('online', go);
        offs.push(() => window.removeEventListener('online', go));
        offs.push(this.cloud.onSaveLanded(go), this.cloud.onServerReachable(go));
      }
    });
  }
}
