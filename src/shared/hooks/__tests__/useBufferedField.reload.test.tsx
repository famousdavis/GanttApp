// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// A field over a value that a reload can change under it (v0.40.0; E1 as corrected by G1).

import { act, fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useLayoutEffect, useState } from 'react';
import { useBufferedField } from '../useBufferedField';

const live = { store: '', setStore: (v: string): void => { void v; } };
function Field() {
  const [value, setValue] = useState('Alpha');
  useLayoutEffect(() => { live.store = value; live.setStore = setValue; }, [value]);
  const f = useBufferedField({ storeValue: value, onCommit: setValue });
  return <input value={f.draft} onChange={f.handleChange} onFocus={f.handleFocus} onBlur={f.handleBlur} onKeyDown={f.handleKeyDown} />;
}
const open = () => render(<Field />).getByRole('textbox') as HTMLInputElement;
const type = (input: HTMLInputElement, value: string) => fireEvent.change(input, { target: { value } });
const reload = async (value: string) => { act(() => live.setStore(value)); };

describe('a focused field and a newer value', () => {
  it('focused but not typed in, takes the newer value and puts nothing back (RVREV)', async () => {
    const input = open();
    fireEvent.focus(input);
    await reload('Alpha elsewhere');
    fireEvent.blur(input);
    expect([live.store, input.value]).toEqual(['Alpha elsewhere', 'Alpha elsewhere']);
  });
  it('typed in, commits the draft', async () => {
    const input = open();
    fireEvent.focus(input);
    type(input, 'Beta');
    await reload('Alpha elsewhere');
    fireEvent.blur(input);
    expect([live.store, input.value]).toEqual(['Beta', 'Beta']);
  });
  it('committed with Enter and then changed back, commits the change back', () => {
    const input = open();
    fireEvent.focus(input);
    type(input, 'Beta');
    fireEvent.keyDown(input, { key: 'Enter' });
    type(input, 'Alpha');
    fireEvent.blur(input);
    expect([live.store, input.value]).toEqual(['Alpha', 'Alpha']);
  });
  it('left with Escape over a newer value, puts nothing back', async () => {
    const input = open();
    fireEvent.focus(input);
    type(input, 'Beta');
    await reload('Alpha elsewhere');
    fireEvent.keyDown(input, { key: 'Escape' });
    fireEvent.blur(input);
    expect([live.store, input.value]).toEqual(['Alpha elsewhere', 'Alpha elsewhere']);
  });
});
