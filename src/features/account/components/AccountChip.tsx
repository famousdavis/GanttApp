// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The account chip (ACCOUNT-CONTRACT §4), on the frame's `.sf-chip`: one button in every state, never hidden, and it
// never navigates. The frame sets its colours, border, hover ground and focus ring, so nothing here does: an inline
// value would beat the frame's. The avatar keeps its own: a white initial on #0070f3 (4.55:1).

import { useTheme } from '../../../context/ThemeContext';
import { useAuth } from '../../../context/AuthContext';
import {
  CHIP_LOCAL_ONLY, CHIP_RESTORING_TEXT, CHIP_SIGN_IN, chipAccessibleName, chipFirstName,
} from '../../../lib/spert-account';
import { patchSession } from '../lib/sessionStore';

export const avatarStyle: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '22px', height: '22px',
  borderRadius: '50%', backgroundColor: '#0070f3', color: 'white', fontSize: '11px', fontWeight: 500, flexShrink: 0,
  lineHeight: 1,
};

function CloudIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path
        d="M19.35 10.04A7.49 7.49 0 0 0 12 4C9.11 4 6.6 5.64 5.35 8.04A5.994 5.994 0 0 0 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z"
        fill="currentColor"
      />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="3" y="11" width="18" height="11" rx="2" stroke="currentColor" strokeWidth="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

const CHIP = { type: 'button', className: 'sf-chip', 'data-sf': 'chip', 'data-sf-account': '1' } as const;

export function AccountChip() {
  const { status, user } = useAuth();
  const { colors } = useTheme();
  const open = () => patchSession({ dialogOpen: true });

  if (status === 'restoring') {
    return (
      <button {...CHIP} aria-disabled="true" aria-label={chipAccessibleName('restoring', '')}>
        <span className="sf-chip-state"><span>{CHIP_RESTORING_TEXT}</span></span>
      </button>
    );
  }
  if (status === 'signedIn' && user) {
    const first = chipFirstName(user.displayName, user.email);
    return (
      <button {...CHIP} onClick={open} aria-haspopup="dialog" aria-label={chipAccessibleName('signedIn', first)}>
        <span className="sf-chip-state">
          <span style={avatarStyle} aria-hidden="true">{first.charAt(0).toUpperCase()}</span>
          <span style={{ fontWeight: 500, color: colors.text }}>{first}</span>
        </span>
        <span className="sf-chip-act" aria-hidden="true"><CloudIcon /></span>
      </button>
    );
  }
  return (
    <button {...CHIP} onClick={open} aria-haspopup="dialog" aria-label={chipAccessibleName('signedOut', '')}>
      <span className="sf-chip-state"><LockIcon /><span>{CHIP_LOCAL_ONLY}</span></span>
      <span className="sf-chip-act" aria-hidden="true">{CHIP_SIGN_IN}</span>
    </button>
  );
}
