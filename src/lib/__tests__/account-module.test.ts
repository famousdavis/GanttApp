// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// T10 (ACCOUNT-CONTRACT §14): src/lib/spert-account.ts is the SPERT® Suite account module, vendored byte for byte from
// spert-suite-docs/suite/frame/spert-account.ts. Never edit the copy here: change the canonical file, raise
// ACCOUNT_VERSION, re-vendor, and move this pin.

import { createHash } from 'crypto';
import { readFileSync } from 'fs';
import path from 'path';
import { describe, it, expect } from 'vitest';
import { ACCOUNT_VERSION } from '../spert-account';

const FILE = path.resolve(__dirname, '../spert-account.ts');
const MD5 = '92b4b85e8e0f9dc1933775d96ffab478';

describe('the vendored account module', () => {
  it('is byte-identical to the canonical file', () => {
    expect(createHash('md5').update(readFileSync(FILE)).digest('hex')).toBe(MD5);
  });

  it('is ACCOUNT_VERSION 2', () => {
    expect(ACCOUNT_VERSION).toBe('2');
  });
});
