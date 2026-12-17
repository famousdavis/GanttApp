// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// The sentences William approved on 2026-12-17 (APPROVED-WORDS-ga-v0.40.0 and its W2-plural addition), word for word.

import { expect, it } from 'vitest';
import { plainText } from '../../../lib/spert-account';
import { ABOUT_HELD_TEXT, claimRefusedText, claimWaitingText, noRoomText, prefsNotMovedText } from '../lib/words';

it.each([
  [plainText(claimWaitingText(1)), 'The project will appear in your project list once GanttApp™ can reach your account and has saved your changes.'],
  [plainText(claimWaitingText(2)), 'The projects will appear in your project list once GanttApp™ can reach your account and has saved your changes.'],
  [plainText(claimRefusedText(1)), "Some of your changes couldn't be saved to your account, so the project isn't shown yet. It will appear once they're saved, or the next time you open GanttApp™. Changes not saved by then may be lost."],
  [plainText(claimRefusedText(2)), "Some of your changes couldn't be saved to your account, so the projects aren't shown yet. The projects will appear once your changes are saved, or the next time you open GanttApp™. Changes not saved by then may be lost."],
  [noRoomText(3), "This browser doesn't have room for all of these changes. If you sign out anyway, edits to 3 projects are kept here for your account, and any other change that hasn't reached your account may be lost."],
  [noRoomText(0), "This browser doesn't have room to keep these changes. If you sign out anyway, any that haven't reached your account may be lost."],
  [prefsNotMovedText(2), "The color and archive of 2 projects didn't come along: your account has reached its limit of 1,000."],
  [ABOUT_HELD_TEXT, "Edits to your projects (their names, dates and releases) that haven't reached your account when you sign out, or are signed out, can be kept in this browser for that account, and offered the next time it signs in here."],
])('%s', (said, approved) => expect(said).toBe(approved));
