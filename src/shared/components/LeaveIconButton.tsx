// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// LeaveIconButton — borderless icon button with which a member leaves a
// project someone shared with them (v0.38.3, A-01). Sits where the owner's
// Delete sits on a project tile; same shape and red hover, since leaving takes
// the project off this person's list.

import { useState } from 'react';
import { useTheme } from '../../context/ThemeContext';

interface LeaveIconButtonProps {
  onClick: () => void;
  ariaLabel?: string;
  title?: string;
  disabled?: boolean;
}

const HOVER_RED_LIGHT = '#ef4444';
const HOVER_RED_DARK = '#f87171';
const HOVER_BG_LIGHT = '#fef2f2';
const HOVER_BG_DARK = 'rgba(239, 68, 68, 0.15)';
// Resting grey: at least 3:1 against every tile and dialog background in each theme.
const REST_GRAY_LIGHT = '#808080';
const REST_GRAY_DARK = '#9ca3af';

export function LeaveIconButton({
  onClick,
  ariaLabel = 'Leave project',
  title = 'Leave project',
  disabled = false
}: LeaveIconButtonProps) {
  const { resolvedTheme } = useTheme();
  const [hover, setHover] = useState(false);

  const isHoverActive = hover && !disabled;
  const isDark = resolvedTheme === 'dark';
  const iconColor = isHoverActive
    ? (isDark ? HOVER_RED_DARK : HOVER_RED_LIGHT)
    : (isDark ? REST_GRAY_DARK : REST_GRAY_LIGHT);
  const hoverBg = isDark ? HOVER_BG_DARK : HOVER_BG_LIGHT;

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => !disabled && setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => !disabled && setHover(true)}
      onBlur={() => setHover(false)}
      aria-label={ariaLabel}
      title={title}
      disabled={disabled}
      style={{
        width: '28px',
        height: '28px',
        padding: 0,
        flexShrink: 0,
        background: isHoverActive ? hoverBg : 'transparent',
        border: 'none',
        borderRadius: '6px',
        boxShadow: isHoverActive ? '0 0 0 1.5px rgba(239, 68, 68, 0.5)' : 'none',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        lineHeight: 0,
        transition: 'background 0.12s ease, box-shadow 0.12s ease'
      }}
    >
      {/* A door with an arrow leaving it. */}
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"
          stroke={iconColor}
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
