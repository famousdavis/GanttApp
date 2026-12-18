// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Moving this browser's projects into the account (ACCOUNT-CONTRACT §7.3, §7.4): the ticks, none set at first, then what
// moved and what did not, and whether to keep a copy here.

import { useState } from 'react';
import { useTheme } from '../../../context/ThemeContext';
import { useAppData } from '../../../context/AppDataContext';
import {
  CLOSE, KEEP_A_COPY, KEEP_A_COPY_NOTE, MAY_ALREADY_BE_IN_ACCOUNT, MOVING, NOT_NOW, SELECT_ALL, couldNotMoveText,
  firstVisitText, fromSharedItem, moveButton, movedText, unsentChangesTo, uploadText, uploadTitle,
} from '../../../lib/spert-account';
import type { Candidate } from '../lib/candidates';
import { closeOffer, closeResult, moveTicked, useAccountState, type MoveResult } from '../lib/phase';
import { useSession, type SessionUser } from '../lib/sessionStore';
import { GA_WORDS, prefsNotMovedText } from '../lib/words';
import { AccountModal, buttonStyle } from './AccountModal';
import { Segments } from './Segments';

const plain = { margin: 0 } as const;
const row = { display: 'flex', gap: '0.5rem', alignItems: 'flex-start' } as const;

function Choose({ user, candidates, firstVisit, moving }: {
  user: SessionUser; candidates: Candidate[]; firstVisit: boolean; moving: boolean;
}) {
  const { colors } = useTheme();
  const { reloading } = useAppData();
  const [ticked, setTicked] = useState<string[]>([]);
  const chosen = candidates.filter((c) => ticked.indexOf(c.id) >= 0);
  const toggle = (id: string, on: boolean) => setTicked((t) => (on ? [...t, id] : t.filter((x) => x !== id)));
  const note = (text: string) => <span style={{ display: 'block', fontSize: '0.85rem', color: colors.textSecondary }}>{text}</span>;
  const cannot = chosen.length === 0 || moving || reloading;
  return (
    <>
      {firstVisit && <p style={plain}><Segments value={firstVisitText(GA_WORDS)} /></p>}
      <p style={plain}>{uploadText(user.email ?? '', GA_WORDS, false)}</p>
      <label style={{ ...row, fontWeight: 600 }}>
        <input
          type="checkbox" name="moveSelectAll" disabled={moving}
          checked={chosen.length === candidates.length && candidates.length > 0}
          onChange={(e) => setTicked(e.target.checked ? candidates.map((c) => c.id) : [])}
        />
        {SELECT_ALL}
      </label>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '40vh', overflowY: 'auto' }}>
        {candidates.map((c) => (
          <li key={c.id}>
            <label style={row}>
              <input
                type="checkbox" name="moveProject" disabled={moving} checked={ticked.indexOf(c.id) >= 0}
                onChange={(e) => toggle(c.id, e.target.checked)}
              />
              <span style={{ overflowWrap: 'anywhere' }}>
                {c.kind === 'unsent' ? unsentChangesTo(c.name) : c.name}
                {c.shared && note(fromSharedItem(GA_WORDS))}
                {c.maybe && note(MAY_ALREADY_BE_IN_ACCOUNT)}
              </span>
            </label>
          </li>
        ))}
      </ul>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
        <button type="button" onClick={closeOffer} disabled={moving} style={buttonStyle(colors, false, moving)}>{NOT_NOW}</button>
        <button
          type="button" disabled={cannot} onClick={() => void moveTicked(user.uid, chosen.map((c) => c.id))}
          style={buttonStyle(colors, true, cannot)}
        >
          {moving ? MOVING : moveButton(chosen.length, GA_WORDS)}
        </button>
      </div>
    </>
  );
}

function Result({ user, result, keep, setKeep }: {
  user: SessionUser; result: MoveResult; keep: boolean; setKeep: (on: boolean) => void;
}) {
  const { colors } = useTheme();
  return (
    <>
      {result.moved.length > 0 && (
        <>
          <p role="status" style={plain}>{movedText(result.moved.length, user.email ?? '', GA_WORDS)}</p>
          <label style={row}>
            <input type="checkbox" name="keepCopy" checked={keep} onChange={(e) => setKeep(e.target.checked)} />
            <span>
              {KEEP_A_COPY}
              <span style={{ display: 'block', fontSize: '0.85rem', color: colors.textSecondary }}>{KEEP_A_COPY_NOTE}</span>
            </span>
          </label>
        </>
      )}
      {result.prefsLeft > 0 && <p style={plain}>{prefsNotMovedText(result.prefsLeft)}</p>}
      {result.failed.length > 0 && (
        <div role="status">
          <p style={plain}>{couldNotMoveText(result.failed.length, GA_WORDS)}</p>
          <ul style={{ margin: '0.4rem 0 0', paddingLeft: '1.2rem' }}>
            {result.failed.map((f, i) => <li key={i}>{f.name}: {f.reason}</li>)}
          </ul>
        </div>
      )}
      <button
        type="button" onClick={() => void closeResult(user.uid, keep)}
        style={{ ...buttonStyle(colors, true), alignSelf: 'flex-end' }}
      >
        {CLOSE}
      </button>
    </>
  );
}

export function MoveDialog() {
  const { user } = useSession();
  const { candidates, offer } = useAccountState();
  // The result whose Keep box is ticked. Held here, so ×, Escape and the backdrop close as Close does (L-3); and tied to
  // the result, so each new result screen starts unticked (D21) although this component stays mounted while closed.
  const [keptFor, setKeptFor] = useState<MoveResult | null>(null);
  if (!user || !offer.open) return null;
  const { result, moving, firstVisit } = offer;
  const keep = result !== null && keptFor === result;
  return (
    <AccountModal
      title={uploadTitle(GA_WORDS)} busy={moving}
      onClose={() => (result ? void closeResult(user.uid, keep) : closeOffer())}
    >
      {result
        ? <Result user={user} result={result} keep={keep} setKeep={(on) => setKeptFor(on ? result : null)} />
        : <Choose user={user} candidates={candidates} firstVisit={firstVisit} moving={moving} />}
    </AccountModal>
  );
}
