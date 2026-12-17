// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

import { describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', () => ({}));
vi.mock('../../../lib/firebase', () => ({ db: null }));

import { snapshotGroups } from '../lib/move';

const MB = 1024 * 1024;
const many = (n: number, bytes: number) => Array.from({ length: n }, (_, i) => ({ id: `s${i}`, fp: '', bytes }));
const sizes = (n: number, bytes: number) => snapshotGroups(many(n, bytes)).map((g) => g.length);

describe('the batches a moved project\'s snapshots go in', () => {
  it('holds at most 20', () => expect(sizes(45, 10)).toEqual([20, 20, 5]));
  it('holds at most 4 MiB, so snapshots near the document limit stay under a batch\'s 10 MiB', () => {
    expect(sizes(10, MB)).toEqual([4, 4, 2]);
  });
  it('sends one over the size alone, and loses none', () => {
    expect(snapshotGroups([...many(1, 10), ...many(1, 5 * MB), ...many(1, 10)]).map((g) => g.length)).toEqual([1, 1, 1]);
  });
});
