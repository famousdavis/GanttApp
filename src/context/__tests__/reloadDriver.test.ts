// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The reload driver alone (v0.40.0): its guards that a second one hides on the page (reload.e2e.test.tsx has the rest).

import { describe, expect, it, vi } from 'vitest';
import { ReloadDriver } from '../reloadDriver';

const tick = () => new Promise<void>((r) => { setTimeout(r, 0); });

function setup() {
  const cloud = {
    settled: true,
    whenSettled: vi.fn(async () => true),
    isSettled: () => cloud.settled,
    onSaveLanded: () => () => {},
    onServerReachable: () => () => {},
  };
  const startRead = vi.fn();
  return { cloud, startRead, driver: new ReloadDriver(cloud, startRead, () => {}) };
}

describe('ReloadDriver', () => {
  it('asks once more before it reads: a move or an import may have begun since', async () => {
    const { cloud, startRead, driver } = setup();
    cloud.settled = false;
    cloud.whenSettled.mockImplementation(async () => {
      if (cloud.whenSettled.mock.calls.length === 3) cloud.settled = true;
      return true;
    });
    void driver.request();
    await tick();
    expect(cloud.whenSettled).toHaveBeenCalledTimes(3);
    expect(startRead).toHaveBeenCalledTimes(1);
  });

  it('a request during a read starts the read again, and the answer of the first counts for nothing', async () => {
    const { startRead, driver } = setup();
    const done: string[] = [];
    void driver.request().then(() => done.push('first'));
    await tick();
    const read = driver.read;
    void driver.request().then(() => done.push('second'));
    expect(startRead).toHaveBeenCalledTimes(2);
    expect(driver.read).toBe(read + 1);
    driver.ended(read, 'applied');
    await tick();
    expect(done).toEqual([]);
    let idle = false;
    void driver.whenNotReading().then(() => { idle = true; });
    await tick();
    expect(idle).toBe(false);
    driver.ended(read + 1, 'applied');
    await tick();
    expect(done).toEqual(['first', 'second']);
    expect(idle).toBe(true);
  });

  it('waits for the page to queue a result before it reads again, and not for one that was not applied', async () => {
    const { startRead, driver } = setup();
    void driver.request();
    await tick();
    driver.ended(driver.read, 'applied');
    void driver.request();
    await tick();
    expect(startRead).toHaveBeenCalledTimes(1);
    driver.applyQueued();
    await tick();
    expect(startRead).toHaveBeenCalledTimes(2);
    driver.ended(driver.read, 'kept');
    void driver.request();
    await tick();
    expect(startRead).toHaveBeenCalledTimes(3);
  });

  it('reads nothing once stopped, and lets go of whoever waited for a read to end', async () => {
    const { startRead, driver } = setup();
    void driver.request();
    await tick();
    const idle = driver.whenNotReading();
    driver.stop();
    await idle;
    driver.ended(driver.read, 'applied');
    await tick();
    expect(startRead).toHaveBeenCalledTimes(1);
  });
});
