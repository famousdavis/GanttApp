// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SettingsTab } from '../SettingsTab';
import { FullWrapper } from '../../../test/FullWrapper';

// Mock firebase module
vi.mock('../../../lib/firebase', () => ({
  auth: null,
  db: null,
  isFirebaseAvailable: false,
  getSendInvitationEmail: () => null,
  getClaimPendingInvitations: () => null,
  getRevokeInvite: () => null,
  getResendInvite: () => null,
}));

// Mock firebase/auth
vi.mock('firebase/auth', () => {
  class MockGoogleAuthProvider { addScope = vi.fn(); }
  class MockOAuthProvider { addScope = vi.fn(); constructor() {} }
  return {
    onAuthStateChanged: vi.fn((_auth: unknown, callback: (user: null) => void) => {
      callback(null);
      return vi.fn();
    }),
    signInWithPopup: vi.fn(),
    signOut: vi.fn(),
    GoogleAuthProvider: MockGoogleAuthProvider,
    OAuthProvider: MockOAuthProvider,
  };
});

// Mock firebase/firestore
vi.mock('firebase/firestore', () => ({
  doc: vi.fn(),
  getDoc: vi.fn(),
  setDoc: vi.fn(),
  deleteDoc: vi.fn(),
  collection: vi.fn(),
  query: vi.fn(),
  where: vi.fn(),
  getDocs: vi.fn(),
  onSnapshot: vi.fn(),
  writeBatch: vi.fn(),
}));

describe('SettingsTab', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders without crashing', () => {
    const { container } = render(<SettingsTab />, { wrapper: FullWrapper });
    expect(container.firstChild).toBeTruthy();
  });

  // FRAME26 (v0.34.0): "Settings" is the page's h1, drawn by pages/index.tsx's heading row outside the tab's error
  // boundary (src/lib/__tests__/frame-pages.test.tsx), so the tab no longer draws a heading of its own.
  it('renders no page heading of its own: "Settings" is the frame\'s h1', () => {
    render(<SettingsTab />, { wrapper: FullWrapper });
    expect(screen.queryByText('Settings')).toBeNull();
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
  });

  // v0.40.0: signing in and out, and where projects are kept, are the account button's (ACCOUNT-CONTRACT §11.2).
  it('has no sign-in, sign-out, account or storage choice', () => {
    render(<SettingsTab />, { wrapper: FullWrapper });
    expect(screen.queryAllByRole('radio')).toEqual([]);
    expect(screen.queryByRole('button', { name: /sign (in|out)/i })).toBeNull();
    expect(screen.queryByText(/^(Storage|Account|Cloud Storage)$/)).toBeNull();
    expect(screen.queryByText(/Download All Projects/)).toBeNull();
  });

  it('always shows the notification choice: the caution it turns off is this browser\'s', () => {
    render(<SettingsTab />, { wrapper: FullWrapper });
    expect(screen.getByRole('checkbox', { name: /Warn me on startup when using local storage/ })).toBeChecked();
  });

  it('renders Export Attribution section', () => {
    render(<SettingsTab />, { wrapper: FullWrapper });
    expect(screen.getByText('Export Attribution')).toBeTruthy();
  });

  it('renders Name and Identifier input fields', () => {
    render(<SettingsTab />, { wrapper: FullWrapper });
    expect(screen.getByPlaceholderText(/Jane Smith/)).toBeTruthy();
    expect(screen.getByPlaceholderText(/student ID, email, or team name/)).toBeTruthy();
  });

  describe('Work Week section (v15.0)', () => {
    it('renders WorkWeekSection heading', () => {
      render(<SettingsTab />, { wrapper: FullWrapper });
      expect(screen.getByText('Work Week')).toBeTruthy();
    });

    it('renders work week selector with 7 day chips', () => {
      render(<SettingsTab />, { wrapper: FullWrapper });
      const group = screen.getByRole('group', { name: 'Work week selector' });
      // Filter to only day-toggle buttons (aria-pressed is set on those, not on Reset).
      // v16.3: the group also contains a "Reset to default" button when a value is set,
      // which is always the case now that Mon–Fri is the default.
      const dayButtons = group.querySelectorAll('button[aria-pressed]');
      expect(dayButtons).toHaveLength(7);
    });

    it('is always shown', () => {
      render(<SettingsTab />, { wrapper: FullWrapper });
      expect(screen.getByText('Work Week')).toBeTruthy();
      expect(screen.getByRole('group', { name: 'Work week selector' })).toBeTruthy();
    });

    it('Reset button is visible by default since globalWorkDays defaults to Mon–Fri (v16.3)', () => {
      render(<SettingsTab />, { wrapper: FullWrapper });
      // v16.3: globalWorkDays defaults to [1,2,3,4,5] so Reset is always available
      expect(screen.getByText('Reset to default')).toBeTruthy();
    });
  });
});
