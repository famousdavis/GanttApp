// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Every cloud transaction runs through runCloudTransaction (v0.40.1). The SDK's own runTransaction, called with its
// default attempts, never answers when the sign-in token has run out and cannot be renewed (see cloud-transaction.ts).
// A source scan: any mention of the name in the app's code counts, however it was imported. What it cannot see is the
// SDK used under a name built at run time.

import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';

const HELPER = 'src/shared/storage/cloud-transaction.ts';

function sources(dir: string): string[] {
  return readdirSync(join(process.cwd(), dir), { withFileTypes: true }).flatMap((entry) => {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return entry.name === '__tests__' || path === 'src/test' ? [] : sources(path);
    return /\.(tsx?|jsx?|mjs)$/.test(entry.name) ? [path] : [];
  });
}

/** The changelog's own text names it, inside <code>. */
const mentions = (path: string) =>
  /\brunTransaction\b/.test(readFileSync(join(process.cwd(), path), 'utf-8').replace(/<code>runTransaction<\/code>/g, ''));

describe('cloud transactions', () => {
  it('are run by cloud-transaction.ts and nothing else', () => {
    const files = [...sources('src'), ...sources('pages')];
    expect(files.length).toBeGreaterThan(100); // the scan looked
    expect(files.filter(mentions)).toEqual([HELPER]);
  });
});
