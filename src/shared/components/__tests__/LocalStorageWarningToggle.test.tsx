// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { LocalStorageWarningToggle } from '../LocalStorageWarningToggle';
import { LIGHT_THEME } from '../../utils/theme';

const SUPPRESS_KEY = 'ganttapp-suppress-local-warning';

describe('LocalStorageWarningToggle', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('default-on behavior', () => {
    it('renders checked when SUPPRESS_KEY is absent', () => {
      render(<LocalStorageWarningToggle colors={LIGHT_THEME} />);
      const checkbox = screen.getByRole('checkbox') as HTMLInputElement;
      expect(checkbox.checked).toBe(true);
    });

    it('renders unchecked when SUPPRESS_KEY === "true"', () => {
      localStorage.setItem(SUPPRESS_KEY, 'true');
      render(<LocalStorageWarningToggle colors={LIGHT_THEME} />);
      const checkbox = screen.getByRole('checkbox') as HTMLInputElement;
      expect(checkbox.checked).toBe(false);
    });

    it('renders checked when SUPPRESS_KEY === "false"', () => {
      localStorage.setItem(SUPPRESS_KEY, 'false');
      render(<LocalStorageWarningToggle colors={LIGHT_THEME} />);
      const checkbox = screen.getByRole('checkbox') as HTMLInputElement;
      expect(checkbox.checked).toBe(true);
    });
  });

  describe('writes to localStorage on change', () => {
    it('unchecking writes "true" (suppressed)', () => {
      render(<LocalStorageWarningToggle colors={LIGHT_THEME} />);
      const checkbox = screen.getByRole('checkbox');
      fireEvent.click(checkbox);
      expect(localStorage.getItem(SUPPRESS_KEY)).toBe('true');
    });

    it('checking writes "false" (not suppressed)', () => {
      localStorage.setItem(SUPPRESS_KEY, 'true');
      render(<LocalStorageWarningToggle colors={LIGHT_THEME} />);
      const checkbox = screen.getByRole('checkbox');
      fireEvent.click(checkbox);
      expect(localStorage.getItem(SUPPRESS_KEY)).toBe('false');
    });
  });

  it('is a setting of this browser, shown signed in or not (v0.40.0)', () => {
    render(<LocalStorageWarningToggle colors={LIGHT_THEME} />);
    expect(screen.getByText('Notifications')).toBeInTheDocument();
  });
});
