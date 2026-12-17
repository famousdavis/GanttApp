// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// GanttApp's words for the account module (ACCOUNT-CONTRACT §13), and the account sentences only GanttApp says. William
// approved every one of these on 2026-12-17; a change goes back to him.

import { UNSENT_LOST_ADDENDUM, markSegments, pluralNoun, type AppWords, type Segments } from '../../../lib/spert-account';

export const GA_WORDS: AppWords = {
  title: 'GanttApp™', noun: 'project', nouns: 'projects', Nouns: 'Projects', dataPhrase: 'project planning data',
};

const projects = (n: number): string => `${n} ${pluralNoun(n, GA_WORDS.noun, GA_WORDS.nouns)}`;

/** Signing out, when this browser refused room for some of the unsent changes. `n` projects do fit. */
export function noRoomText(n: number): string {
  return n > 0
    ? `This browser doesn't have room for all of these changes. If you sign out anyway, edits to ${projects(n)} are ` +
      "kept here for your account, and any other change that hasn't reached your account may be lost."
    : "This browser doesn't have room to keep these changes. If you sign out anyway, any that haven't reached your " +
      'account may be lost.';
}

/** After a move: the account's limit of 1,000 colours and archives was reached. */
export function prefsNotMovedText(n: number): string {
  return `The color and archive of ${projects(n)} didn't come along: your account has reached its limit of 1,000.`;
}

/** The invitation banner while the claimed project's reload waits or reads. */
export function claimWaitingText(n: number): Segments {
  return markSegments(
    `The ${pluralNoun(n, 'project', 'projects')} will appear in your project list once GanttApp™ can reach your ` +
    'account and has saved your changes.',
  );
}

const CLAIM_REFUSED_ONE =
  "Some of your changes couldn't be saved to your account, so the project isn't shown yet. It will appear once they're " +
  'saved, or the next time you open GanttApp™. Changes not saved by then may be lost.';
const CLAIM_REFUSED_MANY =
  "Some of your changes couldn't be saved to your account, so the projects aren't shown yet. The projects will appear " +
  'once your changes are saved, or the next time you open GanttApp™. Changes not saved by then may be lost.';

/** The same, when the account has refused some of the person's changes again. */
export const claimRefusedText = (n: number): Segments => markSegments(n === 1 ? CLAIM_REFUSED_ONE : CLAIM_REFUSED_MANY);

/**
 * A project deleted, or this person's access to it removed, on another device, while this page had unsent changes to
 * it. PENDING-WORDS: the sentence is approved for two other notices; its use here waits for William.
 */
export const EVICTION_LOST_TEXT = UNSENT_LOST_ADDENDUM;

/** The About page's third data paragraph. */
export const ABOUT_HELD_TEXT =
  "Edits to your projects (their names, dates and releases) that haven't reached your account when you sign out, or are " +
  'signed out, can be kept in this browser for that account, and offered the next time it signs in here.';
