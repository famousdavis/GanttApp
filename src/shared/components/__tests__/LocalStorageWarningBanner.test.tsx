// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// LocalStorageWarningBanner tests — when the local-storage caution banner
// shows, how "Got it" dismisses it for the session only, and how a sign-in or
// sign-out re-evaluates it.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { LocalStorageWarningBanner } from '../LocalStorageWarningBanner';
import { LIGHT_THEME } from '../../utils/theme';

const mockUseAuth = vi.fn();
const mockUseTheme = vi.fn();

vi.mock('../../../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));
vi.mock('../../../context/ThemeContext', () => ({
  useTheme: () => mockUseTheme(),
}));

// The same key the Settings > Notifications toggle writes.
const SUPPRESS_KEY = 'ganttapp-suppress-local-warning';
const HEADLINE = 'Your data exists only in this browser';

function setStatus(status: 'signedOut' | 'signedIn' | 'restoring') {
  mockUseAuth.mockReturnValue({ status });
}

describe('LocalStorageWarningBanner', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mockUseTheme.mockReturnValue({ colors: LIGHT_THEME, resolvedTheme: 'light' });
    setStatus('signedOut');
  });

  it('shows the warning signed out when it has not been turned off', () => {
    render(<LocalStorageWarningBanner />);
    expect(screen.getByText(HEADLINE)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Got it' })).toBeInTheDocument();
  });

  it('stays hidden signed out when the warning has been turned off in Settings', () => {
    const control = render(<LocalStorageWarningBanner />);
    expect(screen.getByText(HEADLINE)).toBeInTheDocument();
    control.unmount();
    localStorage.setItem(SUPPRESS_KEY, 'true');
    render(<LocalStorageWarningBanner />);
    expect(screen.queryByText(HEADLINE)).not.toBeInTheDocument();
  });

  it.each(['signedIn', 'restoring'] as const)('stays hidden while %s', (status) => {
    const control = render(<LocalStorageWarningBanner />);
    expect(screen.getByText(HEADLINE)).toBeInTheDocument();
    control.unmount();
    setStatus(status);
    render(<LocalStorageWarningBanner />);
    expect(screen.queryByText(HEADLINE)).not.toBeInTheDocument();
  });

  it('"Got it" hides the warning for this session without turning it off', () => {
    const first = render(<LocalStorageWarningBanner />);
    expect(screen.getByText(HEADLINE)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }));
    expect(screen.queryByText(HEADLINE)).not.toBeInTheDocument();
    expect(localStorage.getItem(SUPPRESS_KEY)).toBeNull();
    // The next app load shows it again.
    first.unmount();
    render(<LocalStorageWarningBanner />);
    expect(screen.getByText(HEADLINE)).toBeInTheDocument();
  });

  it('hides the warning at a sign-in, and shows it again at a sign-out, even after "Got it"', () => {
    const { rerender } = render(<LocalStorageWarningBanner />);
    expect(screen.getByText(HEADLINE)).toBeInTheDocument();
    setStatus('signedIn');
    rerender(<LocalStorageWarningBanner />);
    expect(screen.queryByText(HEADLINE)).not.toBeInTheDocument();
    setStatus('signedOut');
    rerender(<LocalStorageWarningBanner />);
    expect(screen.getByText(HEADLINE)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }));
    expect(screen.queryByText(HEADLINE)).not.toBeInTheDocument();
    setStatus('signedIn');
    rerender(<LocalStorageWarningBanner />);
    expect(screen.queryByText(HEADLINE)).not.toBeInTheDocument();
    setStatus('signedOut');
    rerender(<LocalStorageWarningBanner />);
    expect(screen.getByText(HEADLINE)).toBeInTheDocument();
  });
});
