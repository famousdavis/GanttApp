// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// What the Settings tab hands to its sections: the page's settings and their setters. The storage and app-data contexts
// it reads are mocked; the sections are the real ones. Until v0.40.0 it also signed in and out and switched storage,
// and the ten tests of that are gone with it: see src/features/account/__tests__.

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SettingsTab } from '../SettingsTab';
import { ThemeWrapper } from '../../../test/ThemeWrapper';

const mockUseAppData = vi.fn();
vi.mock('../../../context/StorageContext', () => ({ useStorage: () => ({ storage: {} }) }));
vi.mock('../../../context/AppDataContext', () => ({ useAppData: () => mockUseAppData() }));

describe('SettingsTab wiring', () => {
  it('Reset to default sets the work week to Monday through Friday', () => {
    const setGlobalWorkDays = vi.fn();
    const setters = Object.fromEntries(
      ['Solid', 'Hatched'].map((k) => [`set${k}BarLabel`, vi.fn()]).concat(
        ['FinishDate', 'MostLikelyLine', 'InProgress'].map((k) => [`set${k}Label`, vi.fn()])),
    );
    mockUseAppData.mockReturnValue({
      data: { projects: [], releases: [] }, exportAttribution: undefined, setExportAttribution: vi.fn(), globalWorkDays: [0, 6],
      setGlobalWorkDays, solidBarLabel: '', hatchedBarLabel: '', finishDateLabel: '', mostLikelyLineLabel: '', inProgressLabel: '',
      ...setters,
    });
    render(<SettingsTab />, { wrapper: ThemeWrapper });

    fireEvent.click(screen.getByRole('button', { name: 'Reset to default' }));

    expect(setGlobalWorkDays.mock.calls).toEqual([[[1, 2, 3, 4, 5]]]);
  });
});
