// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The account's dialogs share this one modal (ACCOUNT-CONTRACT §5): labelled by its title, focus on the title at every
// opening and back where it belongs on close, closed by ×, Escape and the backdrop unless something is running.

import { useEffect, useId, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { useTheme } from '../../../context/ThemeContext';
import type { ThemeColors } from '../../../shared/utils/theme';
import { modalSurfaceProps } from '../../../shared/utils/modalSurface';
import { CLOSE } from '../../../lib/spert-account';

interface AccountModalProps {
  title: string;
  onClose: () => void;
  /** Something is running: ×, Escape and the backdrop do nothing. */
  busy?: boolean;
  /** Focus goes back to the account chip on close, unless another element had it (a dialog over a dialog). */
  over?: boolean;
  hook?: string;
  children: ReactNode;
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled])';

export const chipElement = (): HTMLElement | null => document.querySelector<HTMLElement>('[data-sf="chip"]');

export function buttonStyle(colors: ThemeColors, primary: boolean, disabled = false): CSSProperties {
  return {
    padding: '0.6rem 1.25rem', borderRadius: '6px', fontWeight: 600, fontSize: '0.9rem', font: 'inherit',
    cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.6 : 1,
    ...(primary
      ? { background: disabled ? '#666' : '#0070f3', color: 'white', border: '1px solid transparent' }
      : { background: colors.surface, color: colors.text, border: `1px solid ${colors.border}` }),
  };
}

export function linkButtonStyle(): CSSProperties {
  return { background: 'none', border: 'none', padding: 0, font: 'inherit', textDecoration: 'underline', cursor: 'pointer' };
}

export function AccountModal({ title, onClose, busy = false, over = false, hook, children }: AccountModalProps) {
  const { colors } = useTheme();
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  // The title takes focus at each opening, and again when the dialog's view changes under it.
  useEffect(() => { titleRef.current?.focus(); }, [title]);
  useEffect(() => {
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const back = over ? before : null;
    return () => { (back?.isConnected ? back : chipElement())?.focus(); };
  }, [over]);

  const onKeyDown = (e: KeyboardEvent) => {
    e.stopPropagation(); // the page's shortcuts (arrows change tabs) stay the page's
    if (e.key === 'Escape' && !busy) onClose();
    if (e.key !== 'Tab' || !panelRef.current) return;
    const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (items.length === 0) return;
    const at = document.activeElement;
    const [first, last] = [items[0], items[items.length - 1]];
    if (e.shiftKey && (at === first || at === titleRef.current)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
  };

  return (
    <div
      {...modalSurfaceProps}
      data-testid="account-backdrop"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}
      onKeyDown={onKeyDown}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0, 0, 0, 0.5)', display: 'flex', alignItems: 'center',
        justifyContent: 'center', zIndex: over ? 10000 : 9999,
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-sf={hook}
        style={{
          background: colors.surface, color: colors.text, borderRadius: '12px', padding: '1.5rem', width: '92%',
          maxWidth: '520px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
          fontSize: '0.9rem', lineHeight: 1.5, display: 'flex', flexDirection: 'column', gap: '0.9rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
          <h2 id={titleId} ref={titleRef} tabIndex={-1} style={{ fontSize: '1.2rem', fontWeight: 700, margin: 0, outline: 'none' }}>
            {title}
          </h2>
          <button
            type="button" aria-label={CLOSE} onClick={onClose} disabled={busy}
            style={{ background: 'none', border: 'none', color: colors.text, fontSize: '1.4rem', lineHeight: 1, cursor: 'pointer', padding: '0 0.25rem' }}
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
