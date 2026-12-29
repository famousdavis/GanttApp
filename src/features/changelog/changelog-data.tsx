// Copyright (C) 2026 William W. Davis, MSPM, PMP. All rights reserved.
// Licensed under the GNU General Public License v3.0.
// See LICENSE file in the project root for full license text.

// Changelog data — version entries rendered by ChangelogTab.
// To add a new version: insert an entry at the TOP of the array.

import type { ReactNode } from 'react';

export interface ChangelogEntry {
  version: string;
  date: string;
  items: ReactNode[];
}

export const CHANGELOG_ENTRIES: ChangelogEntry[] = [
  {
    version: '0.40.6',
    date: 'December 29, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; If the answer to &quot;Leave project&quot; comes after you&apos;ve signed out, it no longer affects whoever has signed in since. Before, in a rare case, the project could disappear from that person&apos;s page and, if they owned it, be deleted from their account.</>,
      <>If a GanttApp tab has been open since before this release, reload it.</>,
    ],
  },
  {
    version: '0.40.5',
    date: 'December 28, 2026',
    items: [
      <><strong>Changed</strong> &mdash; Deleting a project from your account also deletes its releases and saved snapshots. If that can&apos;t be done, the project stays, and GanttApp tells you why.</>,
      <><strong>Changed</strong> &mdash; Importing a file that replaces a project does the same for the project it replaces.</>,
      <>If a GanttApp tab has been open since before this release, reload it.</>,
    ],
  },
  {
    version: '0.40.4',
    date: 'December 27, 2026',
    items: [
      <><strong>Security</strong> &mdash; Updated packages with published security advisories. Nothing changes in how the app looks or works, and none of these packages is in the code your browser loads. All were published more than 60 days ago.</>,
      <><strong>Security</strong> &mdash; protobufjs 7.6.6 (was 7.6.5), which Firebase uses on the server, fixes two advisories.</>,
      <><strong>Security</strong> &mdash; Vitest 4.1.12 (was 4.1.5), undici 7.30.1 (was 7.29.1), zod 4.6.7 (was 4.4.3), fast-uri 3.1.9 (was 3.1.8) and qs 6.17.1 (was 6.15.1), used only to test and check the app, fix 19 more.</>,
      <><strong>Changed</strong> &mdash; @testing-library/jest-dom 7.0.1 (was 6.10.0) and @types/node 24.19.2 (was 24.19.1), used only in development.</>,
    ],
  },
  {
    version: '0.40.3',
    date: 'December 26, 2026',
    items: [
      <><strong>Changed</strong> &mdash; When you sign in, GanttApp asks you to accept the new Terms of Service and Privacy Policy, effective December 31, 2026. If you&apos;re already signed in and haven&apos;t accepted them, it signs you out the next time you open it, so that you can accept them when you sign in again.</>,
      <><strong>Changed</strong> &mdash; In Settings, the hint for the export Identifier is now &ldquo;e.g., team name&rdquo;.</>,
      <>If a GanttApp tab has been open since before this release, reload it.</>,
    ],
  },
  {
    version: '0.40.2',
    date: 'December 22, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; Screen readers now read the guide&apos;s link on the About page clearly: &ldquo;Open PDF (Quick Reference Guide, opens in a new tab)&rdquo;. Before, it had a stray space and a colon in the middle.</>,
      <><strong>Fixed</strong> &mdash; On the About page, a link&apos;s arrow (↗) no longer drops onto a line by itself when the window is narrow.</>,
    ],
  },
  {
    version: '0.40.1',
    date: 'December 22, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; Changes no longer stop saving after you&apos;ve been offline or your computer has been asleep. If GanttApp couldn&apos;t renew your sign-in at that moment, nothing more in that tab was saved, even back online, and you weren&apos;t told. Now those changes are saved once you&apos;re back online.</>,
    ],
  },
  {
    version: '0.40.0',
    date: 'December 17, 2026',
    items: [
      <><strong>Changed</strong> &mdash; Signing in now means your account. Signed in, you see and save the projects in your account. Signed out, you see the projects saved in this browser. There is no separate storage setting.</>,
      <><strong>Changed</strong> &mdash; Signing in or out never deletes the projects saved in this browser. When you move a project into your account, it leaves this browser only once it&apos;s safely there, and you can keep a copy here.</>,
      <><strong>Changed</strong> &mdash; The account button opens one small dialog, on every page. Sign-in and storage are no longer in Settings.</>,
      <><strong>Changed</strong> &mdash; You can move this browser&apos;s projects into your account from that dialog. Nothing is ticked until you choose. Each one arrives as a new project, with its color and archive.</>,
      <><strong>Changed</strong> &mdash; Moving a project never changes your account&apos;s settings. If this browser&apos;s work week is different from your account&apos;s, a project with no work week of its own keeps this browser&apos;s, shown as its custom work week.</>,
      <><strong>Changed</strong> &mdash; Download All Projects as JSON is gone from Settings. Export All on the Projects page does the job. When you import a file you exported while signed in, &ldquo;Merge into workspace&rdquo; is now selected first, instead of &ldquo;Replace entire workspace&rdquo;.</>,
      <><strong>Changed</strong> &mdash; Signing in asks which account to use, so a shared computer doesn&apos;t sign you in as the last person.</>,
      <><strong>Added</strong> &mdash; If some changes haven&apos;t reached your account when you sign out, you&apos;re asked whether to stay signed in, keep your project edits in this browser for your account, or sign out anyway.</>,
      <><strong>Added</strong> &mdash; If your account can&apos;t be reached, GanttApp says so and keeps trying, instead of showing an empty list.</>,
      <><strong>Fixed</strong> &mdash; A shared project no longer stays hidden when a save is slow. If you accepted an invitation while a change took more than 10 seconds to save, the project didn&apos;t appear until your next visit. It now appears once the change is saved.</>,
      <><strong>Fixed</strong> &mdash; Text in an open form is no longer cleared when a shared project arrives.</>,
      <><strong>Fixed</strong> &mdash; Two quick changes on a poor connection no longer end with the older one. If you made two changes a few seconds apart while offline or on a slow connection, the earlier one could be what reached your account, even though your screen showed the later one.</>,
      <><strong>Fixed</strong> &mdash; Two rarer losses are fixed. Merging an import while a shared project was arriving could delete that project&apos;s snapshots. And after you deleted a project that was already deleted on another device, later changes weren&apos;t saved.</>,
      <>If a GanttApp tab has been open since before this release, reload it.</>,
    ],
  },
  {
    version: '0.39.3',
    date: 'December 13, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; Accepting a project invitation no longer loses changes that had not yet reached your account. Before, they could be lost, and sometimes no later change in that session was saved.</>,
    ],
  },
  {
    version: '0.39.2',
    date: 'December 12, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; Signing out no longer deletes projects kept in this browser. Copies you chose to keep after an upload, and projects saved by another GanttApp tab, stay in this browser.</>,
    ],
  },
  {
    version: '0.39.1',
    date: 'December 11, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; Deleting a project while signed in to Cloud Storage no longer reports &ldquo;Project deleted, but its saved snapshots could not be removed. Permission denied.&rdquo; The project&apos;s saved snapshots are now removed first, and the project after them. Before, the project could reach the cloud first, and the security rules, which check a snapshot delete against its project, then refused it; sometimes the snapshots were left behind with no message. Snapshots left behind like this do not count toward the 100-snapshot limit. (Corrected December 28, 2026: this entry used to say that no one could open them. That was wrong. See the GanttApp advisory at spertsuite.com/security.)</>,
      <><strong>Changed</strong> &mdash; If a project&apos;s snapshots cannot be removed, the project is not deleted: it stays as it was, and the message says so and why. Before, the project was deleted anyway.</>,
      <><strong>Changed</strong> &mdash; After you confirm a delete, the project&apos;s tile stays on screen until its snapshots are removed (in Cloud Storage, a round trip to the server), and keyboard focus stays on its Delete button until it goes.</>,
      <><strong>Note</strong> &mdash; A change that arrives during that wait, such as a collaborator&apos;s edit, is kept. Snapshots left behind by earlier deletes stay in the cloud. Tested in 3,108 automated tests in 154 files, all passing (3,103 before); 6 of the 7 new or rewritten tests fail against version 0.39.0, and the seventh was proved by breaking the step it checks on its own. The cloud failure itself was not reproduced: it was worked out from the code and the security rules.</>,
    ],
  },
  {
    version: '0.39.0',
    date: 'December 5, 2026',
    items: [
      <><strong>Added</strong> &mdash; Counts page visits with Vercel Web Analytics, as the SPERT&reg; Suite Privacy Policy 1.5 &sect;2.8 describes. Page addresses are sent without their query string or project identifiers; no cookies. An invitation link&apos;s token, which is in the query string, is never sent.</>,
      <><strong>Added</strong> &mdash; An address GanttApp has no page for is counted without its content: each part of the path becomes &ldquo;[id]&rdquo;, and the page is named as the 404 page.</>,
    ],
  },
  {
    version: '0.38.3',
    date: 'December 5, 2026',
    items: [
      <><strong>Added</strong> &mdash; You can now leave a project someone shared with you. On the Projects tab, a project you are a member of but do not own shows a Leave project button where its owner sees Delete. You are asked first; once you have left, the project goes from your list straight away, with its releases and snapshots, and a note says so. Nothing of the project is deleted: it stays with its owner and anyone else it is shared with, and its owner can add you back at any time.</>,
      <><strong>Added</strong> &mdash; If a project cannot be left, you are told why (you are no longer a member of it, you are its owner, the server refused it, the server could not be reached, or something went wrong), and nothing changes.</>,
      <><strong>Changed</strong> &mdash; Edits not yet saved wait while you leave a project: an edit to the project you are leaving is not sent after you have left it, and an edit to any other project is sent as soon as the Leave is done, or refused. After you leave a project, or its owner removes you, no save writes it again.</>,
      <><strong>Note</strong> &mdash; Leaving removes only your own entry from the project&apos;s members, so the project&apos;s history of changes does not record it. Tested in 3,086 automated tests in 153 files, all passing (3,064 before); 20 of the 22 new tests fail against version 0.38.2, and the other two were proved by breaking each check on its own. The write was checked on the Firestore emulator against the security rules, with and without the new Leave rule.</>,
    ],
  },
  {
    version: '0.38.2',
    date: 'December 3, 2026',
    items: [
      <><strong>Changed</strong> &mdash; Development tools only; nothing changes in how the app looks or works, and none of these packages is part of what the browser loads.</>,
      <><strong>Security</strong> &mdash; Vite 7.3.7 (was 7.3.5), the tool the automated tests run on, fixes five published advisories in its development server (one high, three moderate, one low). esbuild 0.28.2 (was 0.27.7), which Vite uses, fixes one more (low).</>,
      <><strong>Changed</strong> &mdash; @types/node 24.19.1 (was 24.12.2), @testing-library/jest-dom 6.10.0 (was 6.9.1) and eslint-plugin-sonarjs 4.2.2 (was 4.0.3).</>,
      <><strong>Note</strong> &mdash; Vite 7.3.7 was published on 2026-10-06 at 05:11 UTC, about 59 days before this release, and clears the 60-day wait on 2026-12-05 at 05:11 UTC. William approved taking it early: &ldquo;Tonight, a day early.&rdquo; Every other version here was published more than 60 days ago.</>,
      <><strong>Note</strong> &mdash; npm audit reports 31 distinct advisories, down from 37; the 8 in packages installed for production are unchanged. The code check reports the same 12 complexity findings as before. Tested in 3,064 automated tests in 153 files, all passing, none changed.</>,
    ],
  },
  {
    version: '0.38.1',
    date: 'December 3, 2026',
    items: [
      <><strong>Changed</strong> &mdash; In the chart legend, Most Likely Finish now comes right after Delivery Uncertainty instead of last. Today&apos;s Date (or Status Date) and Project Finish Date span the whole project, while a Most Likely Finish line is drawn for each release, inside its delivery-uncertainty window, so it belongs with the release entries.</>,
      <><strong>Note</strong> &mdash; Tested in 3,064 automated tests in 153 files, all passing (3,063 before). The new test checks the legend&apos;s order and fails against version 0.38.0&apos;s legend.</>,
    ],
  },
  {
    version: '0.38.0',
    date: 'December 3, 2026',
    items: [
      <><strong>Added</strong> &mdash; The project finish date can be set and changed in Chart Settings, in a date field beside Show Finish Date, as well as on the Projects tab. It is saved when you leave the field or press Enter; emptying the field removes the finish date.</>,
      <><strong>Added</strong> &mdash; Show Finish Date is always shown in Chart Settings; it was hidden until the project had a finish date. Entering a project&apos;s first finish date ticks it if it had been unticked, so the date appears on the chart at once.</>,
      <><strong>Changed</strong> &mdash; A half-typed or out-of-range finish date never replaces the saved one: the field is outlined in red and says what is wrong, and that the saved date is unchanged. A date outside the project&apos;s work week shows the same amber note as on the Projects tab.</>,
      <><strong>Internal</strong> &mdash; <code>ChartSettings</code> takes the shown project&apos;s current finish date (not the date the chart draws, which is a snapshot&apos;s while one is open) and a setter; new <code>withProjectFinishDate</code>. Nothing new is stored.</>,
      <><strong>Note</strong> &mdash; Tested in 3,063 automated tests in 153 files, all passing (3,047 before). Each change was undone on its own to see its tests fail. Checked in Chrome: a first date saved, ticked Show Finish Date and drew the labelled line; a half-typed date kept the saved one.</>,
    ],
  },
  {
    version: '0.37.0',
    date: 'December 3, 2026',
    items: [
      <><strong>Added</strong> &mdash; The project finish date is labelled on the Gantt chart. While Show Finish Date is on, the date appears above the finish line, on the same row as today&apos;s date, as &ldquo;Aug 31, 2027&rdquo;; hovering over it shows the full date. It appears in copied images and in snapshots.</>,
      <><strong>Added</strong> &mdash; The label is drawn in the finish line&apos;s colour at half brightness, so it can be read: the default bright green is 1.37:1 on white, too faint for text, and every color preset&apos;s finish label is at least 5.1:1.</>,
      <><strong>Changed</strong> &mdash; When today and the finish date are close, their labels sit side by side instead of on top of each other, and near the chart&apos;s edge they move inward together so neither is cut off. Further apart, today&apos;s label is centred over its line, as before.</>,
      <><strong>Internal</strong> &mdash; New <code>src/features/chart/headerDateLabels.ts</code> (<code>layoutHeaderDateLabels</code>, from estimated text widths) and <code>formatDateMedium</code>. Nothing new is stored.</>,
      <><strong>Note</strong> &mdash; Tested in 3,047 automated tests in 152 files, all passing (3,030 before). Each change was undone on its own to see its tests fail. Checked in Chrome far from today, six days from today at the chart&apos;s right edge, and with Show Months on.</>,
    ],
  },
  {
    version: '0.36.4',
    date: 'December 3, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; The project finish date&apos;s line now appears even when the finish date is after the last release. The chart&apos;s time axis ran only from the earliest release start to the latest release finish and the line was drawn only inside it, while the legend still listed &ldquo;Project Finish Date&rdquo;. Now, while Show Finish Date is on, the axis reaches the project finish date, so the line is always drawn; the bars take up less of the width to make room. Unticking Show Finish Date gives back the tighter chart.</>,
      <><strong>Changed</strong> &mdash; The status-date warning in Chart Settings now says the chart reaches the project finish date while Show Finish Date is on.</>,
      <><strong>Internal</strong> &mdash; <code>useChartCalculations</code> takes <code>showFinishDateLine</code>; while it is on and there are releases, a valid project finish date joins the span. Nothing new is stored. New shared test helper <code>src/test/renderGanttChart.tsx</code>.</>,
      <><strong>Note</strong> &mdash; Tested in 3,030 automated tests in 151 files, all passing (3,018 before). Each change was undone on its own to see its tests fail. Checked in Chrome with a finish date three months after the last release, with Show Finish Date on and off.</>,
    ],
  },
  {
    version: '0.36.3',
    date: 'December 3, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; A copied chart image no longer has a wide blank strip on the right on a large screen. Copy Chart as Image copied a box as wide as the page around a chart that is always the same width, so a window 1,600 px or wider left 368 px of blank space, about a quarter of the image. The copied box now ends at the chart&apos;s edge, so the image is the same size on any screen wide enough to show the whole chart. The page itself looks the same.</>,
      <><strong>Internal</strong> &mdash; The element <code>copyChartAsImage</code> hands to html2canvas is <code>width: fit-content; max-width: 100%</code>, where it was a plain block; the blank space appeared once the SPERT&reg; Suite frame widened the page column in version 0.34.0.</>,
      <><strong>Note</strong> &mdash; Tested in 3,018 automated tests in 150 files, all passing (3,015 before). The new test fails with the fix undone. Measured in Chrome at 1,920, 1,470 and 1,024 px windows with every legend entry shown.</>,
    ],
  },
  {
    version: '0.36.2',
    date: 'December 1, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; Signing in with Microsoft now accepts an invitation. GanttApp skipped accepting it for any sign-in whose email Firebase did not mark verified, and Firebase marks no Microsoft sign-in verified. The server has accepted Microsoft sign-ins since September, so GanttApp now always asks it, and the server decides.</>,
      <><strong>Fixed</strong> &mdash; A slow sign-in no longer loses the invitation. The notice used to disappear 30 seconds after the page loaded, so a Microsoft sign-in with a second step could outlast it. It now stays until you sign in, and the 30 seconds start only once you have.</>,
      <><strong>Changed</strong> &mdash; After you sign in, the invitation notice says &ldquo;Verifying invitation&hellip;&rdquo; until the server answers. When the invitation is accepted in local storage, it adds &ldquo;Switch to Cloud in Settings &rarr; Storage to view it.&rdquo;; &ldquo;should now appear in your project list&rdquo; is shown only in cloud storage. An invitation for another SPERT&reg; app now says it was accepted there, not here. When nothing could be accepted, the notice says why, in amber, instead of disappearing: no pending invitation for your address (and that if you accepted it before, you should already have access), a sign-in that could not be used, an expired session, a temporary problem, or no answer within 30 seconds.</>,
      <><strong>Changed</strong> &mdash; The Share dialog no longer tells an owner that personal Microsoft accounts are not supported when an invitation cannot be sent; the server never gives that reason for sending.</>,
      <><strong>Internal</strong> &mdash; New <code>src/lib/claimPendingInvitations.ts</code> (the claim, without its <code>emailVerified</code> check; one window event per answer, the new <code>spert:invite-claim-settled</code> for no rows or a refusal; never throws), <code>src/lib/invite-claim-event.ts</code> and <code>src/lib/claim-wording.ts</code>. <code>useInvitationLanding</code> has six states, files rows on <code>&apos;ganttapp&apos;</code>, needs the invitation key for every outcome and runs its 30-second timer from <code>claiming</code>. <code>InvitationBanner</code> keeps one notice element in every state, so each change is announced.</>,
      <><strong>Note</strong> &mdash; Tested in 3,015 automated tests in 149 files, all passing (2,959 before). The test that pinned the old check is inverted. Seven checks were each undone on their own to see their tests fail.</>,
    ],
  },
  {
    version: '0.36.1',
    date: 'November 29, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; Saving a shared cloud project no longer undoes a change made to its members or its history at the same moment. A save used to write the whole project back, so a member the owner had just removed came back, a member an invitation had just added was dropped, and an account id replaced when that account was deleted was written back into the project&apos;s history. A save now writes only what you changed, plus one line in the change log, in a transaction that starts again if the project changed on the server meanwhile. Members, owner, origin and creation date are never written by a save.</>,
      <><strong>Fixed</strong> &mdash; When a save of a new project failed partway, sending it again no longer re-creates that project, which dropped any member added in between and reset its change log.</>,
      <><strong>Fixed</strong> &mdash; A save that failed because you were offline is sent again by itself: after 2 seconds, then 4, 8 and 16, then every 30 seconds, and at once when the browser is back online. Your changes stay on screen and a later edit is sent with them, so nothing is lost while the page stays open; closing it while still offline loses unsent changes, as before.</>,
      <><strong>Changed</strong> &mdash; Editing a cloud project while offline now shows &ldquo;Cloud sync error: Service temporarily unavailable&rdquo; in Settings &rarr; Storage, a few seconds after the edit, and it clears once the change is saved. Before, an offline save could wait without a word until the connection came back. A save the security rules refuse is not retried on a timer; it goes again with your next change, as before.</>,
      <><strong>Internal</strong> &mdash; Phase 2 of a cloud save runs in one <code>runTransaction</code> with a <code>tx.update</code> limited to the save&apos;s own fields (<code>projectUpdateFields</code>); phase 1 reports the projects it created (<code>onNewProjectsCommitted</code>) so a failed phase 2 keeps them in the baseline. Transient save failures are retried on a timer and on <code>online</code>. Eight test fakes whose <code>runTransaction</code> did nothing now run a real one (<code>src/test/fakeRunTransaction.ts</code>); left as stubs, 99 existing tests failed. No Firestore rules change.</>,
      <><strong>Note</strong> &mdash; Tested in 2,959 automated tests in 147 files, all passing (2,945 before). Fourteen are new; each was seen to fail on version 0.36.0, apart from three controls, and each change was undone on its own to see its tests fail. Also checked once against the Firestore emulator with the production security rules, using test data only.</>,
    ],
  },
  {
    version: '0.36.0',
    date: 'November 27, 2026',
    items: [
      <><strong>Changed</strong> &mdash; The About page has a new layout, shared across the SPERT&reg; Suite: what GanttApp&trade; is, how it works, its guide, your data and storage, and the version and license. Its heading is &ldquo;About GanttApp&trade;&rdquo;. &ldquo;Your data and storage&rdquo; now says that chart colors, toggles and default legend labels are personal, while a legend label you edit on a project&apos;s chart is saved with that project, so everyone who shares it sees it. &ldquo;Version and license&rdquo; has a &ldquo;What&rsquo;s new&rdquo; link to the changelog.</>,
      <><strong>Changed</strong> &mdash; The &copy; year in the footer and on About is the current year.</>,
      <><strong>Fixed</strong> &mdash; Chart Settings no longer runs off the side of the window at 125 % and 150 % zoom: its display settings and toggles wrap onto a second line when the window is narrow.</>,
      <><strong>Fixed</strong> &mdash; On the Gantt Chart, Date Prepared and the copy button end at the chart&apos;s right edge, not at the far side of the page. A copied chart image keeps its size; in it, Prepared By and Date Prepared now sit at the chart&apos;s right edge, as on screen.</>,
      <><strong>Fixed</strong> &mdash; The Storage settings&apos; error and success messages are easier to read: the error lines are 8.35:1 in the light theme and 12.21:1 in the dark, where they were 4.12:1 and 4.30:1, and the success line is the frame&apos;s green, where it was 3.24:1.</>,
      <><strong>Internal</strong> &mdash; The SPERT&reg; frame&apos;s stylesheet is re-vendored at version 4 (md5 <code>7f8e40a37b008027e06123fe13e1b2f8</code>), which adds the About page&apos;s classes. <code>AboutTab.tsx</code> is rewritten on them and renders as <code>main</code>&apos;s next child after the heading row. New <code>copyrightYear.ts</code> gives the footer and About one &copy; year; new <code>.chart-display-settings</code> in <code>globals.css</code>.</>,
      <><strong>Note</strong> &mdash; Tested in 2,945 automated tests in 146 files, all passing (2,926 before); each new test was seen to fail with its change undone. Checked in Chrome on a production build: the suite&apos;s frame-check tool found no unregistered deviations on Projects, a first visit, the Gantt Chart, About and with classic scrollbars, nor over About in both themes, What&rsquo;s new from About, the Changelog, the 404 and the Gantt Chart with Chart Settings open at 125 % and 150 % zoom.</>,
    ],
  },
  {
    version: '0.35.0',
    date: 'November 26, 2026',
    items: [
      <><strong>Added</strong> &mdash; With no projects, the Projects tab shows a Welcome panel, as in the other SPERT&reg; apps: &ldquo;Welcome to GanttApp&trade;&rdquo;, two lines about the app, the Create New Project and Load Sample Project buttons, and a note on what the sample holds. The buttons do what the toolbar&apos;s New Project and Load Sample do. Before, the tab showed &ldquo;No projects yet.&rdquo;</>,
      <><strong>Added</strong> &mdash; The 404 page is inside the app&apos;s frame, with the header, the tabs and the footer: &ldquo;Page not found&rdquo;, &ldquo;There&apos;s no page at this address.&rdquo; and a link back to Projects.</>,
      <><strong>Added</strong> &mdash; If GanttApp itself fails to start or draw, it shows &ldquo;Something went wrong&rdquo; with a Reload button, in your light or dark theme. Before, the framework&apos;s &ldquo;Application error&rdquo; page showed, with no way to reload.</>,
      <><strong>Changed</strong> &mdash; Load Sample names the sample &ldquo;Sample: Mobile App Launch&rdquo;, then &ldquo;Sample: Mobile App Launch (2)&rdquo;, (3) and so on, the lowest number free; an archived project keeps its name, so the next sample skips it. Samples you already have keep their old names. A screen reader hears &lsquo;Added &ldquo;Sample: Mobile App Launch&rdquo; to your projects and opened it.&rsquo;, the same words as the other SPERT&reg; apps. It still opens the sample on the Gantt Chart tab.</>,
      <><strong>Fixed</strong> &mdash; On a wide window the Gantt chart&apos;s white card is as wide as the chart (1,168 pixels), where since version 0.34.0 it stretched across the page while the chart stayed 1,100 pixels wide.</>,
      <><strong>Fixed</strong> &mdash; The grey &ldquo;muted&rdquo; text (the empty-tab lines, the changelog&apos;s dates, About&apos;s storage note, Settings&apos; small print) is easier to read: 4.83:1 in the light theme and 6.82:1 in the dark, where it was 2.84:1 and 4.41:1. The invitation notice&apos;s red error line is too: 7.67:1 and 10.17:1, where it was 3.79:1 and 3.58:1.</>,
      <><strong>Fixed</strong> &mdash; The Chart Settings heading can be reached with the keyboard: it is a button inside the heading, opened and closed with Enter or Space, and a screen reader says whether it is open. It looks the same.</>,
      <><strong>Fixed</strong> &mdash; In the dark theme the page no longer shifts sideways between short and long pages. The page&apos;s own scrollbar was styled in the dark theme, which took 10 pixels from long pages only; the dark scrollbar now styles only GanttApp&apos;s own scrolling panels.</>,
      <><strong>Fixed</strong> &mdash; The header&apos;s favicon has the faint white ring the other SPERT&reg; apps draw.</>,
      <><strong>Internal</strong> &mdash; The SPERT&reg; frame&apos;s stylesheet is re-vendored at version 3 (md5 <code>b00d0759ec0a0a4d2db6ba10b16678f0</code>), which adds the Welcome panel&apos;s classes. New <code>ProjectsWelcome.tsx</code>, <code>CrashScreen.tsx</code>, <code>AppNotices.tsx</code>, <code>pages/404.tsx</code> and <code>tabLink.ts</code>. &ldquo;Show archived&rdquo; is the frame&apos;s filter row, 16 pixels below the heading row. <code>globals.css</code> scopes the dark scrollbar to <code>#__next</code> and drops its duplicate <code>scrollbar-gutter</code> rule.</>,
      <><strong>Note</strong> &mdash; Tested in 2,926 automated tests in 144 files, all passing (2,890 before); each new test was seen to fail with its change undone. Checked in Chrome on a production build: the suite&apos;s frame-check tool found no unregistered deviations on Projects, a first visit, the Gantt Chart and with classic scrollbars, nor over both Load Samples, every project archived, Releases, Settings, About, the Changelog and the 404. The Gantt Chart with Chart Settings open is 124 and 295 pixels too wide at 125 % and 150 % zoom, as in version 0.34.2; that is not changed here.</>,
    ],
  },
  {
    version: '0.34.2',
    date: 'November 23, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; On a wide window with scrollbars that are always shown (a Mac with a mouse attached, or Windows, in Chrome and Edge), GanttApp&apos;s header and page sat 7.5 pixels left of where the other SPERT&reg; apps put theirs. A width cap left over from the app&apos;s first skeleton made the page narrower than the window by one scrollbar&apos;s width. The cap is gone, and the header now sits where the other apps&apos; does. With scrollbars that appear only while scrolling, nothing moves. The page still never scrolls sideways: a wide Gantt chart is clipped as before.</>,
      <><strong>Internal</strong> &mdash; <code>styles/globals.css</code> drops <code>max-width: 100vw</code> from <code>html, body</code> and keeps <code>overflow-x: hidden</code>. The cap came with the create-next-app skeleton; nothing depended on it. New <code>page-width.test.ts</code> checks that <code>html</code> and <code>body</code> have no computed <code>max-width</code> and no width in viewport units, and that it can see such a cap when one is there.</>,
      <><strong>Note</strong> &mdash; Tested in 2,890 automated tests in 139 files, all passing (2,887 before). The new test was seen to fail with the old line put back. Checked in Chrome on a production build with scrollbars always shown: the header&apos;s left edge moved from 177 to 184.5 at 1,920 pixels and from 497 to 504.5 at 2,560, matching Forecaster, on short and long pages. At 1,024 pixels on the Gantt Chart with the sample project, the page did not scroll sideways. The suite&apos;s frame-check tool found no unregistered deviations.</>,
    ],
  },
  {
    version: '0.34.1',
    date: 'November 23, 2026',
    items: [
      <><strong>Changed</strong> &mdash; The Help Center link still underlines when you point at it, now drawn by the SPERT&reg; Suite&apos;s shared stylesheet, the same way in every SPERT&reg; app. Pressing Tab to it shows the frame&apos;s focus ring, as on every other control in the tab row; it no longer also underlines on keyboard focus.</>,
      <><strong>Internal</strong> &mdash; The frame&apos;s stylesheet, <code>styles/spert-frame.css</code>, is re-vendored at version 2, byte for byte from <code>spert-suite-docs</code>; its one new rule underlines <code>.sf-help</code> on hover. <code>Tabs.tsx</code> no longer sets the link&apos;s underline in JavaScript: its four hover and focus handlers are gone, and the link carries no inline style.</>,
      <><strong>Internal</strong> &mdash; &ldquo;No projects yet.&rdquo; and the &ldquo;All projects are archived&rdquo; line carry the frame&apos;s empty-collection hook, <code>data-sf=&quot;empty&quot;</code>, so the suite&apos;s frame-check measures a first visit. Their look and place are unchanged.</>,
      <><strong>Note</strong> &mdash; Tested in 2,887 automated tests in 138 files, all passing (2,883 before). The new tests cover the two empty panels, a shown project with no empty panel beside its grid, and the Help Center link with no handlers and no inline style after a hover or a focus. Each was seen to fail with its change undone. Checked with the suite&apos;s frame-check tool on a production build: no unregistered deviations on Projects, Projects on a first visit, and the Gantt Chart.</>,
    ],
  },
  {
    version: '0.34.0',
    date: 'November 23, 2026',
    items: [
      <><strong>Changed</strong> &mdash; GanttApp now uses the SPERT&reg; Suite&apos;s shared page frame. The top of the page is two compact rows, laid out as in the other SPERT&reg; apps. The first holds the GanttApp&trade; icon and title, the tagline, the theme button and the account button. The second holds the tabs: Projects, Releases and Gantt Chart on the left; Settings, About and Help Center on the right. The title is 24 pixels tall (it was 33.6) and keeps its teal gradient. The current tab is underlined in blue instead of filled.</>,
      <><strong>Changed</strong> &mdash; The icon and title are a link to the Projects tab. Click it to go back to your projects from any tab; Ctrl-click or Cmd-click opens GanttApp in a new browser tab.</>,
      <><strong>Changed</strong> &mdash; The page is wider. The content can now be up to 1,600 pixels wide, with 32-pixel margins (it was 1,200). On a 1,920-pixel-wide window the project tiles sit four to a row; at 1,280 and 1,440 they sit three to a row. Settings, About and the Changelog keep a narrower column, which is easier to read.</>,
      <><strong>Changed</strong> &mdash; Every screen has one heading in the same place: Projects, Settings, About This App or Changelog. On Releases and the Gantt Chart it is the selected project&apos;s name, or the tab&apos;s name when there is no project. The Releases tab&apos;s own &ldquo;Releases for&rdquo; picker and the Gantt Chart&apos;s project picker stay where they were; the chart&apos;s picker is still part of a copied chart image.</>,
      <><strong>Changed</strong> &mdash; The toolbar&apos;s buttons are all 36 pixels tall. They keep their colours and their order: Export All, Import, Load Sample and New Project.</>,
      <><strong>Changed</strong> &mdash; The notices share one style. The first-visit notice, the local-storage warning, the invitation and the cloud-loading notice sit under the tabs, across the content&apos;s full width, and their &ldquo;Got it&rdquo; buttons are smaller and outlined. The invitation is now full width too: it was a narrow card in the middle of the page.</>,
      <><strong>Changed</strong> &mdash; The theme button shows a drawn sun, moon or screen in grey, instead of a coloured emoji. Its name for screen readers (&ldquo;Theme: light&rdquo;, &ldquo;Theme: dark&rdquo; or &ldquo;Theme: system&rdquo;) and the order it cycles in are unchanged.</>,
      <><strong>Changed</strong> &mdash; The dark theme&apos;s page is a slightly deeper navy, the shade every SPERT&reg; app uses. Every text colour on it gains a little contrast; the title&apos;s dark gradient now measures at least 3.24:1 (it was 3.12:1).</>,
      <><strong>Changed</strong> &mdash; The footer runs the full width of the window, above a thin line. Its links are the frame&apos;s blue: 5.25:1 on the white page, 6.72:1 on the dark one. Its wording and links are unchanged, and Version still opens the Changelog.</>,
      <><strong>Changed</strong> &mdash; A &ldquo;Skip to main content&rdquo; link appears at the top left when you first press Tab. It moves keyboard focus straight past the header and tabs.</>,
      <><strong>Changed</strong> &mdash; While your data loads, the header, tabs and footer show at once, and only the content area says &ldquo;Loading...&rdquo;. On Projects the four toolbar buttons are already in place, greyed out until the data arrives. Before, the whole page said &ldquo;Loading...&rdquo; on its own.</>,
      <><strong>Changed</strong> &mdash; The trademark sign after the title is now the &trade; symbol, in a readable grey (4.84:1 on white). It was the letters &ldquo;TM&rdquo; in a pale grey that measured 1.91:1. Screen readers now read the link as &ldquo;GanttApp&trade;&rdquo;. Nothing about how projects are stored has changed.</>,
      <><strong>Internal</strong> &mdash; The frame is the SPERT&reg; Suite&apos;s shared stylesheet, <code>styles/spert-frame.css</code>, copied byte for byte from <code>spert-suite-docs</code> and never edited here. It is imported once, last, in <code>pages/_app.tsx</code>, so the frame&apos;s button size wins over <code>.pt-btn</code>. New components: <code>AppHeader</code>, <code>AppFooter</code>, <code>HeadingRow</code>, <code>ThemeButton</code>, <code>ProjectsToolbar</code> (moved out of <code>ProjectsTab.tsx</code>) and the pure <code>screenHeading()</code>. The heading row of every tab but Projects sits outside the tab&apos;s error boundary, so a view that fails keeps its heading.</>,
      <><strong>Internal</strong> &mdash; Retired, because the frame replaces them: <code>TITLE_GRADIENT</code> and the <code>.hdr26-title</code> fallbacks (the title is the frame&apos;s <code>.sf-grad</code>, with the same two ramps in <code>--app-grad-light</code> and <code>--app-grad-dark</code>); <code>FOOTER_LINK</code>, <code>CHIP_MUTED</code> and <code>CHIP_LINK</code>; the <code>.storage-status-chip</code> focus ring; <code>.app-main::after</code>; and the tile grid&apos;s container queries. The dark ground <code>#101828</code> replaces <code>#1a1a2e</code> in <code>theme.ts</code> <code>background</code>, <code>globals.css</code> <code>--bg</code> and the Projects tab palette&apos;s <code>bg</code>; <code>buttonBg</code> keeps <code>#1a1a2e</code>, because it never sits on the page.</>,
      <><strong>Note</strong> &mdash; Tested in 2,882 automated tests in 138 files, all passing (2,834 in 130 before). Eight test files are new: the stylesheet&apos;s md5 and import; the tab rows; the real page on every screen, including a failing view and the loading state; the brand link; the theme icons; the four notices; the screen headings; and the dark ground. The footer and account-button colour tests were rewritten onto the frame&apos;s colours, and the title-gradient tests re-pinned to the new ground. Each new test was seen to fail with its fix undone, and to pass again once the file was put back and matched to its saved copy by hash.</>,
      <><strong>Note</strong> &mdash; Checked in Chrome with the suite&apos;s frame-check tool on a production build: 0 deviations on Projects and the Gantt Chart, at 1,280, 1,440 and 1,920 pixels, in both themes, with more contrast, and at 125% and 150% zoom; and 0 on Releases, Settings, About, the Changelog, the Gantt Chart with Chart Settings open, and Projects with the notices showing.</>,
    ],
  },
  {
    version: '0.33.2',
    date: 'November 23, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; The footer&apos;s links are readable in the dark theme. Version, SPERT&reg; Suite, Terms of Service, Privacy Policy and License were the same blue in both themes, which measured 3.75:1 against the dark page, below the 4.5:1 bar for text. In the dark theme they are now a lighter blue, at 6.47:1. In the light theme they are unchanged, at 4.55:1.</>,
      <><strong>Fixed</strong> &mdash; &ldquo;Local only&rdquo; is readable in the light theme. The grey words on the account button at the top right measured 2.54:1 on the white page. They are now a darker grey, at 4.84:1. The lock beside them, which is the only sign of local storage when you are signed in, is drawn in the same grey, so it now meets the 3:1 bar for icons. In the dark theme both keep their colour, at 6.72:1.</>,
      <><strong>Fixed</strong> &mdash; &ldquo;Sign in&rdquo; on the same button is readable in the dark theme. It measured 3.75:1 and is now 6.47:1, in the same lighter blue as the footer. In the light theme it is unchanged, at 4.55:1.</>,
      <><strong>Fixed</strong> &mdash; The account button shows where keyboard focus is. Moving to it with the Tab key now draws a blue ring around it, 2 pixels wide and 2 pixels out from its edge, in a lighter blue in the dark theme. Before, nothing showed. Clicking it with the mouse draws no ring.</>,
      <><strong>Fixed</strong> &mdash; Screen readers name the theme button. It was announced by its picture, as &ldquo;sun&rdquo;, &ldquo;crescent moon&rdquo; or &ldquo;desktop computer&rdquo;. It is now announced as &ldquo;Theme: light&rdquo;, &ldquo;Theme: dark&rdquo; or &ldquo;Theme: system&rdquo;. It looks and works as before, and the picture is hidden from screen readers. Nothing about how projects are stored has changed.</>,
      <><strong>Internal</strong> &mdash; The footer&apos;s link colour is <code>FOOTER_LINK</code> in <code>pages/index.tsx</code>, chosen by the resolved theme. The account button&apos;s colours are <code>CHIP_MUTED</code> and <code>CHIP_LINK</code> in <code>StorageStatusChip.tsx</code>. The button is transparent, so its ground is the page: <code>#ffffff</code> and <code>#1a1a2e</code> in <code>theme.ts</code>.</>,
      <><strong>Internal</strong> &mdash; The focus ring is the <code>storage-status-chip</code> class in <code>styles/globals.css</code>, on <code>:focus-visible</code> only. It uses the SPERT&reg; Suite frame&apos;s focus colours, <code>#2563eb</code> and <code>#60a5fa</code>. The button used to set <code>outline: none</code> as an inline style, which beats any stylesheet rule, so that line is gone. All three forms of the button carry the class: signed out, signed in with local storage, and signed in with cloud storage. The button has no hover background, so it has no hover colours to check.</>,
      <><strong>Note</strong> &mdash; Tested in 2,834 automated tests in 130 files, 15 of them new, in two files. <code>frame26-stage0.page.test.tsx</code> (2 tests) renders the whole page, switches the theme with its own button from System to Light to Dark and back to System, and checks after each switch that the five footer controls take that theme&apos;s colour, at 4.5:1 or more against <code>theme.ts</code>&apos;s background, and that the theme button is named &ldquo;Theme: &lt;mode&gt;&rdquo; with its picture hidden. <code>StorageStatusChip.frame26.test.tsx</code> (13 tests) checks the colours of &ldquo;Local only&rdquo;, &ldquo;Sign in&rdquo; and the lock in both themes and their contrast, that the cloud icon is unchanged, that all three forms of the button carry the focus-ring class and set no inline outline, and that <code>globals.css</code> has the ring&apos;s rules.</>,
      <><strong>Note</strong> &mdash; Each fix was undone on its own, and its check was seen to fail with the expected message while every other check passed: the footer&apos;s old dark blue; the old grey for &ldquo;Local only&rdquo;; the old blue for &ldquo;Sign in&rdquo;; the theme button&apos;s label removed; the inline <code>outline: none</code> put back; the ring&apos;s rule removed; and the lock&apos;s old grey. Each file was put back and matched to its saved copy by hash.</>,
      <><strong>Note</strong> &mdash; Checked in Chrome at 1,280 by 900 pixels against the previous version, in both themes. The footer, &ldquo;Local only&rdquo;, &ldquo;Sign in&rdquo; and the lock measured the values above. Pressing Tab to the account button drew a solid 2-pixel ring in #2563eb (light) and #60a5fa (dark); a mouse click drew none, and closing the dialog with Escape returned focus to the button with its ring showing. The theme button&apos;s accessible name read &ldquo;Theme: light&rdquo;, from its label.</>,
    ],
  },
  {
    version: '0.33.1',
    date: 'November 21, 2026',
    items: [
      <><strong>Changed</strong> &mdash; The name at the top of the page, GanttApp&trade;, is now drawn in GanttApp&apos;s own teal, the colour of its icon, as a gradient from a lighter teal on the left to a deeper teal on the right. It was a blue gradient. Its size, weight and place are unchanged, and so is the small &trade; beside it. Nothing about how projects are stored has changed.</>,
      <><strong>Changed</strong> &mdash; It now meets the contrast bar in both themes. At every point along the gradient, the title has at least 3:1 contrast against the page behind it: 3.02:1 at its weakest on the light theme&apos;s white page, and 3.12:1 on the dark theme&apos;s page. The old blue fell below that, at 2.99:1 on white and 2.47:1 on the dark page. The title is large, bold text (33.6 pixels), and 3:1 is the bar WCAG sets for large text.</>,
      <><strong>Changed</strong> &mdash; It prints. Browsers leave out background graphics when printing unless you turn them on, and a gradient title is drawn as one, so the old title printed as a blank space. In print, the title is now solid dark grey, in both themes.</>,
      <><strong>Changed</strong> &mdash; It follows a &ldquo;more contrast&rdquo; setting. If your system asks apps for more contrast (on a Mac, &ldquo;Increase contrast&rdquo; in the Accessibility settings), the title is drawn as solid text in the theme&apos;s own text colour: dark grey in the light theme and near-white in the dark theme. The &trade; keeps its own light grey either way.</>,
      <><strong>Internal</strong> &mdash; A known limitation in print. If you print in the dark theme with &ldquo;Background graphics&rdquo; turned on, the page prints dark, and the solid dark-grey title on it measures 1.35:1, which is hard to read. The old blue title measured 2.47:1 there. This was accepted rather than changing how the page prints. With background graphics off, the browser&apos;s default, the title prints dark on white in both themes.</>,
      <><strong>Internal</strong> &mdash; How the gradient is set. The title&apos;s gradient is chosen by theme and set as <code>backgroundImage</code>, never through the <code>background</code> shorthand. React re-applies only the style values that change, and setting the shorthand resets how the background is clipped, so a theme-chosen shorthand would turn the title into a solid bar the first time the theme was switched. The two gradients are whole strings in one object, <code>TITLE_GRADIENT</code> in <code>pages/index.tsx</code>.</>,
      <><strong>Internal</strong> &mdash; How the fallbacks are set. They are two rules for the title&apos;s class, <code>hdr26-title</code>, in <code>styles/globals.css</code>, marked <code>!important</code> because the gradient is an inline style. The more-contrast rule reads the theme&apos;s text colour from a CSS variable that the title sets, so it switches together with the gradient. The print rule comes second, so it wins on a system set to more contrast, which also prints.</>,
      <><strong>Note</strong> &mdash; Tested in 2,819 automated tests in 128 files, 15 of them new, in two files. <code>title-gradient.test.ts</code> (14 tests) reads the two gradients from the page&apos;s source and checks their end colours, and that each keeps at least 3:1 at all 41 points sampled along it, in two colour spaces, on the page background. It also checks that those backgrounds are still <code>#ffffff</code> and <code>#1a1a2e</code> in <code>theme.ts</code>, that the title sets its gradient as <code>backgroundImage</code> and never through the shorthand, that both fallbacks are present and in that order, and that the &trade; keeps its colour. <code>title-gradient.page.test.tsx</code> (1 test) renders the whole page, switches the theme with its own button from System to Light to Dark and back to System, and checks after each switch that the title is still clipped to its text, in that theme&apos;s gradient.</>,
      <><strong>Note</strong> &mdash; Each check was seen to fail on purpose, one change at a time, while every other test passed. The changes were: the old blue put back in the light theme, and in the dark theme; the dark page background changed by one step; the gradient written with the <code>background</code> shorthand; the more-contrast rule removed, and separately pointed at another class; and the print rule moved above the more-contrast rule. With the shorthand, both new files failed, and the page test failed the way the bug would show: after the switch to dark, the title was no longer clipped to its text.</>,
      <><strong>Note</strong> &mdash; Checked in Chrome against the previous version, without a &ldquo;more contrast&rdquo; preference. In both themes, at 1,024 and 800 pixels wide, the title has the same text, weight, width and &trade; position, and is drawn in the new gradient on the expected background. Switching the theme without reloading, both with the theme button and by changing the system&apos;s light or dark setting, gave the right gradient each time, and the browser console showed nothing new. With more contrast requested, the title was solid #333 (12.63:1) in the light theme and #e2e8f0 (13.83:1) in the dark theme. Printed to PDF, the title was solid #333 in both themes, with background graphics off and on; the previous version printed it blank with them off.</>,
    ],
  },
  {
    version: '0.33.0',
    date: 'November 16, 2026',
    items: [
      <><strong>Added</strong> &mdash; A Help Center link at the end of the tab bar opens the SPERT&reg; Suite Help Center, with the GanttApp guide, in a new tab.</>,
      <><strong>Added</strong> &mdash; The link sits at the right-hand end of the tab bar, after About. It opens GanttApp&apos;s page in the SPERT&reg; Suite Help Center, https://spertsuite.com/help/ganttapp, in a new browser tab, and GanttApp stays open in the tab you were using. That page lists the GanttApp guide, points back to the About tab, and says how to get help. The Quick Reference Guide is still on the About tab, as before.</>,
      <><strong>Added</strong> &mdash; It is a link, not a sixth tab. The five tabs (Projects, Releases, Gantt Chart, Settings, About) are unchanged. The link is smaller grey text with a small &#8599; arrow, apart from the tabs at the far end of the bar, and it is underlined when you point at it or move to it with the keyboard. It never takes the blue fill of the active tab, and it stays in the same place whichever tab is open. The left and right arrow keys still move through the five tabs only. Pressing Tab moves through the five tabs and then to the link.</>,
      <><strong>Added</strong> &mdash; Screen readers announce it as &ldquo;Help Center (opens in a new tab)&rdquo;. The arrow is hidden from them, and the words &ldquo;(opens in a new tab)&rdquo; are read aloud but not shown. The link opens with <code>rel=&quot;noopener noreferrer&quot;</code>, so the Help Center page gets no hold on the GanttApp tab and is not told which page you came from.</>,
      <><strong>Security</strong> &mdash; The app now runs on Next.js 16.4.6 (was 16.4.1). This part is a security update: nothing changes in how the app looks or works because of it, and nothing about how projects are stored has changed. Version 16.4.1 is covered by a published security advisory, GHSA-mfr8-8qww-v76h (moderate), about information disclosure when a <code>&apos;use cache&apos;</code> function is called through <code>unstable_cache()</code>. It affects Next.js 16.3.0 to 16.4.4. The app uses neither, but Next.js 16.4.1 now refuses to build it.</>,
      <><strong>Security</strong> &mdash; Only Next.js itself moved: <code>next</code>, <code>@next/env</code> and the eight platform builds of its compiler, each from 16.4.1 to 16.4.6. No other installed library changed. The security audit lists 26 issues, down from 27, with this advisory cleared.</>,
      <><strong>Security</strong> &mdash; Taken inside the usual 60-day waiting period for new versions: 16.4.6 was published on 2026-11-09. William approved it for this release.</>,
      <><strong>Note</strong> &mdash; Tested in 2,804 automated tests in 126 files, 13 of them new, in <code>Tabs.help-center.test.tsx</code>. They check the exact address, the new tab, the name a screen reader reads, and that the link comes directly after About as the bar&apos;s last item, with each tab active in turn. They also check that the link is not a tab: the bar holds exactly five buttons, the five tabs in order. The older tab test reads the first five buttons and never counts them, so it could not see a sixth. One new test checks that the arrow keys step through exactly the five tabs, in order. Nothing checked that before.</>,
      <><strong>Note</strong> &mdash; Each new test was seen to fail on purpose. The changes tried were: a wrong address; the new-tab setting removed; <code>noreferrer</code> removed; the screen-reader words removed; the screen-reader words made visible; the arrow not hidden from screen readers; the link moved to the other side of the tabs; the link turned into a sixth tab, both instead of the link and beside it; a sixth tab added to the arrow-key order; and two tabs swapped in that order. Each one turned the new tests red, and none of the older tab tests failed.</>,
      <><strong>Note</strong> &mdash; Checked in a browser, in the light and dark themes, with each tab active in turn. The link&apos;s text contrast measured 5.74:1 on the light background and 7.56:1 on the dark one, above the 4.5:1 that WCAG AA asks for. The browser used for this does not let an automated click open a new tab, so the new tab itself was not seen there.</>,
      <><strong>Note</strong> &mdash; A note for whoever adds a guide: a comment at the top of the new test file, <code>static-assets.test.ts</code> and <code>AboutTab.test.tsx</code> says to add any new guide in <code>public/</code> to the Help Center&apos;s guide list as well.</>,
    ],
  },
  {
    version: '0.32.8',
    date: 'November 16, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; Clearer messages when sharing a project. This affects sharing a project in cloud mode. Nothing about how projects are stored has changed.</>,
      <><strong>Fixed</strong> &mdash; A resend or revoke that worked is no longer reported as failed. After you resend or revoke an invitation, the Share dialog reloads its list of pending invitations. If that reload failed, the dialog said &ldquo;Failed to resend invitation.&rdquo; or &ldquo;Failed to revoke invitation.&rdquo;, although the resend or revoke had gone through. It now says &ldquo;Invitation resent, but the list below could not be updated. Close and reopen this dialog to see the latest.&rdquo;, or &ldquo;Invitation revoked, &hellip;&rdquo; for a revoke.</>,
      <><strong>Fixed</strong> &mdash; More than 25 addresses at once are caught before anything is sent. The server accepts at most 25 addresses in one send. With more, the dialog used to send them anyway and pass on the server&apos;s reply, which was written for developers: &ldquo;Failed to send invitations. emails must be a non-empty array of at most 25 entries.&rdquo; Now it sends nothing, keeps what you typed, and says, for example, &ldquo;You can invite at most 25 people at a time. Remove 3 addresses and try again.&rdquo; An address entered twice counts once.</>,
      <><strong>Fixed</strong> &mdash; Messages passed on from the server no longer end with a number in brackets. Since version 0.32.7, they ended with the server&apos;s status code, such as &ldquo; [400]&rdquo; or &ldquo; [500]&rdquo;. It is now left off.</>,
      <><strong>Note</strong> &mdash; Tested in 2,791 automated tests in 125 files, 12 of them new. Against the previous version, 6 of the new tests fail; the other 6 check things that already worked and must keep working, such as sending exactly 25 addresses.</>,
      <><strong>Note</strong> &mdash; One new test passes a request through Firebase&apos;s own code, with only the network replaced, and checks that the message it produces ends with the status code. If a later Firebase version changes that format, this test fails.</>,
      <><strong>Note</strong> &mdash; Each change was broken on purpose, one way at a time, and each time the tests written for it failed: never removing the status code; removing it from errors that do not come from the server; reporting a failed reload as a failed resend or revoke; treating a resend as done before the server answered; refusing exactly 25 addresses; and dropping the 25-address check.</>,
      <><strong>Note</strong> &mdash; Not tried in a browser or against the live server: the Share dialog needs a signed-in cloud account.</>,
    ],
  },
  {
    version: '0.32.7',
    date: 'November 14, 2026',
    items: [
      <><strong>Changed</strong> &mdash; Firebase 12.19.0. Apart from one detail in an error message, described below, nothing changes in how the app looks or works, and nothing about how projects are stored has changed.</>,
      <><strong>Changed</strong> &mdash; The app now uses Firebase 12.19.0 (was 12.12.1), the library behind sign-in and cloud storage. The parts of it that the app uses are now: Firestore, the database, 4.17.2 (was 4.14.0); Authentication 1.13.6 (was 1.13.0); Cloud Functions 0.14.0 (was 0.13.3); and Firebase&apos;s core 0.16.2 (was 0.14.11).</>,
      <><strong>Security</strong> &mdash; It also includes re2js 2.8.7, a library that Firebase&apos;s database code now uses, at a version that fixes a published security advisory. Firebase 12.19.0 on its own would have brought in re2js 2.8.6, which the advisory covers.</>,
      <><strong>Changed</strong> &mdash; The one detail: when the Share dialog cannot match an invitation error to one of its own messages, it shows a general message followed by the reason Firebase gives. That reason now ends with a number in brackets, the server&apos;s status code, for example &ldquo;[500]&rdquo;.</>,
      <><strong>Changed</strong> &mdash; The app&apos;s JavaScript files are larger: 1,753,102 bytes in all, up from 1,541,548, an increase of about 207 KB. All of the increase is in the file that holds Firebase.</>,
      <><strong>Note</strong> &mdash; Tested in 2,779 automated tests in 125 files, none changed. The type check and the code check report the same results as before. The production build lists the same pages as before, with no warnings.</>,
      <><strong>Note</strong> &mdash; In Chrome 154 on a Mac, headless, against the app&apos;s production build in local mode, the same script ran before and after the update: the sample project and all five tabs; a new project with a release whose late finish date was changed on the chart; deleting the release and the project; a snapshot; the System theme following the browser&apos;s dark and light preference; and a reload. All 37 checks passed both times, with no console messages, no page errors and no failed requests. Of the ten full-page screenshots, eight were the same byte for byte; the other two differed in 6 pixels each at the rounded ends of the header&apos;s Local only &middot; Sign in button, the same pixels that also differed between two runs of version 0.32.4.</>,
      <><strong>Note</strong> &mdash; Cloud mode was tested in the same browser against local copies of Firebase&apos;s sign-in service and database (Firebase&apos;s own emulators, running on this computer with the production security rules), 30 times on the previous version and 30 times on this one. Each run signed in as a test user, loaded the sample project and switched storage to Cloud in Settings, which uploaded it. It changed a release&apos;s late finish date on the chart, renamed a release on the chart, saved a snapshot and deleted a release through its confirmation dialog, reading the database after each change to check that it had arrived. It reloaded the page and checked the plan on screen against the database. A second browser, signed in as the same user, renamed a release, and the first browser showed the new name without reloading. It then signed out from the account button: the app went back to local mode and the cloud project left the screen.</>,
      <><strong>Note</strong> &mdash; All 30 runs on the previous version passed every check. On this version, 29 of 30 passed. In the one that failed, sign-in succeeded, but the database refused the account&apos;s requests from the first one, so the project was never uploaded, and the run did not recover. It did not happen again in 20 further runs on each version that recorded the sign-in in detail: in all 40, every request that opened a connection to the database carried the account&apos;s credentials. Its cause is not known.</>,
      <><strong>Note</strong> &mdash; In every run that passed, neither browser showed a console message or a page error, apart from the database&apos;s own detailed log, which was turned on for the 40 detailed runs. In all 60 runs, every request the page made stayed on this computer, apart from one deliberate test request, which was blocked.</>,
      <><strong>Note</strong> &mdash; Not tried: signing in with a real Google or Microsoft account, Firebase&apos;s live servers, sending invitations (they need the live server), Firefox, Safari, Windows and real phones.</>,
    ],
  },
  {
    version: '0.32.6',
    date: 'November 14, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; Invitation errors show their own message. This affects sharing a project in cloud mode. Nothing about how projects are stored has changed.</>,
      <><strong>Fixed</strong> &mdash; When the server turns down an invitation, the Share dialog now says why. For example, after the daily limit of 25 invitations it says &ldquo;You&apos;ve reached today&apos;s invitation limit (25). Try again tomorrow.&rdquo; Before, every such error showed a generic message instead: &ldquo;Failed to send invitations.&rdquo;, &ldquo;Failed to resend invitation.&rdquo; or &ldquo;Failed to revoke invitation.&rdquo;, followed by the server&apos;s own text.</>,
      <><strong>Fixed</strong> &mdash; Sending: the daily limit, sharing a project you do not own, an email address that could not be verified (such as a Microsoft personal account), a project that cannot be found, and being signed out each have their own message.</>,
      <><strong>Fixed</strong> &mdash; Resending and revoking: the limit of 5 resends per invitation, an invitation that can no longer be resent or revoked, an invitation that only the person who sent it can change, and an invitation that cannot be found each have their own message.</>,
      <><strong>Fixed</strong> &mdash; These messages were added in version 18.0.0 but never appeared. Firebase names these errors with a &ldquo;functions/&rdquo; prefix, as in &ldquo;functions/resource-exhausted&rdquo;, and the app looked for the names without it.</>,
      <><strong>Changed</strong> &mdash; If reloading the list of pending invitations fails just after a resend or revoke, the dialog no longer reports it as the server refusing the resend or revoke (for example &ldquo;Only the original inviter can resend this invitation.&rdquo;). It shows the generic message with the reason, which still begins &ldquo;Failed to resend invitation.&rdquo; or &ldquo;Failed to revoke invitation.&rdquo; even though the resend or revoke went through.</>,
      <><strong>Note</strong> &mdash; Tested in 2,779 automated tests in 125 files. The tests of these messages now build their errors with Firebase&apos;s own error classes, the ones the app receives, instead of hand-made copies. Against the previous version, 16 tests fail: 15 of the message tests, and a new test of the Share dialog that has a resend turned down for its limit and checks that the dialog shows the resend-limit message. All of them pass now.</>,
      <><strong>Note</strong> &mdash; The fix was checked by breaking it one way at a time. Putting the resend limit&apos;s error name back without the prefix makes three tests fail, including the resend-limit test. Letting names without the prefix match again makes the two tests fail that cover the list-reload case above. Writing an error name without the prefix also fails the type check.</>,
      <><strong>Note</strong> &mdash; Not tried against the live server: these errors need a signed-in cloud account and the server&apos;s own limits, so the dialog was not opened in a browser.</>,
    ],
  },
  {
    version: '0.32.5',
    date: 'November 14, 2026',
    items: [
      <><strong>Changed</strong> &mdash; React 19.3.0. Nothing changes in how the app looks or works, and nothing about how projects are stored has changed. This is a routine update: it fixes no security advisory.</>,
      <><strong>Changed</strong> &mdash; The app now runs on React 19.3.0 (was 19.2.5), with React DOM 19.3.0 (was 19.2.5). React&apos;s scheduler, which comes with React DOM, is now 0.28.0 (was 0.27.0).</>,
      <><strong>Changed</strong> &mdash; The testing libraries were updated to match: React Testing Library 16.3.3 (was 16.3.2), DOM Testing Library 10.4.2 (was 10.4.1), and React&apos;s type definitions 19.3.0 (were 19.2.14 for React and 19.2.3 for React DOM).</>,
      <><strong>Changed</strong> &mdash; ESLint, which checks the code, is now 9.39.5 (was 9.39.4), along with three small packages it uses.</>,
      <><strong>Note</strong> &mdash; Tested in 2,773 automated tests in 125 files, none changed. The type check and the code check report the same results as before.</>,
      <><strong>Note</strong> &mdash; The production build lists the same pages as before, with no warnings.</>,
      <><strong>Note</strong> &mdash; Tested in Chrome 154 on a Mac, headless, against the app&apos;s production build in local mode, with the same script before and after the update. It loaded the sample project and opened each of the five tabs. It created a project in the New Project dialog, added a release to it, and changed the release&apos;s late finish date on the chart. It deleted the release, then the project, through their confirmation dialogs. It saved a snapshot, viewed it, and went back to the current plan. It set the theme to System and had the browser report a dark, then a light, then a dark system preference; the app&apos;s theme followed each time. It then reloaded the page: the sample project, the snapshot and the System setting were all still there. All 37 checks passed both times. The browser reported no console messages of any kind and no page errors, and no request failed.</>,
      <><strong>Note</strong> &mdash; Full-page screenshots of each tab were taken at 1280 pixels wide in the light and the dark theme, with the version number left unchanged. The five light-theme screenshots and two of the dark ones were the same, byte for byte, before and after the update. The other three dark ones differed in 6 pixels each, by one step in one colour, at the rounded ends of the header&apos;s Local only &middot; Sign in button. The same 6 pixels also differ between two runs of the app before the update.</>,
      <><strong>Note</strong> &mdash; The development server was started before and after the update, and the page loaded with the same console messages both times.</>,
      <><strong>Note</strong> &mdash; Firefox, Safari, Windows, real phones and cloud mode were not tried.</>,
    ],
  },
  {
    version: '0.32.4',
    date: 'November 14, 2026',
    items: [
      <><strong>Changed</strong> &mdash; Development tooling only. Nothing changes in how the app looks or works, and nothing about how projects are stored has changed.</>,
      <><strong>Changed</strong> &mdash; The Firebase command-line tools were removed from the development dependencies. Nothing in this project ran them. This removes 562 packages from the development install.</>,
      <><strong>Changed</strong> &mdash; Several development-only packages were updated to versions with fixes: brace-expansion, browserslist, undici, fast-uri and js-yaml.</>,
      <><strong>Changed</strong> &mdash; With browserslist, the browser-support data that Next.js reads when it builds the app (caniuse-lite) was updated too. Built from the same app code, the app&apos;s JavaScript files came out 676 bytes smaller in total.</>,
      <><strong>Changed</strong> &mdash; Next.js&apos;s development server no longer writes its own instructions file for AI coding tools (AGENTS.md) into the project folder when such a tool runs it.</>,
      <><strong>Note</strong> &mdash; Tested in 2,773 automated tests in 125 files, none changed.</>,
      <><strong>Note</strong> &mdash; The production build lists the same pages as before, with no warnings.</>,
      <><strong>Note</strong> &mdash; Tested in Chrome 154 on a Mac, headless, against the app&apos;s production build in local mode, before and after the update: the sample project was loaded, each of the five tabs was opened, and a full-page screenshot of each was taken at 1280 pixels wide in the light theme. The chart showed the same five release bars both times. With the version number left unchanged, the five screenshots were the same, byte for byte. The browser reported no errors or warnings, and no request failed.</>,
      <><strong>Note</strong> &mdash; The development server was run under an AI coding tool before and after the new setting. Before, it created AGENTS.md; after, it did not. An AGENTS.md without Next.js&apos;s own section was left byte for byte as it was. From one that had Next.js&apos;s section, it removed that section and left the rest as it was.</>,
      <><strong>Note</strong> &mdash; Firefox, Safari, Windows, real phones, the dark theme and cloud mode were not tried.</>,
    ],
  },
  {
    version: '0.32.3',
    date: 'November 14, 2026',
    items: [
      <><strong>Security</strong> &mdash; Next.js 16.4.1, and fixed versions of the libraries that come with it. This is a security update. Nothing changes in how the app looks or works, and nothing about how projects are stored has changed.</>,
      <><strong>Security</strong> &mdash; The app now runs on Next.js 16.4.1 (was 16.2.11). The new version fixes security advisories published against the version the app used.</>,
      <><strong>Security</strong> &mdash; The image library sharp, which Next.js installs alongside it, is now 0.35.5 (was 0.35.3). It too fixes published security advisories. The app itself does not use sharp.</>,
      <><strong>Security</strong> &mdash; Three smaller libraries that Next.js uses when it builds the app were updated to versions with fixes: nanoid 3.3.19 (was 3.3.16), source-map-js 1.2.2 (was 1.2.1) and baseline-browser-mapping 2.11.23 (was 2.10.38).</>,
      <><strong>Note</strong> &mdash; Tested in 2,773 automated tests in 125 files, none changed.</>,
      <><strong>Note</strong> &mdash; The production build lists the same pages as before, with no warnings. The files it produces for the browser come to 1,512 KB, against 2,119 KB before.</>,
      <><strong>Note</strong> &mdash; Tested in Chrome 154 on a Mac, headless, against the app&apos;s production build in local mode, before and after the update: the sample project was loaded, each of the five tabs was opened, and a full-page screenshot of each was taken at 1280 pixels wide in the light theme. The chart showed the same five release bars both times. With the version number left unchanged, the five screenshots were the same, byte for byte, before and after the update. The browser reported no errors or warnings, and no request failed.</>,
      <><strong>Note</strong> &mdash; The development server was also started before and after the update, and the page loaded both times. Under Next.js 16.4.1 the browser console shows one new warning there, from Next.js&apos;s own development tools; the production build does not show it.</>,
      <><strong>Note</strong> &mdash; Firefox, Safari, Windows, real phones, the dark theme and cloud mode were not tried.</>,
    ],
  },
  {
    version: '0.32.2',
    date: 'November 12, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; The New Project and Create buttons keep their blue, and buttons and fields use the page&apos;s font. Nothing about how projects are stored has changed.</>,
      <><strong>Fixed</strong> &mdash; The New Project button, and the Create button in the New Project dialog, keep their blue when you point at them. Since version 0.32.0, in the light theme they turned light grey (#f5f5f5) under the pointer, behind white text that was hard to read; in the dark theme they turned dark grey (#2d3748). They now turn a darker blue. The Load Sample and Cancel buttons still turn grey under the pointer, and a greyed-out Export All still does not change.</>,
      <><strong>Fixed</strong> &mdash; Buttons and fields across the app now use the same font as the rest of the page. Before, most of them used the browser&apos;s own font for controls: in Chrome on a Mac, Arial, and a fixed-width font for date fields. That included the tabs, the notices&apos; Got it buttons, the Releases tab&apos;s form and status buttons, the Chart Settings controls, and the Settings tab&apos;s fields and work-week buttons. Only the typeface has changed: every font size and weight is as before. Buttons are at most 5 pixels wider or narrower than before. In a window 375 pixels wide, the five legend-label fields on the Settings tab are 16 pixels wider.</>,
      <><strong>Note</strong> &mdash; Tested in 2,773 automated tests in 125 files. A new test reads the app&apos;s two stylesheets. It checks that the primary button&apos;s hover rule wins over the general button hover rule, deciding between them as the browser does (by importance, specificity and order), and that buttons, fields, drop-down lists and text areas take the page&apos;s font family. It was checked by breaking each fix in eight ways, one at a time, and confirming that the test then fails: putting back the old hover rule, making the general hover rule more specific, moving the primary rule above it, marking the general rule important, deleting the font rule, narrowing it to buttons alone, adding a later rule giving date fields a fixed-width font, and setting the whole font instead of the family.</>,
      <><strong>Note</strong> &mdash; Tested in Chrome 154 on a Mac, headless, against the app&apos;s development build in local mode, before and after the change. Under a real pointer, the New Project and Create buttons were light grey (#f5f5f5) in the light theme and dark grey (#2d3748) in the dark theme before the change, and blue (#005bc4) in both themes after it, with a border of the same blue. At rest they are unchanged.</>,
      <><strong>Note</strong> &mdash; Every visible button and field was read on all five tabs with the sample project loaded, and again with the project dialog, a release&apos;s edit form, the chart&apos;s date editor and Chart Settings open. This was done at 1280 pixels wide in both themes and at 375 pixels wide in the light theme: 840 readings in all. Before the change, 732 of them were Arial and 30 a fixed-width font. After it, all 840 were the page&apos;s system font. No control&apos;s text overflows its box that did not already, and no control has moved past the edge of the window.</>,
      <><strong>Note</strong> &mdash; At 375 pixels the page was already wider than the window before this change: the Settings and About tabs, and the right-hand parts of the Releases, Gantt Chart and Settings tabs, are cut off at the right edge. This change does not fix that.</>,
      <><strong>Note</strong> &mdash; Firefox, Safari, Windows, real phones and cloud mode were not tried.</>,
    ],
  },
  {
    version: '0.32.1',
    date: 'November 9, 2026',
    items: [
      <><strong>Changed</strong> &mdash; The footer sits at the bottom of the window, as in the other SPERT&reg; Suite apps. Nothing about how projects are stored has changed.</>,
      <><strong>Changed</strong> &mdash; The footer now sits at the bottom of the window when a tab is shorter than the window, for example the Projects tab with only a few projects. Before, it sat just under the tab&apos;s content, partway up the window. On a tab taller than the window it still follows the content, with the same space above it as before. The footer&apos;s contents and look are unchanged.</>,
      <><strong>Note</strong> &mdash; Tested in 2,765 automated tests in 124 files, none changed. No automated test covers where the footer sits, because the test environment does not lay out the page.</>,
      <><strong>Note</strong> &mdash; Tested in the browser pane of the Claude desktop app (the app&apos;s development build, local mode, light theme): the new layout was compared with the old one on every tab at 1024 by 768 pixels, with no projects and with the sample project, and on the Projects, Releases and About tabs at 375 by 812. On tabs taller than the window, every measured position, the page&apos;s height and the Gantt chart&apos;s width were the same in both. On shorter tabs the footer reached the bottom of the window, inside the page&apos;s usual 2rem margin, and no scrollbar appeared. There was no horizontal scrolling at 375 pixels. The dark theme, cloud mode, Firefox and Safari were not tried.</>,
    ],
  },
  {
    version: '0.32.0',
    date: 'November 8, 2026',
    items: [
      <><strong>Changed</strong> &mdash; Export All stays in the toolbar, and the notices sit below the tabs, as in the other SPERT&reg; Suite apps. Nothing about how projects are stored has changed.</>,
      <><strong>Changed</strong> &mdash; Export All is always in the toolbar. With no projects it is greyed out and does nothing, where before it was hidden. The four buttons, Export All, Import, Load Sample and New Project, now keep the same places whether or not you have projects. A screen reader announces Export All as unavailable while it is greyed out. This reverses an earlier decision, made for version 0.30.0 in its build instructions (Brief 19, &sect;4 and &sect;4.9) and its mock-up report (Brief 18, item 3), to hide Export All when there are no projects.</>,
      <><strong>Changed</strong> &mdash; The app-wide notices now sit below the tabs, above each tab&apos;s own content, instead of between the header and the tabs. Their order is unchanged: an invitation, if you have one; the notice about the Terms of Service and Privacy Policy; the caution that your data is stored only in this browser; and the notice about cloud data that could not be read. Their wording, and how each is dismissed, are unchanged.</>,
      <><strong>Note</strong> &mdash; Tested in 2,765 automated tests in 124 files. The tests changed or added for this release were each checked by putting back the old behaviour, Export All hidden or always enabled, and the notices above the tabs, and confirming that they then fail. Three tests of cloud timing failed in some runs while this machine was heavily loaded and passed when rerun; they do not touch the toolbar or the notices.</>,
      <><strong>Note</strong> &mdash; Tested in a browser (the app&apos;s development build, local mode) at 1280 and 375 pixels wide, in light and dark themes, with no projects and with the sample project: the toolbar&apos;s order and the greyed-out Export All, the two notices below the tabs on a first visit, and no horizontal scrolling. Cloud mode was tested by automated tests only.</>,
    ],
  },
  {
    version: '0.31.0',
    date: 'November 6, 2026',
    items: [
      <><strong>Added</strong> &mdash; tile colours and archived projects. Both are yours alone. They are saved with your own settings, not with the project, so on a shared project the other members see neither, and any member, viewers included, can colour or archive a project for themselves. Nothing is added to a project or a release, and files exported by earlier versions import as before.</>,
      <><strong>Added</strong> &mdash; Tile colours. A new Tile color button among a tile&apos;s icons opens a small list of six choices: Blue, Teal, Slate, Purple, Pink and No color. The whole tile takes the colour. A mouse click on a choice applies it and closes the list. An arrow key applies a choice at once, and Enter or Escape closes the list. Focus goes back to the button. Tab or a click outside also closes the list.</>,
      <><strong>Added</strong> &mdash; Archive. A new Archive project button among a tile&apos;s icons takes the project off your Projects tab, and focus moves to the next tile, or the previous one, or New Project.</>,
      <><strong>Added</strong> &mdash; Show archived. While you have archived projects, a &ldquo;Show archived (N)&rdquo; box under the toolbar lists them again. It is not remembered: it is unticked each time you come back to the tab, and it goes away when no archived project is left.</>,
      <><strong>Added</strong> &mdash; An archived tile has an &ldquo;Archived&rdquo; badge, a dashed border and, if it has a colour, half its tint. Its Archive button becomes Unarchive, which is always shown. Delete, Share, Export, Edit, Clone, Tile color and Move work as on any tile.</>,
      <><strong>Added</strong> &mdash; A click on an archived tile unarchives the project and opens its Releases tab. The tile&apos;s tooltip says so.</>,
      <><strong>Added</strong> &mdash; Archived projects leave the project pickers on the Releases and Gantt Chart tabs. If the project you had selected is archived, those tabs show the first project that is not. If every project is archived, they say &ldquo;All projects are archived. Unarchive one on the Projects tab to see it here.&rdquo;, and the Projects tab says &ldquo;All projects are archived. Select &quot;Show archived (N)&quot; to see them.&rdquo; Settings&apos; Export Projects still lists every project, and Export All still includes every project.</>,
      <><strong>Added</strong> &mdash; Reordering works on the tiles you can see. With archived projects hidden, Move earlier, Move later and dragging change the order of the tiles shown, the position in the message counts those tiles, and a hidden project keeps its place in the list.</>,
      <><strong>Added</strong> &mdash; A copy takes its source&apos;s colour, and is never archived. Load Sample and New Project add a project with no colour, not archived.</>,
      <><strong>Added</strong> &mdash; Exports carry them. Export All, a project&apos;s own export and Settings&apos; Export Projects each carry the colours and archives of the projects in the file. Replace All replaces yours with the file&apos;s, so a file with none clears them. In a merge, a project you replace, add or copy takes what the file says, and a project you skip keeps yours.</>,
      <><strong>Added</strong> &mdash; Uploading local projects to the cloud keeps the colours and archives you already hold there. If your cloud settings cannot be read, the upload stops before anything is written.</>,
      <><strong>Added</strong> &mdash; If your cloud data did not load, a colour or archive is refused with a message, as a delete is, and the tile does not change. If a save fails later, the tile keeps the change and Settings shows a cloud sync error, as for any other edit.</>,
      <><strong>Corrections to v0.30.0&apos;s notes.</strong> The shared icon buttons&apos; darker resting grey applies to the light theme only, and their Delete and Edit hover colours are unchanged in the light theme. Escape closes the modal confirmation dialogs; the two inline cloud upload prompts are not modal and do not take it. The two guards on the disabled Move buttons were not measured in a browser: the automated tests cannot reach them, and whether a browser test could was not tried.</>,
      <><strong>Note</strong> &mdash; Tested in 2,763 automated tests in 124 files. Each new or changed test was checked by breaking the code it guards, one behaviour at a time, and confirming that the test then fails. Where a break passed every test, a test was added or changed until it failed, except for eleven breaks that cannot change what the app does. Six tests of the Colour button&apos;s spoken name were not checked this way.</>,
      <><strong>Note</strong> &mdash; Tested in Chrome 154, headless, over the DevTools protocol, against the app in local mode, 220 checks, none failed: every tile tint, the Tile color button&apos;s dot and archived tiles, in light and dark themes; the grid at 1280, 1024 and 768 pixels wide in both themes, with no horizontal scrolling at 1024 and wider; the list&apos;s place on the page at 1280, 1024, 768 and 375 pixels wide; choosing a colour by real key and mouse events; archiving and the Show archived box; the icons appearing on hover, on keyboard focus and, in the light theme, with touch emulated (no hover); a reload keeping a colour and an archive; both pickers, and what each tab says with every project archived; and a re-check of version 0.30.0&apos;s grid, New Project dialog and keyboard handling. Forty breaks to the stylesheet each failed one of those checks. A separate review, in the same browser, ran 131 more checks, none failed: dragging tiles with the mouse past hidden projects, with Show archived off and on; Export All, clearing the site&apos;s data, importing the file, and Replace All; and a reload with the selected project archived and with every project archived.</>,
      <><strong>Note</strong> &mdash; Cloud mode, a change refused because cloud data did not load, and shared projects were tested by automated tests only, not in a browser. Firefox, Safari and real touch screens were not tried.</>,
    ],
  },
  {
    version: '0.30.0',
    date: 'November 1, 2026',
    items: [
      <><strong>Added</strong> &mdash; the Projects tab is a grid of project tiles, with a New Project dialog. The way projects are stored has not changed: no new or changed field, and files exported by earlier versions import as before.</>,
      <><strong>Added</strong> &mdash; Projects are shown as tiles in a grid of up to three columns, by the width available: two in a window about 768 pixels wide, one in a narrow one. A tile shows the project&apos;s name, its number of releases (&ldquo;1 release&rdquo; in the singular), its finish date, and &ldquo;Custom work week&rdquo; with its days when the project has its own. A finish date outside the work week now shows a line on the tile saying so, for example &ldquo;Saturday is outside the work week&rdquo;. A click on a tile opens that project&apos;s releases, as before.</>,
      <><strong>Added</strong> &mdash; New Project opens a dialog with the same three fields as the form it replaces: Project Name, Finish Date and Work Week. Edit (the pencil on a tile) opens the same dialog, filled in. Create and Update are never greyed out: with no name, the dialog says &ldquo;Enter a project name.&rdquo; Enter or Ctrl/Cmd+S saves, Escape or Cancel closes without saving, and focus goes back to the button that opened the dialog.</>,
      <><strong>Added</strong> &mdash; A tile&apos;s icons appear when the pointer is over the tile or keyboard focus is in it, and are always shown on touch screens. Delete is always shown, at the tile&apos;s top right.</>,
      <><strong>Added</strong> &mdash; Move earlier and Move later reorder projects without dragging, and say the project&apos;s new position. Dragging still works.</>,
      <><strong>Added</strong> &mdash; Load Sample adds a sample project, &ldquo;Mobile App Launch (Sample)&rdquo;, with five releases dated from today on the days of the work week, and opens it on the Gantt Chart tab with focus on the chart&apos;s project picker. A second press adds &ldquo;Mobile App Launch (Sample 2)&rdquo;, and so on.</>,
      <><strong>Added</strong> &mdash; The toolbar sits beside the &ldquo;Projects&rdquo; heading: Export All, Import, Load Sample and New Project. Import can now be reached with the keyboard. With no projects, the tab shows the toolbar and &ldquo;No projects yet.&rdquo;</>,
      <><strong>Added</strong> &mdash; After a project is deleted, focus moves to the next tile, or the previous one, or New Project.</>,
      <><strong>Changed</strong> &mdash; Escape closes every confirmation dialog that has a Cancel: Delete Project, Delete Release, Delete Snapshot, Remove Member and Revoke Invitation.</>,
      <><strong>Changed</strong> &mdash; While any dialog is open, the page&apos;s own shortcuts wait (the arrow keys, Ctrl/Cmd+S and Escape). An arrow key no longer switches the tab behind a dialog.</>,
      <><strong>Changed</strong> &mdash; While a confirmation dialog is open, the page behind it can be neither reached nor read by a screen reader, on every tab, as with the New Project dialog. Before, the confirmation dialogs said they were modal, but Chrome still exposed the page behind them.</>,
      <><strong>Changed</strong> &mdash; The Projects tab, its dialogs, the import preview and the Share dialog now reach WCAG AA contrast in both themes: text at least 4.5:1, and icons, borders and focus rings at least 3:1. Focus rings are visible, and date pickers and radio buttons follow the dark theme. The chart&apos;s project picker now shows a focus ring. Replace All&apos;s button is a stronger red.</>,
      <><strong>Changed</strong> &mdash; The shared icon buttons (delete, edit, export, clone and share) rest in a darker grey and hover in stronger colours on every tab that uses them: the Releases tab, the snapshot bar and the Share dialog as well as the Projects tab. Other tabs&apos; own colours are unchanged.</>,
      <><strong>Note</strong> &mdash; Tested in 2,374 automated tests in 120 files. Each new or changed test was checked by breaking the code it guards, one behaviour at a time, and confirming that the test then fails. Where a break passed every test, a test was added or changed until it failed, except for a few breaks that change nothing a user can see, two guards on the disabled Move buttons that no automated test can reach, and the order in which a closing confirmation dialog hands back focus, which only a browser shows: the browser check catches that one. Among them, the Share dialog&apos;s error messages each take the tab&apos;s red, in both themes.</>,
      <><strong>Note</strong> &mdash; Tested in Chrome 154, headless, over the DevTools protocol, against the app in local mode: the grid at 1280, 1024, 768 and 520 pixels wide, with no horizontal scrolling at 1024 and wider; light and dark themes; with a pointer and with touch emulated (no hover); visible focus; the dialogs; and Load Sample landing on the chart. Contrast was computed for every colour pair in both themes. The Share dialog appears only in cloud mode, so its colours were checked from the source, not in a browser.</>,
      <><strong>Note</strong> &mdash; The accessibility tree, read in Chrome in nine states: the tab at rest, with no projects, with keyboard focus in a tile, the New Project dialog empty and with &ldquo;Enter a project name.&rdquo;, the Edit Project dialog, the Delete Project confirmation, after Move later, and after Load Sample on the Gantt Chart tab. Every control has a role and a name, and the icon buttons keep their names; each dialog is a modal dialog named by its title, with the page behind it out of the tree; the empty name field is marked invalid and described by its message; the headings are &ldquo;Projects&rdquo; and one per tile; Import&apos;s file input is reachable and named; and the Move and Load Sample messages are read from polite live regions. This check found the confirmation dialogs&apos; page behind still exposed, fixed above. A pass with a screen reader is still to come.</>,
    ],
  },
  {
    version: '0.29.12',
    date: 'November 1, 2026',
    items: [
      <><strong>Changed</strong> &mdash; tests now cover importing a file, managing projects and snapshots, the Projects tab, and saving a snapshot from the chart. Nothing about how the app works changed. Tests only: no application code, no behaviour, no appearance, no data.</>,
      <><strong>Note</strong> &mdash; There is no version 0.29.5: this release was prepared under that number while other releases shipped first.</>,
      <><strong>Note</strong> &mdash; Future changes to the messages shown after a project or snapshot action, to how an import is applied, and to the layout of the Projects tab will touch this code, so this release puts tests under it first. The aim is that a regression there fails a test before it can reach you.</>,
      <><strong>Note</strong> &mdash; Importing a file: the preview, merging and Replace All, the message each one shows, the checks that stop an import when a project changed since the preview or the cloud cannot be written, and picking, re-picking and cancelling a file.</>,
      <><strong>Note</strong> &mdash; The Projects tab: the project form, its date checks and work-week choice, its keyboard shortcuts (Escape, Ctrl+S and Enter), the project tiles and their Export, Edit, Clone, Share and Delete buttons, Export All and Import, and the confirmation dialogs.</>,
      <><strong>Note</strong> &mdash; Adding, editing, copying and deleting projects, including who owns a project created or copied in cloud mode; saving and deleting snapshots, and the snapshot bar above the chart.</>,
      <><strong>Note</strong> &mdash; Saving a snapshot from the Gantt Chart tab, through the whole app: the snapshot keeps the legend labels, finish date, colours, &ldquo;Prepared by&rdquo; name and status date shown at that moment, and only the visible releases. A snapshot imported from a file shows on the chart, and one deleted from the chart is gone.</>,
      <><strong>Note</strong> &mdash; Each new test was checked by breaking the code it guards, one behaviour at a time, and confirming that the test then fails.</>,
      <><strong>Note</strong> &mdash; Two more rounds of checks broke each of these behaviours on a side the first tests did not reach, and a test was added or changed for each break that passed: each release and snapshot of an imported project gets an id of its own; Replace All runs again after one that failed or was refused; a success message clears the file picker, as an error does; a conflict that moved to another project stops Confirm; a project the workspace holds takes no owner from the file; a snapshot keeps the global label of every key a project leaves alone and the finish date of a selected project that is not the first, and stores no status date when none is set; a snapshot of a selected project with no finish date stores none, though another project has one; Escape leaves an edit that cannot be saved; a copy that brings the snapshots to exactly the limit copies them; a copy counts the snapshots of the project being copied against the limit, tested with one, two and three of them; who owns a new project or copy is checked against a signed-in user who also has an email and a name; long names read back from the cloud keep their beginning; a seven-day work week is saved to the cloud; and the message after a Replace All or a merge import whose projects were not saved is shown as an alert.</>,
      <><strong>Note</strong> &mdash; Five older tests passed whether or not the code they were named for worked. They now check it: a second click on Confirm during an import, a second file picked while the first is being read, an old message cleared when a new file is picked, the file picker cleared on Cancel, and copying a project that has no snapshots. Two tests checked a copy of the snapshot-label logic written into the test rather than the app&apos;s own; they were removed, and the whole-app test checks the real logic. The test of the message shown when a copy would exceed the snapshot limit now checks its exact words.</>,
      <><strong>Note</strong> &mdash; Two tests from version 0.29.4 were made stricter: long names read back from the cloud, and the list of projects in the invitation banner. The two tables of single cloud writes from version 0.29.4 also gained a one-day work week.</>,
      <><strong>Note</strong> &mdash; The test run no longer prints 16 &ldquo;Not implemented&rdquo; messages about alerts. One group of tests had been running on snapshots left behind by another.</>,
      <><strong>Note</strong> &mdash; Coverage measured over every file rises from 89.42% to 91.45% of statements, from 84.10% to 86.95% of branches, from 84.09% to 87.36% of functions and from 90.89% to 92.86% of lines. No build or release check reads these figures.</>,
      <><strong>Note</strong> &mdash; Three files outside this release&apos;s scope run inside the new tests, so their figures rose. They are not tested in their own right: the main page beyond saving a snapshot and its two snapshot connections, the Gantt chart, and the export and import helpers.</>,
    ],
  },
  {
    version: '0.29.11',
    date: 'October 31, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; an import&apos;s message, or a project name being typed, could be lost when the selected project changed. Since version 0.29.10, the Projects tab started over whenever the selected project changed, and lost what it was showing or holding.</>,
      <><strong>Note</strong> &mdash; An import that changed which project was selected showed no message when it finished: for example an import into an empty workspace (Replace All, or a project file merged in), or a Replace All after which a different project came first in the list, when no project had been chosen. If such an import could not save its snapshots, for example because the browser&apos;s storage was full, the error was not shown either: the imported projects appeared, and nothing said the snapshots had not been saved.</>,
      <><strong>Note</strong> &mdash; Deleting the selected project discarded the name typed in the new-project form. An import that left the same project selected was not affected. Each case was reproduced in tests on version 0.29.10.</>,
      <><strong>Changed</strong> &mdash; The Projects tab no longer starts over when the selected project changes. The import&apos;s result or error message appears, and the name typed in the form stays.</>,
      <><strong>Changed</strong> &mdash; When the selected project changes, the Releases tab clears its form and closes any edit in progress, without starting over, so its project selector keeps keyboard focus. Version 0.29.10 also cleared the form, by starting the tab over, which moved keyboard focus from the selector to the page.</>,
      <><strong>Note</strong> &mdash; The Gantt Chart tab no longer starts over either when the selected project changes. That follows from the code, and no test covers it.</>,
      <><strong>Note</strong> &mdash; What version 0.29.10 added still holds: a tab that cannot be displayed shows &ldquo;This view could not be displayed.&rdquo;, and the other tabs keep working. Changing tab, or choosing &ldquo;Try again&rdquo;, shows it again. A change of the selected project still does, now without starting over a tab that is working.</>,
      <><strong>Note</strong> &mdash; Tested in automated tests that render the whole app: each import and draft case above, an import that keeps the selected project, the Releases tab&apos;s form when the selected project changes (from its selector, and when the project is removed elsewhere), its keyboard focus when its selector is used, and a tab that cannot be displayed being shown again when its project is removed or another tab is opened. It was not tried in a browser. These tests are the first to run the app&apos;s main page (<code>pages/index.tsx</code>), so its measured coverage rises from 0 to 33 of its 87 branches; that rise is incidental, and the rest of the page is not tested by them.</>,
    ],
  },
  {
    version: '0.29.10',
    date: 'October 29, 2026',
    items: [
      <><strong>Security</strong> &mdash; projects loaded from cloud storage are now checked before they are shown. A release, snapshot or other value that GanttApp itself could not have saved is left out, and the rest of the project loads normally. A notice names the project when this happens. Loading a project changes nothing in the cloud, and projects saved by GanttApp load exactly as before.</>,
      <><strong>Changed</strong> &mdash; the chart&apos;s timeline now covers at most the years 2000 to 2250. A release dated outside that range is still loaded, listed and editable; only its bar is cut off at the edge of the chart.</>,
      <><strong>Fixed</strong> &mdash; an error in one tab no longer stops the whole app. That tab shows a message, and the other tabs and projects keep working.</>,
    ],
  },
  {
    version: '0.29.9',
    date: 'October 25, 2026',
    items: [
      <><strong>Added</strong> &mdash; a security.txt file (RFC 9116), so a security researcher can find where to report a vulnerability: by email to security@spertsuite.com, or privately through GanttApp&apos;s GitHub repository. Nothing about how the app works, looks or stores data changed.</>,
    ],
  },
  {
    version: '0.29.8',
    date: 'October 25, 2026',
    items: [
      <><strong>Changed</strong> &mdash; the SPERT&reg; Suite Terms of Service and Privacy Policy have new editions, version 1.4 of each, effective October 26, 2026. If you use cloud storage, you&apos;ll be asked to accept them the next time you sign in; if you are signed in, GanttApp signs you out the next time you open it, so that you can accept them. The acceptance it had recorded was for the October 5, 2026 editions, and from now on it records the edition you actually accept. Nothing changes if you use GanttApp without signing in.</>,
      <><strong>Note</strong> &mdash; The new editions replace a personal contact address with the SPERT&reg; Suite&apos;s own addresses (privacy@, security@ and contact@spertsuite.com), name Microsoft as the provider for email to those addresses, and clarify several disclosures.</>,
      <><strong>Note</strong> &mdash; The copies of the Terms and Privacy Policy kept in this project&apos;s repository now match the October 26 editions published on spertsuite.com.</>,
    ],
  },
  {
    version: '0.29.7',
    date: 'October 25, 2026',
    items: [
      <><strong>Security</strong> &mdash; signing out now resets this browser&apos;s record that the Terms of Service were accepted, so the next person who signs in on the same browser is asked to accept the Terms, rather than being let through on the previous person&apos;s acceptance. This matters most on a shared computer. Nothing else about how the app works, looks or stores data changed.</>,
    ],
  },
  {
    version: '0.29.6',
    date: 'October 25, 2026',
    items: [
      <><strong>Security</strong> &mdash; the site now sends a stronger HTTP Strict-Transport-Security header (<code>max-age=63072000; includeSubDomains; preload</code>), telling browsers to use HTTPS for this site and its subdomains and making it eligible for the browser preload list. This matches the other SPERT&reg; Suite apps.</>,
      <><strong>Changed</strong> &mdash; the release workflow now declares least-privilege permissions (read-only access to the repository). Nothing about how the app works, looks or stores data changed.</>,
    ],
  },
  {
    version: '0.29.4',
    date: 'October 16, 2026',
    items: [
      <><strong>Changed</strong> &mdash; tests now cover signing in, the Settings tab, project sharing, the invitation and storage banners, and how data is converted for the cloud. Nothing about how the app works changed. Tests only: no application code, no behaviour, no appearance, no data.</>,
      <><strong>Note</strong> &mdash; Future changes to how cloud-sync and sign-in errors are shown will touch this code, so this release puts tests under it first. The aim is that a regression there fails a test before it can reach you.</>,
      <><strong>Note</strong> &mdash; Signing in: the Terms of Service check that runs each time you sign in, the record it saves when you accept the terms, and what it does when that record is missing, out of date or cannot be read; the profile saved when you sign in; and the claim of any project invitations waiting for you, whose error log must never contain your account ID.</>,
      <><strong>Note</strong> &mdash; The Settings tab and its Storage section: how errors from signing in, signing out and switching storage are shown and cleared, the terms dialog, and the &ldquo;Download All Projects as JSON&rdquo; button. Also the Cloud Storage window, the account button in the header, and the banner that warns your data is stored only in this browser.</>,
      <><strong>Note</strong> &mdash; Project sharing: sending, resending and revoking invitations, removing a collaborator, and the lists of members and pending invitations. Also the invitation link and the invitation banner.</>,
      <><strong>Note</strong> &mdash; How projects, releases, snapshots and settings are converted when they are saved to the cloud and read back, field by field, including settings that are switched off, empty or zero, and fields that are absent.</>,
      <><strong>Note</strong> &mdash; Each new test was checked by breaking the code it guards, one behaviour at a time, and confirming that the test then fails.</>,
      <><strong>Note</strong> &mdash; One older sign-in test passed only because its stand-in for the cloud failed, and the sign-in check lets you in when the cloud cannot be read. It now passes the check the intended way, and that let-in path has a test of its own.</>,
      <><strong>Note</strong> &mdash; Coverage measured over every file rises from 83.64% to 88.09% of statements, from 78.39% to 82.82% of branches, from 78.75% to 82.58% of functions and from 85.18% to 89.67% of lines. No build or release check reads these figures.</>,
      <><strong>Note</strong> &mdash; Two files outside this release&apos;s scope run inside the new tests, so their figures rose a little. They are not tested in their own right: the shared input-validation and sanitising helpers, and the hook that holds a text field&apos;s edits until it is saved.</>,
    ],
  },
  {
    version: '0.29.3',
    date: 'October 6, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; in cloud mode, a merge import could delete the saved snapshots of every project you could edit. In cloud mode, importing projects into your workspace could delete the saved snapshots of every cloud project the importing person could edit, including projects shared with them, so a collaborator&apos;s import could remove snapshots you saved. It happened when GanttApp could not read the snapshots at that moment: a read that failed, for example because the person lost access to a shared project during the import, or a dropped connection, when GanttApp read its own out-of-date copy of the snapshots without noticing. The import then replaced every snapshot with the incomplete list it had read, and reported success.</>,
      <><strong>Note</strong> &mdash; This has been possible since version 19.0.0 for a merge import, unless its file set a snapshot under a project new to the cloud. That covers a file with no snapshots, and one whose snapshots belonged only to projects it skipped or (since version 0.24.0, which added Replace) replaced in place. Version 0.29.2 opened it to every merge import. Since version 0.29.2, copying a project with snapshots during a dropped connection could also delete a collaborator&apos;s newer snapshot. The versions come from reading the code&apos;s history; the loss was reproduced in tests on versions 0.29.0 and 0.29.2.</>,
      <><strong>Changed</strong> &mdash; If a merge import cannot read every saved snapshot from the cloud, it stops before anything changes. Nothing is imported, nothing is deleted, and the message says &ldquo;Nothing was imported, because your saved snapshots could not be loaded from the cloud. Please try again.&rdquo;</>,
      <><strong>Changed</strong> &mdash; If a copy cannot read every saved snapshot from the cloud, the copy and its releases are kept, its snapshots are not copied, and the message says &ldquo;Project cloned, but its snapshots were not copied, because your saved snapshots could not be loaded from the cloud.&rdquo; While the connection is down, every merge import in cloud mode stops, and every copy that goes ahead shows that message, even when nothing would have been lost, including a copy of a project that has no snapshots. In a cloud session whose data did not load, an import still says to reload the page, and now says it before reading anything.</>,
      <><strong>Note</strong> &mdash; What it cannot do: bring back snapshots that were deleted. A file from Export All, or from &ldquo;Download All Projects as JSON&rdquo; in Settings, made before they went missing may still hold them; an export whose own read of the snapshots failed left them out, which is a separate, known issue. A per-project export never includes snapshots, and an Export Projects file includes them only if &ldquo;Include snapshots&rdquo; was ticked.</>,
    ],
  },
  {
    version: '0.29.2',
    date: 'October 5, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; in cloud mode, a project you added, copied or imported could vanish, and was often never saved. Since version 0.27.0, in cloud mode, a project you added, copied or imported could disappear from the screen a moment after it appeared. The app asked the cloud for the project&apos;s live updates before the cloud held the project; the cloud refused, and the app treated that refusal as a lost permission and removed the project. Depending on timing, the project was never saved, or was saved and then deleted by the next save, or stayed in the cloud and came back after a reload.</>,
      <><strong>Note</strong> &mdash; An import that replaced projects you own (Replace All, or &ldquo;Replace&rdquo; on a name conflict) deleted the projects it replaced, as it should, but did not save the imported ones; after a reload they were gone. Its banner said the import had worked or, when the file held snapshots, showed a permission error. A copy of a project with snapshots vanished with the alert &ldquo;Project cloned, but its snapshots could not be copied. Permission denied. Please check your account access.&rdquo; A merge import whose file held snapshots showed an error banner.</>,
      <><strong>Note</strong> &mdash; Even when the new project stayed, its snapshots could fail to save: a copy&apos;s and a merge import&apos;s since version 19.0.0, and a Replace All&apos;s, for projects not already in your cloud, since version 11.0. They were sent before the project itself was saved, and the cloud refuses a snapshot under a project it does not hold yet.</>,
      <><strong>Fixed</strong> &mdash; other ways a save could fail every time after it, or undo a change. If you lost access to a shared project, or a project was deleted on another device, while a save was under way, every later save could fail until the page was reloaded (since version 0.27.0). In a rarer order of events, a project deleted on another device was created again in the cloud, as yours.</>,
      <><strong>Note</strong> &mdash; If a project was shared with you as a viewer, every later save of yours could fail until the page was reloaded: when its owner changed, added or deleted one of its releases (since version 11.0); when you deleted or moved a project listed above it (since version 12.5); or when you changed its name or finish date (since version 11.0) or its work week (since version 15.0). If someone else&apos;s project was shared with you and you deleted it from its tile, the cloud refused the delete, and every later save failed until a reload. An editor&apos;s delete first removed the project&apos;s snapshots for everyone (since version 11.0).</>,
      <><strong>Note</strong> &mdash; A change you made to a release could be undone, on screen and in the cloud: when you added, copied, imported or deleted a project within a moment of the change, or when a collaborator&apos;s change to the same project arrived while your save was under way (both since version 11.0). The dates come from the code&apos;s history, read change by change, not from running the old versions.</>,
      <><strong>Changed</strong> &mdash; A project you add, copy or import in cloud mode stays on screen, and Settings &rarr; Storage shows no error. It is saved about 200 ms later, plus the time the save takes, and its live updates start once the cloud holds it. A copy&apos;s or an import&apos;s snapshots are saved right after the project. If that first save fails, the snapshots are not sent, and the message says so: &ldquo;Project cloned, but its snapshots were not copied, because the copy was not saved to the cloud.&rdquo;, &ldquo;The projects were imported here, but they were not saved to the cloud, so the file&apos;s snapshots were not imported.&rdquo;, &ldquo;Your data was replaced here, but the imported projects were not saved to the cloud, so the file&apos;s snapshots were not imported.&rdquo;, and for a new snapshot &ldquo;Snapshot not saved, because this project has not been saved to the cloud.&rdquo;</>,
      <><strong>Changed</strong> &mdash; Projects you import in cloud mode are saved as new projects of yours, with you as their owner from the start, so their Share and Delete buttons show at once rather than after a reload. That includes a project exported from someone else&apos;s account. The exception is a project you already have (the same project, not one that only shares its name): it stays the same project, with the same owner. In cloud mode only a project&apos;s owner sees Delete on its tile, as only the owner sees Share. When you lose access to a project, or it is deleted elsewhere, during a save, the project leaves the screen, and later saves are no longer refused because of it.</>,
      <><strong>Changed</strong> &mdash; For a project shared with you as a viewer, the owner&apos;s changes to it, and moves of the projects around it, no longer make your saves fail. Your own change to it is still not saved, and Settings &rarr; Storage says &ldquo;Cloud sync error: You can only view this project, so your change was not saved.&rdquo; A change to its releases stays on screen until they next arrive from the cloud, such as when someone else changes one of them or you add, copy, import or delete a project; a change to its name, finish date or work week stays until your projects are next loaded, as when you reload. Before, a change to its name, finish date or work week made every later save fail, and a change to one of its releases was undone after a moment.</>,
      <><strong>Changed</strong> &mdash; A release change is no longer undone by adding, copying, importing or deleting a project right after it, or by a collaborator&apos;s change that arrives during your save. The cost: while a release change of yours in a project is waiting to be saved or being saved, a collaborator&apos;s change to that project&apos;s other releases appears only with the project&apos;s next update, and a collaborator&apos;s change to the same release, or its deletion, is overwritten by your save.</>,
      <><strong>Note</strong> &mdash; What it cannot do: bring back projects, releases or snapshots that earlier versions lost or deleted. A Replace All in a workspace that holds a project someone else shared with you still tries to delete that project; the cloud refuses it, and every later save fails until the page is reloaded. If you are a viewer of any project that has snapshots, copying a project that has snapshots, and importing, still cannot save snapshots; the message no longer blames your account access, and says &ldquo;Project cloned, but its snapshots could not be copied.&rdquo; or &ldquo;Projects imported, but snapshots could not be saved.&rdquo; If a new project&apos;s own first save fails, for example offline, the project stays on screen without being saved until a later change is saved, and an import whose file held no snapshots still reports success. A merge import whose file carries a snapshot can now delete every snapshot of your cloud projects if the import&apos;s read of those snapshots fails.</>,
    ],
  },
  {
    version: '0.29.1',
    date: 'October 5, 2026',
    items: [
      <><strong>Changed</strong> &mdash; the SPERT&reg; Suite Terms of Service and Privacy Policy have new editions, version 1.3 of each, effective October 5, 2026. If you sign in to use cloud storage, GanttApp asks you to accept them again: the acceptance it had recorded was for the April 5, 2026 editions, and from now on it records the edition you actually accept. Nothing changes if you use GanttApp without signing in.</>,
      <><strong>Note</strong> &mdash; None of the changes alters what GanttApp collects or does. The documents now describe database backups (daily backups kept for up to 98 days, point-in-time recovery for up to 7 days), that data is stored at rest in the United States, and project sharing and invitation emails.</>,
      <><strong>Note</strong> &mdash; The copies of the Terms and Privacy Policy kept in this project&apos;s repository still held the April 5 editions, three re-issues behind. Both now match the October 5 editions published on spertsuite.com.</>,
    ],
  },
  {
    version: '0.29.0',
    date: 'October 2, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; in cloud mode, the app could save over your cloud data before it had loaded. When GanttApp opened in cloud mode, or switched to cloud storage, it could save what was on screen before the switch to the cloud before your cloud data had loaded. What that save did depended on timing.</>,
      <><strong>Note</strong> &mdash; Cloud users with no projects lost their cloud settings on every page load: on slow loads since version 11.0, on fast loads since version 18.0.0. When the load finished just before the save, cloud projects were deleted (since version 18.0.0); when the save ran before the load finished, cloud settings were overwritten (since version 11.0).</>,
      <><strong>Note</strong> &mdash; In a narrow timing band, projects were written again as if new: their collaborators were removed and their history reset. A slower switch to Cloud wrote again the projects this browser also held, removing their collaborators, and wrote the uploaded projects a second time, so they appeared twice (since version 11.0). When the cloud data failed to load, the app saved anyway, without a word: on opening the app, settings were reset and the workspace showed empty; on a switch to Cloud, collaborators were removed.</>,
      <><strong>Note</strong> &mdash; The dates come from tests of today&apos;s code with a later safeguard removed, not from running the old versions. Why it mostly went unnoticed: for users with projects and a fast connection, the cloud&apos;s first live update usually arrived in time to replace the early save with the freshly loaded data, so nothing harmful was written.</>,
      <><strong>Changed</strong> &mdash; Apart from the upload you confirm when switching to Cloud, your projects and settings are no longer saved to the cloud before your cloud data has loaded. If it does not load, Settings &rarr; Storage says &ldquo;Cloud sync error: Your cloud data did not load, so changes are not being saved. Reload the page to try again.&rdquo;, and edits made then are not saved. In that state, deleting or copying a project, importing, and saving or deleting a snapshot are refused with a message saying so, instead of appearing to work.</>,
      <><strong>Changed</strong> &mdash; After a switch to the cloud, this browser&apos;s copies of the projects it uploaded are removed, and the prompt to clear local copies is gone. Projects already in your cloud are not uploaded: they are now listed by name, and you can download this browser&apos;s copies of them as a file and then remove them, or keep them, in which case GanttApp asks again on each visit.</>,
      <><strong>Changed</strong> &mdash; Switching from Cloud to Local with no projects open no longer copies your cloud settings into this browser: it shows what this browser has saved, or the default settings if it has nothing saved.</>,
      <><strong>Note</strong> &mdash; What it cannot do: restore anything earlier versions overwrote or deleted, or remove duplicate projects they created. It stops the copies written at the switch, and copies of projects uploaded on this version when the upload is confirmed again. Most copies kept in this browser under earlier versions are uploaded once more the first time the upload is confirmed on this version, and then removed from this browser; a kept copy of a project that is already in your cloud is listed with the skipped projects instead.</>,
    ],
  },
  {
    version: '0.28.26',
    date: 'September 29, 2026',
    items: [
      <><strong>Changed</strong> &mdash; tests now cover how cloud data is saved, synced and reported, and coverage is measured over every file. Nothing about how the app works changed. Tests and one test setting only: no application code, no behaviour, no appearance, no data.</>,
      <><strong>Note</strong> &mdash; Future changes to how cloud-sync errors are shown will touch the code that saves and syncs your cloud data, so this release puts tests under that code first. The aim is that a regression there fails a test before it can reach you. The tests cover what the app writes when it saves projects and settings to the cloud; how it reports a save that fails, and clears the report when the next save succeeds; what happens when a project&apos;s live connection reports an error; how switching between local and cloud storage behaves; and how your data loads and stays in sync while you work. Three tests follow a failed save all the way to the &ldquo;Cloud sync error&rdquo; message in Settings, with only Firebase itself replaced.</>,
      <><strong>Note</strong> &mdash; Some older tests are gone. They checked copies of the cloud writer&apos;s own comparisons rather than the writer itself, so they still passed with the writer&apos;s comparison deleted. The writer now runs for real in its tests.</>,
      <><strong>Note</strong> &mdash; The coverage report now lists every source file, including files no test loads, which it used to leave out. That lowers the reported figure although nothing got worse. On its own, this change takes statement coverage from 82.22% to 77.04% (&minus;5.18 points), branch coverage from 77.16% to 72.70% (&minus;4.46), function coverage from 77.73% to 71.28% (&minus;6.45) and line coverage from 83.91% to 79.11% (&minus;4.80).</>,
      <><strong>Note</strong> &mdash; With this release&apos;s tests, coverage measured over every file is 81.12% of statements, 75.75% of branches, 75.33% of functions and 82.91% of lines. Against the figures previously reported that is &minus;1.10, &minus;1.41, &minus;2.40 and &minus;1.00 points; against the same every-file measure before these tests it is +4.08, +3.05, +4.05 and +3.80. No build or release check reads these figures.</>,
      <><strong>Note</strong> &mdash; Five files outside this release&apos;s scope run inside the new tests, so their figures rose a little. They are not tested by this release: the Settings tab, its Storage and Export Attribution sections, the project-sharing helpers and the Firestore data converters.</>,
    ],
  },
  {
    version: '0.28.25',
    date: 'September 28, 2026',
    items: [
      <><strong>Changed</strong> &mdash; a code comment put Firebase&apos;s automatic retry in the wrong place. Nothing about how the app works changed. Code comments only: no behaviour, no appearance, no data.</>,
      <><strong>Note</strong> &mdash; In cloud mode the app listens for changes to each project, so collaborators&apos; edits appear without a reload. A comment on the listener&apos;s error handler said that errors other than a permission error are temporary and left to Firebase&apos;s automatic retry. The retry is real, but it happens below the handler. Tested against the Firestore emulator on Firebase 12.12.1 (its Firestore library, 4.14.0), in Node and in one Chromium browser, none of the dropped, stalled or dead connections tried ever reached the error handler, and in the browser the listener caught up afterwards with nothing lost. An error that does reach the handler is different: Firebase&apos;s documentation says no further updates follow it, and the app does not start listening again in response. The one such error the app handles specially is a permission error, such as when a project&apos;s owner removes you; the app then takes that project out of your list.</>,
      <><strong>Note</strong> &mdash; The comment now says this, and names the Firebase version and platforms it was tested on. Three more comments about the same cloud-storage code are corrected or removed too: two about how the app sets up and re-creates these listeners, and one that described the rule for listing projects as it was before August 19, 2026.</>,
      <><strong>Note</strong> &mdash; Two older entries made related claims: Version 0.22.2 (item S9) and Version 17.3.2. They are left as written, as the record of what was believed then, and corrected here. Version 0.22.2 said the other errors are temporary and left to Firebase&apos;s automatic retry. In the tests dropped connections were retried, but they never reached the handler that entry describes, and, by Firebase&apos;s documentation, an error that does reach it is final. The Markdown changelog&apos;s copy of that entry also said that, before it, a removed user&apos;s listener kept retrying; Firebase&apos;s documentation says a listener that reports an error receives nothing further. Version 17.3.2 said network drops would no longer go unnoticed. The drops tested never reached the error handler, so that change did not make them visible. In the browser tests the listener caught up after each drop without the app&apos;s help, so the app did not need a reconnect of its own for them. Both releases used an earlier Firebase, 12.10.0, which was not tested.</>,
    ],
  },
  {
    version: '0.28.24',
    date: 'September 13, 2026',
    items: [
      <><strong>Changed</strong> &mdash; A note in the release checks said the licence is copied into nine projects. It is eight. Nothing about the app changed. A comment in a release check only: no application code, no behaviour, no appearance, no data.</>,
      <><strong>Note</strong> &mdash; The licence file is copied byte-for-byte into every project in the suite, and each project carries a check that its own copy still matches. The note explaining that check said the licence lives in nine projects. It has been eight since August 21, 2026, when one project &mdash; private, instructor-only and distributed to nobody &mdash; withdrew the open-source grant and deleted its copy.</>,
      <><strong>Note</strong> &mdash; The note now says eight, and says why. It also warns against &ldquo;correcting&rdquo; the references to nine that remain in the same note: those describe the July 2026 audit, when there really were nine, and changing them would make them false.</>,
      <><strong>Note</strong> &mdash; Worth a release on its own because the note is an instruction, not decoration. It tells whoever changes the licence next how many projects to update in the same pass, and a wrong number there sends them hunting for a project that no longer carries the file.</>,
    ],
  },
  {
    version: '0.28.23',
    date: 'September 13, 2026',
    items: [
      <><strong>Changed</strong> &mdash; the licence&rsquo;s trademark clause now names famousdavis, LLC. Licence text only: no application code changed and nothing about how the app behaves is different.</>,
      <><strong>Note</strong> &mdash; the SPERT&reg; Suite business, meaning the spertsuite.com website, the hosting it runs on and the SPERT&reg;, Statistical PERT&reg; and Estimation Made Easy&reg; trademarks, transferred to that company on September 12, 2026. The clause still named the previous owner while the newly published Terms of Service named the company, so two published legal documents disagreed about who owns the marks.</>,
      <><strong>Note</strong> &mdash; copyright in the software did not transfer, and the licence still says so. It is held by William W. Davis, MSPM, PMP personally and licensed to the company. The clauses requiring his name to be kept as the author, and withholding his name from promotional use, are unchanged, as are the copyright notices in every source file and the credit shown on the About tab. Two different names now appear in the licence and both are correct: the company operates the service, the individual owns the code.</>,
      <><strong>Note</strong> &mdash; nothing you may do with this software changed. It is still the GNU General Public License v3 with the same additional terms: the code is free to take, change and share, a modified version must still be released under a different name, and credit to the original author must still travel with it.</>,
      <><strong>Note</strong> &mdash; the licence is one file copied byte-for-byte into eight projects, each of which pins a checksum of it, so changing it in one place alone fails the other seven at once. All eight were updated in the same pass and are released separately.</>,
    ],
  },
  {
    version: '0.28.22',
    date: 'September 4, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; a release check that quietly stopped running whenever a release was prepared the usual way. Development tooling only: no application code changed and nothing about how the app behaves is different.</>,
      <><strong>Note</strong> &mdash; the release gate checks that this project&rsquo;s internal notes file declares the same version number as everything else, so the notes cannot drift out of date unnoticed. That check has a skip condition, because the notes file is deliberately excluded from the repository and on the automated build server it genuinely is not there.</>,
      <><strong>Note</strong> &mdash; but the file is also missing for a second, unrelated reason. When a release is prepared in a separate working copy, which is how these releases are normally prepared, the tooling that creates that copy leaves excluded files behind. The check saw the same absence, assumed the build-server reason, and skipped &mdash; reporting a skip while the gate went green, so nothing looked wrong.</>,
      <><strong>Changed</strong> &mdash; the check now tells the two reasons apart. On the build server it skips as before. Otherwise it looks for the notes file in the main working copy and checks it there, and if it still cannot find it that is a failure rather than a skip, because a check that cannot run should say so instead of passing quietly.</>,
      <><strong>Note</strong> &mdash; this is the same class of problem the notes file itself once had: it sat thirteen releases out of date because the tool meant to notice could not see it.</>,
    ],
  },
  {
    version: '0.28.21',
    date: 'September 4, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; confirmation dialogs did not take keyboard focus. When a dialog such as &ldquo;Replace All Data&rdquo; opened, the keyboard stayed wherever it had been, behind the dialog. Anyone navigating by keyboard or using a screen reader was never moved into it, could tab through the page behind it, and was dropped back to the top of the document afterwards.</>,
      <><strong>Changed</strong> &mdash; dialogs now move focus to the safe choice, the button that cancels rather than the one that destroys; they keep the keyboard inside while open; and they return it to whatever you were on when they close. They also now identify themselves as dialogs to screen readers, which they previously did not.</>,
      <><strong>Fixed</strong> &mdash; pressing Escape on the &ldquo;replace everything&rdquo; confirmation discarded the entire import. The import review sits behind that confirmation and was still listening for Escape, so the key reached the review instead of the dialog and cancelled the whole thing, including every per-file choice you had made.</>,
      <><strong>Changed</strong> &mdash; Escape now dismisses the confirmation and leaves your review exactly as it was. Pressing Escape again, with the confirmation closed, cancels the review as it always did.</>,
      <><strong>Changed</strong> &mdash; dialogs that appear on their own do not steal your place. Some confirmations appear because you clicked something; others appear by themselves when a background task finishes. Only the first kind takes focus, so a prompt arriving unannounced while you are typing elsewhere leaves you where you are.</>,
    ],
  },
  {
    version: '0.28.20',
    date: 'September 4, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; duplicating a project with a very long name produced a copy you could not tell apart from the original. If the name was at or near the maximum length the name field allows, the copy came back looking exactly like the original the next time the app loaded.</>,
      <><strong>Note</strong> &mdash; why it happened. Duplicating a project adds a marker to the end of the new name so you can tell the two apart. The name field has a maximum length, and anything longer is trimmed to fit when the app saves and reloads your data. For a name already at that maximum, the marker sat entirely past the limit, so it was trimmed away and the copy came back with a name identical to the original.</>,
      <><strong>Changed</strong> &mdash; the marker is now guaranteed to survive. When a name is long enough that adding the marker would push it past the limit, the name is shortened just enough to make room and the marker is kept. Short names are completely unaffected and duplicate exactly as before.</>,
      <><strong>Fixed</strong> &mdash; a second, quieter half. The check that stops two copies sharing a name was comparing the untrimmed new name against the already-trimmed stored ones, so it could never match, and every duplicate of a long name came out with the same marker number. Shortening now happens before that check rather than after it, so the check compares like with like and the numbering works.</>,
      <><strong>Note</strong> &mdash; the problem grew gradually rather than appearing all at once. Names one character below the limit lost the marker but stayed distinguishable; only at the limit itself did the two names become identical. Names comfortably under the limit were never affected.</>,
    ],
  },
  {
    version: '0.28.19',
    date: 'September 3, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; an internal design note that pointed at a document it was never in. Documentation only: no application code changed and nothing about how the app behaves is different.</>,
      <><strong>Note</strong> &mdash; two comments in the import code sent readers to a &ldquo;full version&rdquo; of a design note, said to live in the project&rsquo;s register of known departures from the import specification. It was never there. The note itself did exist, as a block of comments at the top of one of the files doing the pointing, so anyone who followed the pointer found the document they were sent to and no note inside it.</>,
      <><strong>Changed</strong> &mdash; the note now lives in the architecture document, where it is discoverable from the documentation rather than only by reading the code, and both pointers aim at it. It records which places in the code switch the import into its busy state, which places switch it back, and the risk that gives the note its reason to exist: a new path that ends an import without switching the state back would leave the screen stuck until the page is reloaded.</>,
      <><strong>Fixed</strong> &mdash; an entry in that register recorded a possible accessibility gap during a replace-everything import. Measured against what the page actually does, it describes nothing: the progress announcement it worried a screen reader might miss was never built, so there is nothing to miss. The entry is kept rather than deleted, because how it came to be written is the part worth recording &mdash; it reasoned forward from a design that was intended and never built, rather than backward from what the page does.</>,
      <><strong>Fixed</strong> &mdash; a second entry warned that changes to the duplicate-a-project logic may need copying by hand into the import code. That is right for shared behaviour and wrong for one specific thing: the two paths name their copies differently on purpose, and each naming style is pinned by its own tests, so copying one into the other breaks whichever side is changed. The entry now says which parts may be copied and which must not.</>,
      <><strong>Note</strong> &mdash; both entries now carry a status line saying they are accepted rather than scheduled, following the register&rsquo;s own stated convention.</>,
    ],
  },
  {
    version: '0.28.18',
    date: 'September 3, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; the two release scripts are byte-identical across the suite again. Development tooling only: no application code changed and nothing about how the app behaves is different.</>,
      <><strong>Note</strong> &mdash; the post-merge check added in v0.28.17 went out to the nine projects in the suite in two slightly different forms. Partway through that rollout one project&rsquo;s code-style tool objected to how a line in it was written, so the line was rewritten; the projects that had already received the file kept the first version.</>,
      <><strong>Note</strong> &mdash; the two behave identically. The difference is one function body, and the corrected form computes a value before using it rather than nesting one expression inside another. But these scripts are deliberately the same file everywhere, so that no project can quietly drift onto its own version of the release rules, and two forms in circulation is exactly the drift that arrangement exists to prevent. Every project now carries the corrected one.</>,
      <><strong>Note</strong> &mdash; the lesson kept rather than the fix. A file that must be identical everywhere should be corrected at its source and re-sent, not corrected where the problem happened to surface. Fixing it in place is what produced two forms.</>,
    ],
  },
  {
    version: '0.28.17',
    date: 'September 3, 2026',
    items: [
      <><strong>Added</strong> &mdash; the release step that was enforced only by a written instruction is now enforced by code. Development tooling only: no application code changed and nothing about how the app behaves is different. Releasing this app includes bringing the local copy of the project back into line with the copy on the server once a release has landed. Merging advances the server; it does not touch the local copy. If the local one is left behind, every report still reads as though the release arrived everywhere, and the next release is then built on the wrong starting point.</>,
      <><strong>Note</strong> &mdash; why nothing had caught it. Two mechanisms that look like they should have covered this could not. The release gate runs <em>before</em> a release is merged, so the condition it would check does not exist yet. The automated build cannot check it either, because it is a fact about the machine doing the release rather than about the project, and a fresh automated copy has no view of anyone&rsquo;s working copy. The gap was invisible rather than merely unaddressed.</>,
      <><strong>Added</strong> &mdash; a check before the release, inside the gate. The gate now refuses to proceed if the local copy is behind the server. A release cut on a stale starting point silently leaves out whatever landed in the meantime, and no other check in the gate can see it, because the files on disk look entirely correct. Being <em>ahead</em> is normal and is not reported &mdash; that is what the release itself is.</>,
      <><strong>Added</strong> &mdash; a check after the release, as its own command. It compares the local copy, the local record of the server, and the server&rsquo;s own answer, and reports which one disagrees. Three sources rather than two, because the first two can be stale together and agree with each other while both are wrong.</>,
      <><strong>Note</strong> &mdash; what the gate deliberately does not check. It does not require a clean working copy, and must not start to. The gate runs partway through a release, after the version and release-notes edits are made and before they are committed, so uncommitted work is expected at that exact moment; requiring cleanliness there would fail every release. That check belongs to the after-the-merge command, where it is correct.</>,
      <><strong>Note</strong> &mdash; why it compares fingerprints instead of reading a command&rsquo;s output. The step had once been reported as done on the strength of a command&rsquo;s closing message, where the informative line had been cut off by the way the output was trimmed. The message that remained &mdash; that everything was already current &mdash; cannot distinguish <em>checked, nothing to do</em> from <em>never checked</em>. Both checks read the resulting state and compare fingerprints instead. Running a command is not the same as checking its effect.</>,
      <><strong>Note</strong> &mdash; the shared gate script now differs from its siblings until it is copied across. The gate script is deliberately identical in all nine projects in the suite, so no project can quietly drift onto its own version of the rules. This release changes it here first, so it is briefly the odd one out. Anyone comparing the nine and finding this one different should copy this version outward rather than replace it with an older one: the older copies are the ones missing the check. The new behaviour is switched on by a single setting, so a project that receives the script without that setting keeps working exactly as before.</>,
    ],
  },
  {
    version: '0.28.16',
    date: 'September 3, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; typing into a chart date or label and clicking away threw the edit away. The Gantt chart lets you click a date under a bar, a release name, or a legend label and change it where it sits. Typing a new value and then clicking anywhere else &mdash; another part of the chart, a tab, a snapshot chip &mdash; discarded what you had typed. Only the small tick button, or the Enter key on two of the three, saved anything. Clicking away now saves.</>,
      <><strong>Note</strong> &mdash; the code already knew. The tick button is wired to fire on mouse-down rather than on click, purely so that it beats the handler that was throwing the edit away; without that trick, pressing the tick would have discarded the edit too.</>,
      <><strong>Note</strong> &mdash; dates are where this mattered. A lost release name or legend label is visible immediately, since the old text is still on screen in your own words. A lost date is not: dates render as a bar on a chart that may span many months, so a change of a few days moves it by a few pixels. You could retype it, but only if you noticed, and there is no undo anywhere in this app.</>,
      <><strong>Changed</strong> &mdash; an invalid date is now discarded when you click away, rather than trapping you. Nothing valid is lost, and the editor always closes. If the date cannot be accepted &mdash; a start date after its early finish, say &mdash; clicking away discards it and the original stays. Keeping the editor open would have been worse: it would have followed your cursor around the page, unclosable except by fixing a value you may have been trying to abandon. The tick button and the Enter key are unchanged, and still hold the editor open on an invalid date so you can correct it.</>,
      <><strong>Note</strong> &mdash; the check runs against what is in the box at the moment you leave it. An earlier version of this fix was going to read the &ldquo;there is an error&rdquo; flag instead, which records whether a <em>previous</em> attempt to save had failed and is therefore silent about the value you are actually leaving behind.</>,
      <><strong>Note</strong> &mdash; the cost, stated plainly. An edit you did not mean to make is now permanent. Clicking away commits, this app has no undo, and in cloud mode the change reaches everyone the project is shared with. If you take a snapshot while an edit has just been committed this way, the snapshot records it &mdash; and a snapshot is this app&rsquo;s only historical record. Escape still discards, on all three editors, and now does so on the legend labels through the label&rsquo;s own keyboard handling rather than only through the app-wide one.</>,
      <><strong>Fixed</strong> &mdash; opening a legend label and leaving without typing quietly created a project override. Legend labels have two scopes: a global default set in Settings, and a per-project override. Clicking a label to edit it, then leaving it exactly as you found it, wrote an override anyway. The label looked identical, but it had silently detached from the global default, a reset arrow appeared beside it, and a write went out to cloud storage. This was already reachable by pressing the tick on an unchanged label; making click-away save would have made it reachable by accident. A label committed unchanged &mdash; including one you typed into and then restored &mdash; now writes nothing.</>,
      <><strong>Fixed</strong> &mdash; a legend label editor stayed open on a read-only snapshot. Selecting a saved snapshot puts the chart into a read-only view. Clicking a legend label was already blocked there, but an editor that was <em>already open</em> when you selected the snapshot kept rendering over the frozen chart. All five legend labels now close, matching the release name and the four dates, which have always closed. The architecture notes have claimed since v7.0 that read-only mode disables all inline editing; that claim is true for the first time.</>,
      <><strong>Note</strong> &mdash; what this release did not change. Only clicking away commits; programmatic reloads, a release deleted from another device mid-edit, and Escape all still discard, deliberately. Whether a click on a button blurs a text field is browser-dependent and was not measured here, so nothing above names a specific gesture as guaranteed to save. In every browser the fix is at worst what the app already did.</>,
      <><strong>Note</strong> &mdash; the tests this needed. The two shared editor components were well covered, but the file that renders five of the ten editors &mdash; four dates and a release name for every release on the chart &mdash; had no interaction tests at all. Coverage of its functions went from two of seven to seven of seven, and the legend editor gained its first keyboard and click-away tests. 41 tests were added and two rewritten: both of the rewritten pair had been asserting the defect.</>,
      <><strong>Note</strong> &mdash; a writing convention moved into the file it constrains. Three of the automated checks on the architecture notes work by requiring a retired phrase to be <em>absent</em> from those notes, which makes correcting one of them delicate: a correction written into the notes that quotes the wording it is retiring puts that wording straight back into the file and fails the very check the correction was honouring, with a failure message that looks like a fresh regression. The convention that avoids this &mdash; describe a correction without restating what it replaced &mdash; was set in v0.28.8, but until now was written down only in a project file excluded from version control, so it was absent from every fresh copy of the repository: exactly the state someone is in the first time they meet the problem. It is now stated in full in the check file itself, which is also the one place naming those retired phrases is safe, since the checks read the architecture notes and nothing else. This records the convention; it does not enforce it &mdash; the three checks can only notice a reprint after it has landed, and cannot tell one apart from the original error.</>,
    ],
  },
  {
    version: '0.28.15',
    date: 'September 1, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; development tooling only; no application code changed and nothing about how the app behaves is different. Mutation testing makes small deliberate changes to the code and asks whether any test notices. It is expensive, so it runs against three files rather than all of them, and the configuration records why each of the others was left out. Two files were listed as excluded for having too little test coverage, each with a percentage beside it &mdash; and one of those percentages had never described the file it was attached to.</>,
      <><strong>Note</strong> &mdash; it was the second of two figures on a single line of a coverage report, the branch figure and the function figure for the <em>same</em> file sitting side by side, and the second had been read as belonging to the file on the next line. The file it was attributed to has, and has always had, complete coverage of the thing being measured; neither it nor its test has changed in more than a dozen releases. The exclusion is still right, for a reason the configuration already gives elsewhere &mdash; the file is small and fully covered, so mutating it would return almost nothing. Only the stated reason was wrong.</>,
      <><strong>Fixed</strong> &mdash; a second figure in the same sentence, out of date since the previous release. The other excluded file&rsquo;s coverage rose from 58% to 79% in v0.28.14, when five unused functions were deleted from it, which clears the threshold its exclusion cited. Both exclusions still stand and the scope is unchanged; whether that file should now come into scope is a separate decision this release does not make, and the note says so explicitly so that a later reader cannot mistake a corrected number for a decision.</>,
      <><strong>Fixed</strong> &mdash; a cross-reference that pointed at a document which does not contain what it promised. The configuration told anyone reading it to see the mutation-testing report for what was excluded and why; that report has never contained the name of either excluded file and documents no exclusion at all, recording instead the run itself &mdash; the score, every surviving change and how each was classified, and what the run cost. The reference was false on the day it was written and survived seven releases, because a pointer to a document is exactly the kind of claim nothing ever executes. It now says where the information actually is.</>,
      <><strong>Added</strong> &mdash; a check that the mutation scope and its written record cannot drift apart. Every file the configuration puts in scope must exist, since a renamed or deleted entry would otherwise shrink the scope silently &mdash; the tool treats those entries as patterns, and a pattern matching nothing raises no error while quietly lowering how much code is under test. And every file in scope must appear in the written record of the run, so the record cannot describe a run nobody could reproduce from it.</>,
      <><strong>Note</strong> &mdash; stated plainly, because it is the same weakness as the checks added in the last two releases: this reads names, not prose. A percentage going stale, which is what this release fixed twice, is invisible to it.</>,
      <><strong>Changed</strong> &mdash; the project&rsquo;s own working notes described a snapshot utility file as handling snapshot creation, validation and browser storage. Only the validation half survived the previous release, and the entry now names the two things the file actually still does. That file is excluded from version control, so the change appears in no comparison of what changed and is covered by no automated check beyond the two version numbers the release gate verifies; it was made by hand and recorded in the release notes.</>,
    ],
  },
  {
    version: '0.28.14',
    date: 'September 1, 2026',
    items: [
      <><strong>Removed</strong> &mdash; internal cleanup; no application code path changed and nothing about how the app behaves is different. A utility file for chart snapshots exported seven functions and five of them had no callers anywhere in the project. They wrote snapshots straight into browser storage, which is how the app worked before it gained a storage layer that chooses between your browser and the cloud depending on which you have picked. Once that layer arrived the five became unreachable, and they had sat there since.</>,
      <><strong>Note</strong> &mdash; they did not look unused, which is why they lasted. The live storage layer declares operations with exactly the same names, so searching for any one of them returns dozens of results &mdash; the interface, both implementations, and every place the app saves or deletes a snapshot. Every one of those is the storage layer; none of them is this file.</>,
      <><strong>Removed</strong> &mdash; three settings the five functions needed and nothing else did: the name under which snapshots were filed in browser storage, and two limits on how many snapshots may be kept. The limits already exist in one other place that calls itself the single source of truth, so the copies were a second answer to a question that should only have one.</>,
      <><strong>Added</strong> &mdash; a check that the browser-storage key cannot come back. Removing a function something still uses is caught at once, because the project stops building; removing a setting is caught by nothing. This project has no rule reporting an unused setting and no build option that would fail on one, so all three deleted settings were invisible to every automated check the release runs, in both directions &mdash; leaving them in and taking them out looked identical. The key is now pinned by name, because anything writing snapshots under it is going around the storage layer and would quietly disagree with cloud storage.</>,
      <><strong>Changed</strong> &mdash; one line of the architecture notes. They described that file as handling snapshot creation, validation and browser storage; only the validation half is true now, and the line names the two things the file actually still does.</>,
      <><strong>Added</strong> &mdash; a check that points the opposite way from every other check on those notes: it requires text to be <em>present</em>. The notes correctly list the storage layer&rsquo;s operations, which share their names with the five deleted functions, so anyone searching the notes for the deleted names finds nine lines of accurate documentation and is invited to delete them while believing they are correcting an error. One of those nine lines is now pinned, so deleting it fails the release.</>,
      <><strong>Note</strong> &mdash; both new checks look for exact wording, like the two added in the previous release, and share the same weakness: reword a stale claim and it passes. They guard the specific sentences this release touched and nothing beyond them. The key check likewise looks for one exact word in one file; the same code written with a different key, or placed elsewhere, passes.</>,
      <><strong>Added</strong> &mdash; the first tests for the keyboard-shortcuts handler, which is wired into three screens, listens for every key press across the whole window, cancels the browser&rsquo;s own response when it recognises a combination, and takes over Ctrl+S and Cmd+S so the browser&rsquo;s save dialog does not open. It had never once run in a test: one of its twenty-one possible outcomes was covered, and that one was the default value of an argument. All twenty-one are covered now, and the handler itself was not changed.</>,
      <><strong>Note</strong> &mdash; four of those behaviours are worth naming, being easy to get wrong and invisible from outside. Escape reaches you even while you are typing in a text field, because it is checked before the rule that ignores shortcuts in text fields. Escape does not cancel the browser&rsquo;s own response, while every other recognised shortcut does. Both of those hold only when an Escape shortcut has actually been registered &mdash; without one, Escape is treated as an ordinary key, so a combination like Ctrl+Escape <em>does</em> cancel it, contradicting them in the case nobody thinks to check. And combinations match in one fixed order, Ctrl then Shift then the key; written the other way round a shortcut can never match.</>,
      <><strong>Note</strong> &mdash; measured coverage of the snapshot utility file rose because its untested half is gone, not because anything new was tested there: statements from 41% to 84%, branches from 58% to 79%. That clears the coverage threshold recorded as the reason for leaving the file out of the project&rsquo;s mutation-testing scope. It does not meet the higher standard the files actually in that scope were held to, so this release makes no claim that the file is now a candidate; that decision is separate and unchanged.</>,
    ],
  },
  {
    version: '0.28.13',
    date: 'August 31, 2026',
    items: [
      <><strong>Maintenance</strong> &mdash; documentation only; no application code changed and nothing about how the app behaves is different. The project&rsquo;s architecture notes are what every later piece of work reads to decide what to build, and they had drifted. They named a file deleted in an earlier release, a second deleted before that, and a third that never existed at all; described a pop-up error message this app has never had in any version; gave the versions of six of the project&rsquo;s own tools, all six wrong, one of them wrong about which major version the project is on; and described a saved-changes delay as more than twice its real length. Each was true when written. None was true any more.</>,
      <><strong>Added</strong> &mdash; every filename mentioned in the architecture notes is now checked against the files actually in the project, and a name that resolves nowhere fails the release. One exception is recorded on purpose, a security-rules file that genuinely lives in another repository, and the check refuses to let that exception quietly grow: if the file moves into this project, or stops being mentioned, the exception itself is flagged as stale.</>,
      <><strong>Added</strong> &mdash; two retired claims are pinned separately. The pop-up error wording is refused if it reappears, having already reached a fourth copy before anyone noticed; so is the name of a deleted storage class, guarded on its own because the filename check only sees filenames, and that name appears in prose and in a diagram where a filename check is blind to it.</>,
      <><strong>Note</strong> &mdash; the check only proves that what is named exists. It cannot notice something the notes forgot, and 29 of the project&rsquo;s 100 source files are not mentioned. So the directory listing now says it is a guide to the important files rather than a complete index, which makes an omission stop being a fault. Regenerating it automatically was considered and rejected: three fifths of its lines carry hand-written explanations a regenerated listing would delete, and it would more than double in length while explaining less.</>,
      <><strong>Changed</strong> &mdash; two recorded deviations from the import specification named a version by which they would be resolved; that version shipped without them and the project is several releases past it. Both now say they are open and unscheduled, with the date removed rather than moved to a new one that would rot the same way. A third is marked accepted rather than pending, because it describes a problem that cannot occur in the current design.</>,
      <><strong>Note</strong> &mdash; the backlog is not now honest and this release does not claim it is. Ten items were reviewed; five live in historical release records, which are deliberately not edited, because a record accurate when written is not stale and rewriting it would assert it had been wrong. Those five are exactly as hard to find as before. The five that could be corrected were. A release that closed half a list and reported it as closed would be the same failure this one exists to fix.</>,
      <><strong>Note</strong> &mdash; part of the corrected documentation lives in a file excluded from version control, so those changes appear in no comparison of what changed and are covered by no automated check beyond two version numbers the release gate verifies. They were reviewed by hand and recorded in full in the release report.</>,
    ],
  },
  {
    version: '0.28.12',
    date: 'August 22, 2026',
    items: [
      <><strong>Maintenance</strong> &mdash; development tooling only; no application code changed and nothing about how the app behaves is different. Mutation testing makes small deliberate changes to the code and asks whether any test notices, and a wrapper around it exists to refuse a run that produced no real results but reports a clean-looking one. That wrapper counted &ldquo;no test reaches this code&rdquo; as a real result, so a run in which every single change went unchecked &mdash; a score of zero per cent, nothing actually tested &mdash; was reported as having produced real verdicts. The precise failure it was written to prevent, surviving inside it.</>,
      <><strong>Fixed</strong> &mdash; the fix separates two questions that had been sharing one sum. Whether a change was left unchecked is a real fact about the code and still counts towards the score exactly as before; whether the suite ever ran at all is a different question, and an unchecked change is silence rather than evidence. Only the second question changed, and one line of running code differs.</>,
      <><strong>Changed</strong> &mdash; the note explaining it now names no cause. The suite&rsquo;s records blamed one specific misconfiguration; five attempts to reproduce that state deliberately, across two sibling projects including the one where it should do the most damage, all failed. A note explaining a fault by pointing at one cause stops being true when the cause changes; a note describing what is being refused does not.</>,
      <><strong>Note</strong> &mdash; this project keeps no stored measurement on disk, so it contributes none of the regression evidence for this change. Three projects checked is not four, and saying so is the point.</>,
    ],
  },
  {
    version: '0.28.11',
    date: 'August 22, 2026',
    items: [
      <><strong>Maintenance</strong> &mdash; development and release tooling only; no application code changed and nothing about how the app behaves is different. The script that checks a release before it ships is the same file in all nine SPERT&reg; Suite projects, and the note at the top of it said there was no automated checking anywhere in the suite &mdash; that a green tick on a proposed change meant only that a preview copy had been built, and that nothing ran the tests. That has not been true since the script existed: automated checking runs on every one of the nine projects, on every proposed change and on every merge, and what it runs is this very script.</>,
      <><strong>Note</strong> &mdash; the statement did not go out of date. It was untrue on the day it was written, because the same set of edits that added the script also switched the automated checking on. A statement that decays can be helped by recording when it was made; a statement that was never true cannot &mdash; which is why the fix was to correct it rather than to date it.</>,
      <><strong>Added</strong> &mdash; two explanations that were missing from the same file: that automated checking and a check run by hand catch different things, so neither is sufficient alone; and how the code-style step is judged &mdash; it holds a count steady rather than reading pass or fail, for opposite reasons in different projects, and the count must be removed rather than set to zero when it reaches zero.</>,
      <><strong>Changed</strong> &mdash; a note in this project cited two line numbers inside that shared script, and adding lines to the top of it moved both. The note now names the part of the script it means. A stale line number is worse than a missing one: it lands on real code, so a reader who follows it finds something plausible and concludes the reference was sound.</>,
    ],
  },
  {
    version: '0.28.10',
    date: 'August 20, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; saving a chart snapshot could fail and the app would not tell you. No error, no warning, nothing on screen &mdash; the snapshot simply never appeared, and it was left to you to notice it was missing. Deleting a snapshot could fail the same silent way, and so could the snapshot tidy-up that runs when you delete or clone a project. All four of those actions now tell you when they do not work, and say what it was they could not do.</>,
      <><strong>Fixed</strong> &mdash; where the app already has something specific and useful to tell you, that is what you now see. Running out of room in your browser says so and tells you to export your data and clear some space, rather than being flattened into a vague &ldquo;something went wrong&rdquo;. Deleting a project whose snapshots could not be removed says exactly that, rather than implying the whole thing failed.</>,
      <><strong>Fixed</strong> &mdash; this matters in both places your data can live. On the app&apos;s default local storage the likely cause is the browser running out of room; with cloud storage turned on it is more likely a permissions problem with your account. Either way, the app now says so. Importing a file that replaces your snapshots already reported its own failures, and is unchanged.</>,
      <><strong>Note</strong> &mdash; the particular fault that prompted this was repaired separately: for seven days in August, snapshots saved by cloud users who had set a status date were being rejected by the server. That is fixed. What this release fixes is the reason nobody noticed for seven days.</>,
      <><strong>Removed</strong> &mdash; an obsolete backup copy of the app&apos;s main page, sitting in the project since January at 2,616 lines of code replaced long ago. It was never loaded and never run; it was only a confusing thing to stumble across when reading the source. Its history is kept in version control.</>,
    ],
  },
  {
    version: '0.28.9',
    date: 'August 19, 2026',
    items: [
      <><strong>Changed</strong> &mdash; signing in with Microsoft now requires a work or school account. Personal Microsoft accounts &mdash; outlook.com, hotmail.com, live.com &mdash; are no longer accepted. Microsoft itself enforces this, so such an account is refused at the sign-in screen before any password is entered. The change was made for institutions evaluating the Suite, who reasonably expect &ldquo;sign in with Microsoft&rdquo; to mean an organisational account rather than any account at all.</>,
      <><strong>Changed</strong> &mdash; nothing changes for personal use: Google still accepts personal accounts. The cloud storage window and the Settings page now say so, rather than letting you choose Microsoft and discover the restriction from an error message.</>,
    ],
  },
  {
    version: '0.28.8',
    date: 'August 18, 2026',
    items: [
      <><strong>Changed</strong> &mdash; documentation only; no code changed and nothing about how the app behaves is different. The v0.28.7 entry explained its own change by quoting the old heading it had just removed, which put the discarded wording into the first item shown here &mdash; more prominently than it had ever appeared in the entry being corrected. The explanation now describes the problem without restating it. The v11.0 entry itself is unchanged and remains correct.</>,
    ],
  },
  {
    version: '0.28.7',
    date: 'August 18, 2026',
    items: [
      <><strong>Changed</strong> &mdash; documentation only; no code changed and nothing about how the app behaves is different. A v11.0 entry (February 2026) described a data-recording feature by its purpose rather than by what it records, which left you to work out what is actually stored about you.</>,
      <><strong>Note</strong> &mdash; it now says what is recorded: a project stored in the cloud carries the account that created it and keeps a rolling audit trail of edits, capped at fifty entries with the oldest dropped. The behaviour is unchanged and has been in place since v11.0 &mdash; only the description of it has. The entry was reworded rather than annotated because it is rendered here in the app and served from the site, so anyone reading it today was being told the less useful of the two things.</>,
    ],
  },
  {
    version: '0.28.6',
    date: 'August 18, 2026',
    items: [
      <><strong>Maintenance</strong> &mdash; dev-tooling only; no shipped-bundle impact and no application code changed. A first <em>mutation-testing</em> baseline was recorded. Mutation testing checks a test suite by deliberately introducing small faults &mdash; flipping a comparison, emptying a branch, altering a constant &mdash; and asking whether any test notices; a fault nothing notices marks a place where the tests assert less than they appear to. Three modules were measured &mdash; data validation, import/export, and local storage &mdash; chosen because a fault in them has no independent check anywhere else in the system.</>,
      <><strong>Note</strong> &mdash; 1,311 faults were introduced, 893 could be judged, and 611 were caught. Of the 209 that survived, 33 were confirmed harmless (a guard duplicating a check performed a line later, or log text nothing asserts on); the other 176 are recorded as genuine observations. <strong>Nothing was fixed in response and no target was set</strong> &mdash; the result is a record, not a gate, and cannot fail a release. Full detail, including how every surviving fault was classified and why, is in <code>docs/mutation-baseline.md</code>.</>,
    ],
  },
  {
    version: '0.28.5',
    date: 'August 18, 2026',
    items: [
      <><strong>Maintenance</strong> &mdash; dev-tooling only; no shipped-bundle impact and no application code changed. The release gate now measures <em>cognitive complexity</em> &mdash; roughly, how hard a function is to hold in your head while changing it safely &mdash; and holds the current number steady. Thirteen functions sit above the threshold of 15; that count is the accepted baseline, and the gate fails if it moves either way: upward because new hard-to-follow code arrived, downward because something was simplified and the record should be updated. Both directions were provoked and confirmed before release.</>,
      <><strong>Note</strong> &mdash; nothing was refactored to satisfy the new measurement, and zero is explicitly not the goal. These thirteen are accepted, not owed. The measurement covers the whole repository rather than a subset: all thirteen functions are exercised by the test suite, so there was no case for narrowing to the better-tested parts, and the two most complex live in the chart-drawing code that any narrower boundary would have excluded. A companion command, <code>npm run cc</code>, reports the complexity of every function in a file &mdash; including those under the threshold &mdash; and can estimate what a block would measure if lifted into its own function.</>,
    ],
  },
  {
    version: '0.28.4',
    date: 'August 18, 2026',
    items: [
      <><strong>Maintenance</strong> &mdash; dev-tooling only, no shipped-bundle impact. The three remaining floating ranges in <code>overrides</code> are pinned exact: <code>postcss</code> 8.5.23, <code>sharp</code> 0.35.3, <code>protobufjs</code> 7.6.5. Each equals the version already installed, so nothing moves and the lockfile is untouched. Overridden packages are indirect by construction, and the tooling that watches for versions adopted too soon after publication inspects only direct ones &mdash; so nothing was watching these three. Both floors were confirmed still holding: <code>next</code> asks for <code>postcss</code> 8.4.31 and <code>sharp</code> 0.34.x, and neither appears anywhere in the installed tree.</>,
      <><strong>Maintenance</strong> &mdash; <code>coverage/</code> is excluded from linting. The coverage reporter writes generated JavaScript carrying suppression comments the linter reports as unnecessary &mdash; three warnings present only in a working copy that has run coverage, never in a clean checkout. An upcoming change reads the linter&rsquo;s problem count as a fixed baseline, and a count that depends on whether someone ran coverage recently is not a baseline. Verified in both directions with the coverage output present, so the check could not pass merely because there was nothing to find. All 1323 tests pass.</>,
    ],
  },
  {
    version: '0.28.3',
    date: 'August 18, 2026',
    items: [
      <><strong>Security</strong> &mdash; dev-tooling only, no shipped-bundle impact. <code>brace-expansion</code> moves to its fix floor on all three release lines this project installs (1.1.16 &rarr; 1.1.18, 2.1.2 &rarr; 2.1.4 &times;3, 5.0.8 &rarr; 5.0.9), clearing GHSA-mh99-v99m-4gvg and GHSA-rgw5-rvv9-x895. Done with <code>npm update</code> and deliberately not an override: <code>brace-expansion</code> 5.x drops the <code>expand</code> export that <code>minimatch</code> below 5 still calls, so forcing a 5.x copy installs cleanly, dedupes, lowers the audit count, then throws at the first brace expansion. Every <code>minimatch</code> was checked afterwards by resolving what it actually loads rather than what it declares.</>,
      <><strong>Maintenance</strong> &mdash; <code>@vitejs/plugin-react</code> 5.1.4 &rarr; 5.2.0. No advisories at any version; taken now for sequencing, being the first release whose <code>vite</code> peer range spans both the current major and the next, which keeps that later upgrade a single-package edit. Pulls in no new dependencies. The four packages held at fixed versions &mdash; <code>postcss</code>, <code>sharp</code>, <code>protobufjs</code>, <code>vite</code> &mdash; were verified unchanged. All 1323 tests pass.</>,
    ],
  },
  {
    version: '0.28.2',
    date: 'August 18, 2026',
    items: [
      <><strong>Maintenance</strong> &mdash; internal tooling only; nothing about the app changes. Three type errors had been sitting in the project&rsquo;s own test files since v0.27.15 with nothing reporting them: the test runner converts TypeScript without checking it, and the production build checks only the code that ships, so test files fell between the two and six releases went out green over the top of them. The three are fixed, and a type-checking step now runs as part of the release gate so the next three cannot arrive the same way &mdash; fixing the errors alone would have removed the instance and left the cause. The gap was confirmed rather than assumed: a type error planted deliberately in a test file passes the production build and is caught by the new step.</>,
    ],
  },
  {
    version: '0.28.1',
    date: 'August 17, 2026',
    items: [
      <><strong>Maintenance</strong> &mdash; internal tooling only; nothing about the app changes. The tool that measures how much of the code the test suite exercises, <code>@vitest/coverage-v8</code>, was named in the lockfile only as an optional companion of the test runner and had no install entry of its own &mdash; so a clean checkout never installed it and coverage could not be measured from a fresh clone. It is now declared as a development dependency in its own right, pinned exactly (4.1.5) because the package requires an exact match with the installed test runner. No new script and no new configuration were added. All 1323 tests pass; lint, type-check and the production build are clean.</>,
    ],
  },
  {
    version: '0.28.0',
    date: 'August 12, 2026',
    items: [
      <>
        <strong>Added</strong> &mdash; you can now choose the date the &ldquo;today&rdquo; line is
        drawn at. A date box sits beside the Show Today&rsquo;s Date toggle in Chart Settings.
        Leave it empty and nothing changes. Put a date in it &mdash; an upcoming sprint review,
        say &mdash; and the line moves there, with that date printed above it. Useful when a
        chart is prepared days before it is presented.
      </>,
      <>
        <strong>Unchanged</strong> &mdash; Date Prepared still reports the real date the chart was
        made. The two are separate on purpose: one says when the chart was drawn, the other says
        what point in the plan it describes.
      </>,
      <>
        <strong>Changed</strong> &mdash; with a date chosen, the legend reads &ldquo;Status
        Date&rdquo; rather than &ldquo;Today&rsquo;s Date&rdquo;, so a chart never shows a future
        date labelled as today next to a Date Prepared showing the real one. With no date chosen
        the legend is unchanged.
      </>,
      <>
        <strong>Added</strong> &mdash; a note appears if the chosen date falls outside the span the
        chart covers, where no line can be drawn. Previously such a date would simply vanish with
        no explanation.
      </>,
      <>
        <strong>Added</strong> &mdash; snapshots freeze the status date they were saved with and go
        on drawing the line where it was when the plan was captured. Older snapshots, and any saved
        without a status date, still draw at the real current date &mdash; they never inherit a date
        chosen later.
      </>,
      <>
        <strong>Fixed</strong> &mdash; emptying <em>all five</em> boxes under Settings &rarr; Default
        Legend Labels now restores the default names. Previously the old names were written back over
        the top and reappeared on the next reload; clearing only some of them always worked. A saving
        rule could add a setting but never remove one. Dating from v16.2, and found because the new
        status date would have had the same flaw.
      </>,
    ],
  },
  {
    version: '0.27.21',
    date: 'August 4, 2026',
    items: [
      <>
        <strong>Fixed</strong> &mdash; the browser tab now shows a name as soon as the page
        arrives, instead of the web address until the app finished loading. Anything that reads
        a page without running it &mdash; search engines, link previews, a screen reader
        announcing the page, the monitoring that checks the site is up &mdash; previously found
        nothing to go on.
      </>,
      <>
        <strong>Fixed</strong> &mdash; the page description and the tab icon were missing from
        that first page for the same reason, and now arrive with it too.
      </>,
      <>
        <strong>Changed</strong> &mdash; the tab reads &ldquo;GanttApp&trade; &mdash; Split-bar
        Gantt charts for visualizing release uncertainty&rdquo;, matching how the other SPERT®
        Suite apps name themselves. The version number that used to sit in the tab is gone; it
        remains in the footer and on this tab.
      </>,
      <>
        <strong>Added</strong> &mdash; a check that keeps the title where the first page can
        reach it. It was deliberately broken twice before being trusted.
      </>,
    ],
  },
  {
    version: '0.27.20',
    date: 'August 2, 2026',
    items: [
      <>
        <strong>Changed</strong> &mdash; licensing only. Nothing in the app changed &mdash; it
        behaves identically to v0.27.19.
      </>,
      <>
        <strong>Changed</strong> &mdash; the conditions attached to this project&apos;s licence
        now number six rather than four, and each follows the wording of the standard licence
        itself rather than paraphrasing it. What the licence permits is unchanged: anyone may
        still use, study, modify and share this software freely.
      </>,
      <>
        <strong>Added</strong> &mdash; the author&apos;s name may not be used to endorse or
        promote a product built from this software without permission. The project&apos;s
        trademarks are protected whether the licence mentions them or not, but a personal name
        has no such protection, and another condition requires that name to stay in the source
        code.
      </>,
      <>
        <strong>Added</strong> &mdash; anyone who resells this software with a warranty or
        support contract of their own covers any liability those promises impose on the
        original author.
      </>,
      <>
        <strong>Changed</strong> &mdash; the condition covering on-screen credit used to require
        any modified version with a user interface to display a notice. The standard licence
        permits requiring that existing notices be preserved, not that new ones be created, so
        a condition reaching past that could simply be deleted by whoever received it. It now
        requires that where a modified version already shows legal notices, the original
        author&apos;s name is kept among them.
      </>,
      <>
        <strong>Changed</strong> &mdash; a modified version may no longer misrepresent where
        this software came from, and the trademark condition now says plainly that naming this
        project to describe honestly what a fork was derived from is not itself prohibited,
        provided it does not suggest this project endorses the result.
      </>,
    ],
  },
  {
    version: '0.27.19',
    date: 'July 31, 2026',
    items: [
      <>
        <strong>Changed</strong> &mdash; tooling only. Nothing in the app changed &mdash; it
        behaves identically to v0.27.18.
      </>,
      <>
        <strong>Changed</strong> &mdash; the release checks now cover all three copies of this
        changelog, not just one. This project keeps its version history in the file alongside
        the source, in a served copy, and here inside the app. Only the first was ever checked,
        which is how seventeen versions went missing from it before they were transcribed back.
      </>,
    ],
  },
  {
    version: '0.27.18',
    date: 'July 31, 2026',
    items: [
      <>
        <strong>Changed</strong> &mdash; tooling only. Nothing in the app changed &mdash; it
        behaves identically to v0.27.17.
      </>,
      <>
        <strong>Changed</strong> &mdash; the automated release checks now read the Node version
        this repository pins, from the file kept alongside the source, rather than a version
        written directly into the checks themselves. The two were free to disagree, and did.
      </>,
    ],
  },
  {
    version: '0.27.17',
    date: 'July 31, 2026',
    items: [
      <>
        <strong>Changed</strong> &mdash; record-keeping only. Nothing in the app changed &mdash;
        it behaves identically to v0.27.16.
      </>,
      <>
        <strong>Changed</strong> &mdash; the last thirteen releases that were listed here in the
        app but missing from the changelog file kept alongside the source code &mdash; v11.1
        through v13.9, and v0.22.0 &mdash; have now been copied across. The two records are
        complete and identical for the first time, covering all 104 releases back to v1.0.
      </>,
    ],
  },
  {
    version: '0.27.16',
    date: 'July 31, 2026',
    items: [
      <>
        <strong>Changed</strong> &mdash; record-keeping only. Nothing in the app changed &mdash;
        it behaves identically to v0.27.15.
      </>,
      <>
        <strong>Changed</strong> &mdash; four releases from January 2026, v3.1 through v3.4, have
        always been listed here in the app but had never been written into the changelog file
        kept alongside the source code. They have now been copied across word for word. Thirteen
        more are still outstanding; they are tracked automatically, so they cannot quietly be
        forgotten.
      </>,
    ],
  },
  {
    version: '0.27.15',
    date: 'July 30, 2026',
    items: [
      <><strong>Changed</strong> &mdash; Release-process work only. Nothing in the app itself changed &mdash; it behaves identically to v0.27.14.</>,
      <>Every proposed change is now checked automatically before it can be merged: the full test suite, the linter, a production build, and a check that the version number agrees everywhere it appears. This is the first automated checking this project has ever had &mdash; previously a green checkmark meant only that a preview had been built, not that the 1,250 tests had been run, because nothing ran them.</>,
      <>A test that had to be hand-edited on every single release no longer does. It listed the newest 28 versions by position and had to be renumbered each time a release was added. It now checks the underlying rule instead &mdash; that every entry in this changelog appears on the page, in order &mdash; which covers all 101 entries and needs no maintenance.</>,
      <>Added automatic checks that this changelog stays consistent across the three places it is kept, that the license file still matches the canonical copy shared across the suite, and that every file the app links to actually exists.</>,
    ],
  },
  {
    version: '0.27.14',
    date: 'July 29, 2026',
    items: [
      <><strong>Changed</strong> &mdash; The license file now reserves the SPERT&reg; brand. It has always required that the original author be credited, but it said nothing about the brand name itself &mdash; which left room to read the licence&rsquo;s freedom to copy and modify the code as carrying the name along with it. That was never the intent. Two clauses were added: the first names &ldquo;SPERT&rdquo;, &ldquo;Statistical PERT&rdquo; and &ldquo;Estimation Made Easy&rdquo; as registered trademarks and &ldquo;GanttApp&rdquo; and &ldquo;MyScrumBudget&rdquo; as common-law trademarks, and grants no right to use any of them; the second requires anyone who modifies the app to release it under a different name. The effect is that the code is still free to take, change and share, credit to the original author still has to travel with it, and the brand does not.</>,
      <><strong>Fixed</strong> &mdash; This repository was not actually shipping the GNU GPL v3. The <code>LICENSE</code> file held only a short summary and a link to gnu.org &mdash; 48 lines, with none of the licence&rsquo;s 17 operative sections present. It now carries the complete 726-line licence, as GPL v3 Section 4 requires. The additional terms were also an older, weaker wording that left out both the ban on replacing the author&rsquo;s name with someone else&rsquo;s and the requirement that the credit appear somewhere visible in the interface.</>,
      <>Nothing in the app itself changed &mdash; this release only edits the license file.</>,
    ],
  },
  {
    version: '0.27.13',
    date: 'July 29, 2026',
    items: [
      <><strong>Fixed</strong> &mdash; Shared project members showed a raw internal account ID instead of a name or email address. This affected anyone added through an emailed invitation who had used another SPERT&reg; Suite app but had never personally signed into GanttApp. The member list now falls back to the shared suite-wide profile, so the name or email appears immediately &mdash; including for members added before this release. Nothing needs to be re-invited.</>,
    ],
  },
  {
    version: '0.27.12',
    date: 'July 25, 2026',
    items: [
      <><strong>Security</strong> &mdash; Raised the <code>postcss</code> override floor <code>^8.5.10</code> &rarr; <code>^8.5.18</code> (resolves to 8.5.23), clearing GHSA-r28c-9q8g-f849 (PostCSS path traversal in previous-source-map auto-loading, high). This was the only advisory reaching the production bundle &mdash; <code>next</code> was flagged solely for depending on the vulnerable <code>postcss</code>. Shipped-side audit (<code>npm audit --omit=dev</code>) is back to 0. No app behavior changes.</>,
    ],
  },
  {
    version: '0.27.11',
    date: 'July 23, 2026',
    items: [
      <><strong>Maintenance</strong> &mdash; jsdom 29.0.2 &rarr; 29.1.1 (routine, past the 60-day soak window). Test environment only (vitest <code>environment: &apos;jsdom&apos;</code>) &mdash; not in the production bundle. All 1247 tests pass. No app behavior changes.</>,
    ],
  },
  {
    version: '0.27.10',
    date: 'July 23, 2026',
    items: [
      <><strong>Security</strong> &mdash; Dev-tooling cleanup (no shipped-bundle impact). <code>firebase-tools</code> 15.22.1 &rarr; 15.24.0, then a non-force <code>npm audit fix</code> sweep clears the in-range transitives &mdash; the critical <code>tar</code> and the high <code>brace-expansion</code> / <code>js-yaml</code> / <code>fast-uri</code> plus low <code>body-parser</code> (total 13 &rarr; 8). The 8 remaining are dev-only with no forward fix (the firebase-tools OpenTelemetry/pubsub/gaxios/uuid/@hono/MCP-SDK cluster + <code>esbuild</code> Windows-dev-server low); none ship to production (<code>npm audit --omit=dev</code>: 0). No app behavior changes.</>,
    ],
  },
  {
    version: '0.27.9',
    date: 'July 23, 2026',
    items: [
      <><strong>Security</strong> &mdash; Shipped-side dependency update. <code>next</code> 16.2.9 &rarr; 16.2.11 (high-severity advisory cluster; <code>eslint-config-next</code> co-bumped to 16.2.11), the <code>protobufjs</code> override floor <code>^7.6.3</code> &rarr; <code>^7.6.5</code> (clears a DoS advisory on the Firebase SDK&apos;s copy), and a new <code>sharp</code> override <code>^0.35.0</code> (clears the inherited libvips CVEs; the <code>next</code> bump alone doesn&apos;t lift it since next still pins <code>sharp ^0.34.5</code>). sharp is an unused optional dependency here (no <code>next/image</code>). The next advisories aren&apos;t structurally reachable in this Pages-Router app; taken for currency and a clean scan. No app behavior changes.</>,
    ],
  },
  {
    version: '0.27.8',
    date: 'July 4, 2026',
    items: [
      <><strong>UX</strong> &mdash; Release dates now read chronologically everywhere on the Releases tab. The <em>Most Likely</em> date input moved between <em>Early Finish</em> and <em>Late Finish</em> in the Add/Edit release form (matching the chart, where the Most Likely line renders between the early and late boundaries), and its label now spells out <em>(Optional)</em>. Saved release rows show the same order &mdash; Start, Early, Most Likely, Late &mdash; with the former &ldquo;ML:&rdquo; abbreviation spelled out as &ldquo;Most Likely:&rdquo;. No data-model or chart changes.</>,
    ],
  },
  {
    version: '0.27.7',
    date: 'June 28, 2026',
    items: [
      <><strong>Security</strong> &mdash; Standardized the <code>postcss</code> override to a caret range (<code>8.5.10</code> &rarr; <code>^8.5.10</code>), floating the single hoisted copy to <code>postcss</code> 8.5.16. Keeps GHSA-qx2v-qp2m-jg93 (PostCSS XSS, <code>postcss &lt;8.5.10</code>) closed while taking future 8.5.x patches and matching the rest of the SPERT suite. No app behavior changes.</>,
    ],
  },
  {
    version: '0.27.6',
    date: 'June 25, 2026',
    items: [
      <><strong>Maintenance</strong> &mdash; Adopted <strong>Node 24 LTS</strong>: <code>@types/node</code> 22.19.15 &rarr; 24.12.2, <code>engines.node</code> 22.x &rarr; 24.x, and <code>.nvmrc</code> 22 &rarr; 24, matching the Vercel build/runtime setting. All deps support Node 24; type definitions now match the runtime. Next bump: 26.x ~December 2026. No app behavior changes.</>,
    ],
  },
  {
    version: '0.27.5',
    date: 'June 25, 2026',
    items: [
      <><strong>Maintenance</strong> &mdash; jsdom updated 27.4.0 &rarr; 29.0.2 (two-major; test environment only, not shipped to production). Introduces <code>undici</code> 6.27.0 as a transitive dep. All 1245 tests pass under jsdom 29. No behavior changes.</>,
    ],
  },
  {
    version: '0.27.4',
    date: 'June 25, 2026',
    items: [
      <><strong>Maintenance</strong> &mdash; TypeScript updated 5.9.3 &rarr; 6.0.3. Dev-time type checker only &mdash; SWC compiles the bundle, so no runtime impact. TS 6.0 deprecates the <code>es5</code> target (fully removed in 7.0); the project&apos;s es5 target is retained via a new <code>ignoreDeprecations: &quot;6.0&quot;</code> opt-in in tsconfig. <code>@typescript-eslint</code> 8.62.0 admits 6.0.3 (no override needed). No behavior changes.</>,
    ],
  },
  {
    version: '0.27.3',
    date: 'June 25, 2026',
    items: [
      <><strong>Maintenance</strong> &mdash; react and react-dom updated 19.2.4 &rarr; 19.2.5 (patch; 77 days soaked). They move as an atomic pair; <code>@types/react</code> and <code>@types/react-dom</code> held. No behavior changes.</>,
    ],
  },
  {
    version: '0.27.2',
    date: 'June 25, 2026',
    items: [
      <>
        <strong>Security</strong> &mdash; Dependency security update: next 16.2.9 (high CVE
        cluster), vite 7.3.5 (two high Windows dev-server advisories), firebase 12.12.1
        (clears protobufjs critical; @grpc/grpc-js high expected to clear via float),
        firebase-tools 15.22.1 (js-yaml CVE). postcss and protobufjs overrides added.
        eslint-config-next co-bumps to 16.2.9; vitest to 4.1.5. No runtime behavior changes.
      </>,
    ],
  },
  {
    version: '0.27.1',
    date: 'June 19, 2026',
    items: [
      <><strong>Dependency security</strong> &mdash; Targeted dev-dependency security update closing four CVEs flagged by the SPERT&reg; Story Map v0.46.2 audit. <code>vitest</code> and <code>vite</code> are test tooling only and never ship to production, so there is zero runtime, app-behavior, or user-facing change. All 1245 tests pass on the new toolchain; production build and lint are clean. Node.js stays pinned at v22 LTS</>,
      <><strong>vitest 4.0.18 &rarr; 4.1.4</strong> &mdash; Closes GHSA-5xrq-8626-4rwp (<strong>Critical</strong>) &mdash; Vitest UI server arbitrary file read and execute</>,
      <><strong>vite 7.3.1 &rarr; 7.3.2</strong> &mdash; Closes GHSA-p9ff-h696-f583 (High) arbitrary file read via the dev-server WebSocket, GHSA-v2wj-q39q-566r (High) <code>server.fs.deny</code> bypass via queries, and GHSA-4w7w-66w2-5vf9 (Moderate) path traversal in optimized-deps <code>.map</code> handling</>,
      <><strong>Mechanism</strong> &mdash; <code>vite</code> is transitive (pulled by <code>vitest</code> and <code>@vitejs/plugin-react</code>), not a direct dependency. Bumping vitest to 4.1.4 did not move vite on its own: vitest@4.1.4 declares a wide <code>^6.0.0 || ^7.0.0 || ^8.0.0</code> vite range that the locked 7.3.1 already satisfied, and vite&apos;s <code>latest</code> dist-tag is now 8.x, so normal resolution would never select 7.3.2. vite is therefore pinned to exactly 7.3.2 through a package.json <code>overrides</code> entry, which forces the patched build across the whole tree while keeping vite out of <code>dependencies</code> and <code>devDependencies</code></>,
      <><strong>Deferred (intentional)</strong> &mdash; vite GHSA-fx2h-pf6j-xcff and GHSA-v6wh-96g9-6wx3 remain open. Both are Windows-only and are first fixed in vite 7.3.5, which has not yet cleared the 60-day stability window; the bump is scheduled as a follow-up around July 31, 2026. At that point the <code>overrides</code> pin moves from 7.3.2 to 7.3.5 and the remaining vite advisory node clears entirely</>,
    ],
  },
  {
    version: '0.27.0',
    date: 'May 25, 2026',
    items: [
      <><strong>Security (E1 / F1/F3 / E2-gap &mdash; CRITICAL)</strong> &mdash; Three sign-out correctness gaps closed. (1) <strong>Externally-revoked sessions</strong> (<code>onAuthStateChanged(null)</code> firing from a token expiry, an admin revoke, or sign-out in another tab) now run the full cleanup chain instead of leaving the cloud service alive and the previous user&apos;s data in memory. (2) The combined <code>!firebaseUser || !db</code> branch is <strong>split</strong>: the partial-config case (Auth available, Firestore not) preserves prior behavior; only true revocation runs cleanup. (3) <code>ganttAppData</code> and <code>ganttAppSnapshots</code> are <strong>cleared from <code>localStorage</code></strong> on cloud sign-out, closing the shared-browser path where the next user&apos;s cloud-mode switch would have read those keys and uploaded the previous user&apos;s data into their Firestore account</>,
      <><strong>Bug fix (I1 &mdash; HIGH)</strong> &mdash; Real-time releases data-loss guard now fires only on the <strong>first snapshot per project per cloud session</strong>. A <code>Set&lt;string&gt;</code> sentinel at <code>AppDataProvider</code> scope (survives subscription re-mounts; clears on storage change) tracks seen projects. Sentinel mutation placed outside the <code>setData</code> updater for React StrictMode correctness. Previously the guard blocked every empty snapshot, indefinitely preventing legitimate collaborator deletions from propagating</>,
      <><strong>Bug fix (I2 &mdash; HIGH)</strong> &mdash; <code>permission-denied</code> on a real-time subscription now (1) prunes the revoked project from driver <code>lastSavedState</code> and <code>pendingData</code> before dispatching the eviction event &mdash; closing an infinite save-fail loop where the next diff treated the revoked project as &ldquo;removed&rdquo; and re-attempted writes to its now-inaccessible subcollections; (2) evicts the project and its releases from <code>AppDataContext</code>; (3) evicts snapshots from <code>useSnapshots</code>. One in-flight save to the revoked project&apos;s subcollections may still surface a single permission-denied toast before the pruned state takes effect</>,
      <><strong>Bug fix (A3 &mdash; HIGH)</strong> &mdash; Eight global text inputs (<em>Prepared By</em>, the five <em>Default Legend Labels</em>, and <em>Export Attribution</em> name + identifier) now commit to cloud storage <strong>on blur, Enter, or tab-away</strong> (component unmount) via the new <code>useBufferedField</code> shared hook. Escape reverts the draft without committing. Previously: one Firestore write per keystroke, trailing-space trim mid-input, and a silent data-loss bug where tab-navigating away from Settings dropped the in-progress edit. Inline chart label editors are intentionally <strong>deferred</strong> &mdash; they are per-project (shared with collaborators) and need different conflict-resolution semantics</>,
      <><strong>Bug fix (I1a &mdash; HIGH)</strong> &mdash; <strong>User-switch race guard</strong> added to the <code>subscribeToProject</code> success callback, after each async boundary in <code>loadAppData</code> and <code>loadSnapshots</code>, and inside <code>executeSave</code> (the save-side guard prevents an infinite save-fail loop if a debounced save fires after a different user has signed in). The driver now refuses to deliver stale data or attempt writes when <code>auth.currentUser.uid</code> no longer matches its construction-time <code>uid</code></>,
      <><strong>Reliability (D1 &mdash; HIGH)</strong> &mdash; Save debounce reduced from 500&thinsp;ms to 200&thinsp;ms</>,
      <><strong>Reliability (D2 &mdash; HIGH)</strong> &mdash; <code>pagehide</code> listener added alongside <code>beforeunload</code> for pending-write flushing. Both handlers use distinct function references and are idempotent. <code>pagehide</code> also fires on bfcache entry, so mobile Safari users no longer lose unsaved edits when switching apps</>,
      <><strong>Bug fix (J1/J2 &mdash; MEDIUM)</strong> &mdash; <code>loading</code> now resets to <code>true</code> at the start of every storage load cycle, closing a race where the import fast-path gate (<code>!appDataLoading</code>) was sticky-false during invitation-claim reloads and storage swaps</>,
      <><strong>Maintenance (K2 &mdash; LOW)</strong> &mdash; <code>schemaVersion: 1</code> included in every Firestore user-settings write; read-side migration hook added in <code>userSettingsToAppData</code> (warns on unknown future versions). Snapshot documents deferred to a future pass</>,
      <><strong>Architecture</strong> &mdash; New <code>ganttapp:project-revoked</code> CustomEvent (app-scoped) dispatched only by <code>FirestoreGanttStorageServiceImpl</code> on <code>permission-denied</code>. Handled by <code>AppDataContext</code> (gated on cloud mode) and <code>useSnapshots</code> (ungated &mdash; driver is the sole dispatcher; avoids a <code>useStorage()</code> dependency cascade). <code>dispose()</code> gains an explicit <code>if (this.disposed) return</code> guard for cleaner double-cleanup semantics</>,
      <><strong>Tests</strong> &mdash; +25 net. New shared cloud-mode harness in <code>AppDataContext.cloud.test.tsx</code> covering I1, I2, and J1/J2 paths. New <code>StorageContext.cloud.test.tsx</code> covering cloud-mode sign-out cleanup. New <code>useBufferedField.test.ts</code>. Driver gets new I1a uid-guard tests, I2 pruning regression, D1/D2 timing tests. Existing component tests updated to add the blur step where commit assertions previously fired on change. Suite total: 1220 &rarr; 1245</>,
    ],
  },
  {
    version: '0.26.1',
    date: 'May 24, 2026',
    items: [
      <><strong>About page polish</strong> &mdash; Renamed the QRG download button from <em>Download Quick Reference Guide (PDF)</em> to <em>Open Quick Reference Guide (PDF)</em> so the label matches the canonical convention used across the SPERT&reg; Suite (Forecaster, MyScrumBudget, AHP, Story Map, Scheduler). The PDF target is unchanged &mdash; still opens <code>/GanttApp_Quick_Reference_Guide.pdf</code> in a new tab</>,
    ],
  },
  {
    version: '0.26.0',
    date: 'May 21, 2026',
    items: [
      <><strong>Bug fix (cloud mode, CRITICAL)</strong> &mdash; Both import fast paths are now gated on local storage mode. In cloud mode, the import preview is always shown regardless of conflict count. Prevents silent duplicate projects during the post-sign-in Firestore hydration window when <code>listAppData()</code> returns a stale empty snapshot</>,
      <><strong>Bug fix (default decisions)</strong> &mdash; ID-conflict projects now default to <em>Skip</em>, not conditionally <em>Replace</em>. Matching names is not evidence that an import is newer than the workspace &mdash; a user who exported a backup, did more work, then imported the older file would silently lose the newer work. Users must explicitly select <em>Replace</em> to overwrite an existing project</>,
      <><strong>Bug fix (copy collision)</strong> &mdash; Import &lsquo;copy&rsquo; decisions now use collision-safe <code>(2)</code>, <code>(3)</code>, <code>(4)</code>, ... iteration up to <code>(99)</code>. Previously, importing the same file twice via &lsquo;copy&rsquo; produced two projects both named &ldquo;Foo (2)&rdquo; with no distinguishing label. The new iteration reserves names in a <code>usedNames</code> Set so each copy in the same batch (and across re-imports) gets a unique suffix</>,
      <><strong>Reliability</strong> &mdash; Both apply functions now use <code>try/finally &#123; setApplying(false) &#125;</code>, guaranteeing the UI is never permanently locked after an unexpected throw. <code>applyingRef</code> (<code>useRef</code>) added to both apply functions as a same-tick reentrancy guard, preventing double-apply on rapid Confirm clicks. <code>handleConfirmMerge</code> and <code>handleConfirmReplaceAll</code> gain belt-and-suspenders <code>if (applying) return</code> UI-layer guards</>,
      <><strong>Reliability</strong> &mdash; <code>readerPendingRef</code> guard added to <code>handleImport</code>: a second file pick while the first reader is in flight is silently ignored. The <code>&lt;input type=&quot;file&quot;&gt;</code> is also disabled immediately on first pick</>,
      <><strong>UX</strong> &mdash; Stale error banner AND stale preview from a prior pick are both cleared at the start of a new file pick, before any processing. Picking a new valid file after a prior failed/abandoned pick no longer renders the old dialog over the new flow</>,
      <><strong>Refactor</strong> &mdash; Smart Import state machine extracted from <code>ProjectsTab.tsx</code> to a new <code>useImportState()</code> hook in <code>src/features/projects/hooks/</code>. ProjectsTab becomes a thin composition layer: the hook owns all import state (preview, banner, applying, replace-confirm), all transitions, and all handlers; ProjectsTab only renders the JSX shell and wires hook callbacks to UI elements. The state machine is now testable via <code>renderHook</code> without going through the full component tree</>,
      <><strong>Refactor</strong> &mdash; <code>applyImportDecisions</code> signature change: now accepts pre-computed <code>conflicts: ImportConflict[]</code> as the 5th parameter, eliminating the internal re-detection call. Callers compute conflicts once at preview-build time and pass the result through. <code>resolvedAction</code> renamed to <code>resolvedOutcome</code> to clarify that the return value includes the synthetic <em>&lsquo;added&rsquo;</em> classification. <code>normalizeProjectName(name)</code> extracted as a shared helper (trim, lowercase, NFC) and used internally by <code>detectImportConflicts</code></>,
      <><strong>Accessibility</strong> &mdash; <code>ImportPreviewSection</code>: outer container gets <code>role=&quot;region&quot;</code> with <code>aria-labelledby</code> pointing at the &ldquo;Review import&rdquo; heading. Heading receives programmatic focus on mount (with <code>tabIndex=&#123;-1&#125;</code> to keep it out of the Tab cycle). Escape key now dismisses the preview, suppressed while applying. Per-conflict containers get <code>role=&quot;radiogroup&quot;</code> with the conflict description as the labelled-by target. Action buttons (Confirm Merge / Replace All Data / Cancel) get <code>aria-busy</code> bound to the applying state</>,
      <><strong>Tests</strong> &mdash; New <code>useImportState.test.ts</code> with 21 <code>renderHook</code> cases covering: parse errors, fast paths + cloud guard, preview/decision flow, drift abort, applying-state lifecycle (success + failure paths), same-tick reentrancy guards (split into ref-based + state-based), <code>readerPendingRef</code>, decision-state management (Map clone, mode toggle preserves decisions), <code>handleConfirmReplaceAll</code> flow + double-click guard, Cancel returns to preview state intact. Plus 4 new collision tests in <code>export.test.ts</code>. Test count: 1197 &rarr; 1220 (+23)</>,
      <><strong>SPEC_DEVIATIONS</strong> &mdash; New <code>docs/SPEC_DEVIATIONS.md</code> tracks Level 4 import-spec deferred items: SD-1 (React Context closure boundary), SD-2 (<code>selectedProjectId</code> non-atomic remap), SD-5 (coarse-grain abort vs per-decision graceful fallback), SD-6 (<code>cloneProject</code> not reused in copy path due to owner semantics), SD-7 (<code>aria-busy</code> observability gap on Replace-All path; needs <code>flushSync</code>). SD-3 (collision-safe copy) and SD-4 (default &lsquo;Replace&rsquo; reversion) are resolved in this release</>,
      <><strong>Note (cloud mode)</strong> &mdash; The import success banner reflects the in-memory merge result. Firestore commit completes within ~500 ms via the debounced auto-save. Banner counts are optimistic in cloud mode</>,
    ],
  },
  {
    version: '0.25.0',
    date: 'May 10, 2026',
    items: [
      <><strong>UX</strong> &mdash; <strong>Releases tab right-side controls upgraded to the shared icon family.</strong> The per-release <strong>Edit</strong> and <strong>Duplicate</strong> text buttons are replaced with the same icon buttons used on the Projects tab &mdash; <code>PencilIconButton</code> (blue) and <code>CloneIconButton</code> (violet) &mdash; in <strong>Edit, Duplicate, Delete</strong> order matching the Projects tab. The existing <code>TrashIconButton</code> stays put. Tighter row, less visual noise, full cross-page consistency</>,
      <><strong>UX</strong> &mdash; <strong>Vertical divider</strong> (1&times;20 px) sits to the left of the icon trio, separating the <strong>Show</strong> checkbox + <strong>Status</strong> dropdown (settings) from the action icons. Reads as <em>&ldquo;settings | actions.&rdquo;</em> No empty slot &mdash; on Projects the divider separates a fixed-width share slot from the icons; on Releases there&apos;s no equivalent owner-only action, so the divider sits directly left of Edit</>,
      <><strong>Component</strong> &mdash; <strong>New <code>PencilIconButton.active</code> prop.</strong> When <code>true</code>, the button renders its hover state permanently (blue icon + blue tint + blue ring) so the row currently being edited stays visibly marked even when the cursor moves away &mdash; preserving the &ldquo;this is the active edit&rdquo; cue that the old solid-blue text button provided. <code>disabled</code> overrides <code>active</code>. Backwards-compatible: prop defaults to <code>false</code>, so existing call sites (Projects tab edit pencil) are unchanged</>,
    ],
  },
  {
    version: '0.24.0',
    date: 'May 10, 2026',
    items: [
      <><strong>Feature</strong> &mdash; <strong>Smart Import with per-project conflict resolution.</strong> The old binary import dialog (replace-all OR additive merge-with-skip) is replaced by an inline preview between the toolbar and the project list. Pick a file, see every conflicting project, choose <em>Keep existing, ignore imported</em> / <em>Add as a copy</em> / <em>Replace existing with imported</em> per project, then Confirm. The previous flow silently skipped any project whose ID matched an existing one &mdash; a surprise when round-tripping a backup with renames or hitting coincidental name collisions. The new flow surfaces every conflict and gives full control</>,
      <><strong>Feature</strong> &mdash; <strong>Dual conflict detection.</strong> Conflicts are detected by ID match (<em>same project</em>) AND by name match (<em>same name, different origin</em>) using a case-insensitive, trimmed comparison. ID conflicts show both names side-by-side so renames since export are visible at a glance. Two existing projects sharing a name are resolved by first-match in array order</>,
      <><strong>Feature</strong> &mdash; <strong>Smarter ID-conflict defaults.</strong> When the existing and incoming names match (the round-trip backup case), the default is <em>Replace</em>. When the names differ (records have diverged), the default is <em>Skip</em> &mdash; preserve the existing version. Name-only conflicts default to <em>Add as a copy</em>. Defaults populated synchronously when the preview opens; user can change any decision before confirming</>,
      <><strong>Feature</strong> &mdash; <strong>Two fast paths.</strong> A <code>ganttapp-project-export</code> file with zero conflicts applies immediately with no preview. A full-workspace replace into a fresh empty workspace also applies immediately, no preview, no modal &mdash; gated on <code>!appDataLoading</code> so a still-loading workspace cannot be silently clobbered</>,
      <><strong>Feature</strong> &mdash; <strong>Mode toggle for full-workspace files.</strong> <code>ganttapp-all-projects</code> and legacy files render a Merge / Replace All toggle in the preview. Merge mode shows the per-project conflict UI plus a hint: <em>&ldquo;Workspace settings (colors, attribution) are not imported in Merge mode. Switch to Replace All to restore them.&rdquo;</em> Replace All mode hides the conflict list and routes through the existing <code>ConfirmDialog</code> modal. Toggling mode does not reset per-project decisions</>,
      <><strong>Reliability</strong> &mdash; <strong>Dual stale-data guards.</strong> If your workspace changes while the preview is open (e.g., a peer edits a shared project in cloud mode), the import aborts with a clear banner: <em>&ldquo;The workspace changed while the preview was open. Please review your import again.&rdquo;</em> Two checks &mdash; one pre-async (cheap, catches the common non-cloud case) and one post-<code>loadSnapshots</code> (authoritative, catches the real-time-sync window) &mdash; both abort cleanly without writing partial data</>,
      <><strong>Reliability</strong> &mdash; <strong>Slot-preserving Replace.</strong> When you Replace an existing project, the new project takes the same array index as the old one. Cloud writes are not falsely flagged as reorders, and ownership (<code>existingProject.owner</code>) is preserved on the slot. If the existing project had no owner (local mode), the imported record stays unowned &mdash; no fabricated UIDs</>,
      <><strong>Reliability</strong> &mdash; <strong>Apply-state safety.</strong> While an import is being applied, the Confirm / Replace All / Cancel buttons, the mode selector, and the toolbar Import button (label <em>and</em> <code>&lt;input type=&quot;file&quot;&gt;</code>) are all disabled. Picking a new file mid-flow dismisses any open Replace-All modal cleanly</>,
      <><strong>UX</strong> &mdash; Success and error banners (<code>role=&quot;status&quot;</code> / <code>role=&quot;alert&quot;</code>) replace all <code>alert()</code> popups in the import flow. Explicit Dismiss button; no auto-fade. Success banner reports exact counts: <em>&ldquo;2 projects added, 1 copied, 1 replaced.&rdquo;</em></>,
      <><strong>Refactor</strong> &mdash; <code>mergeImportedProjects</code> retired in favor of the new <code>applyImportDecisions(existing, incoming, existingSnapshots, decisions, idGenerator?)</code>. New helpers <code>detectImportConflicts</code> and <code>conflictsEqual</code> are exported from <code>export.ts</code> and directly unit-tested. <code>MAX_NAME_LENGTH</code> is now exported from <code>validation.ts</code> for downstream consumers. Inline preview UI extracted as <code>ImportPreviewSection</code> in its own file. Test count: 1161 &rarr; 1195 (net +34)</>,
    ],
  },
  {
    version: '0.23.1',
    date: 'May 10, 2026',
    items: [
      <><strong>UX</strong> &mdash; <strong>Matching colored hover ring on the four per-tile icon buttons.</strong> The v0.23.0 <code>ShareIconButton</code> introduced the soft colored ring pattern (cyan <code>box-shadow</code>) and the pre-existing Trash / Pencil / Export / Clone buttons looked subdued by comparison &mdash; only their tinted background appeared on hover, no ring. Each now renders its own colored ring on hover/focus: Trash red <code>rgba(239,68,68,0.5)</code>, Pencil blue <code>rgba(0,112,243,0.5)</code>, Export green <code>rgba(16,185,129,0.5)</code>, Clone violet <code>rgba(139,92,246,0.5)</code></>,
      <><strong>UX</strong> &mdash; Each transition extended from <code>&apos;background 0.12s ease&apos;</code> to <code>&apos;background 0.12s ease, box-shadow 0.12s ease&apos;</code> so the ring fades in alongside the background tint rather than snapping in. Icon stroke color, hover background, and disabled handling are unchanged from v0.23.0</>,
    ],
  },
  {
    version: '0.23.0',
    date: 'May 10, 2026',
    items: [
      <><strong>UX</strong> &mdash; New <code>ShareIconButton</code> replaces the text-based Share button on each project tile. Borderless, grayscale at rest, and turns cyan (<code>#06b6d4</code>) with a soft cyan ring (<code>box-shadow</code>) on hover &mdash; matching the v17.1 / v19.0 grayscale-at-rest icon-button family. Glyph is a user-plus (person silhouette + crosshair plus sign)</>,
      <><strong>UX</strong> &mdash; <strong>Clickable project tile.</strong> The middle region of every project tile (project name + release-count + finish-date metadata) is now its own <code>&lt;button&gt;</code> that navigates to the Releases tab on click. While the cursor is over the clickable middle region the <strong>entire tile</strong> tints faint teal (<code>#f0fdfa</code> light / <code>rgba(20,184,166,0.10)</code> dark &mdash; matched to the SPERT brand teal <code>#14b8a6</code>) &mdash; drag handle, share slot, divider, and icon buttons all included &mdash; so the affordance reads at a glance even though the icons themselves are not part of the click target. Move off the middle region and the tile returns to grayscale. The button sits as a flex-1 sibling between the drag handle and the icon group, so clicks on the icons cannot bubble into the tile click. The &ldquo;View Releases&rdquo; text button has been deleted; the action lives entirely in the tile gesture now. <code>aria-label=&ldquo;Open releases for &#123;project.name&#125;&rdquo;</code> gives screen readers a clear action name. Outer-tile <code>draggable=&#123;true&#125;</code> + drag handlers preserved verbatim</>,
      <><strong>UX</strong> &mdash; <strong>6-dot drag handle.</strong> <code>DragHandle</code> is now a 2&times;3 grid of 6 dots instead of a 3-dot vertical column. Matches the SPERT Suite (Story Map, Forecaster, CFD, AHP) convention</>,
      <><strong>UX</strong> &mdash; <strong>Drag source restricted to the handle.</strong> <code>draggable=&#123;true&#125;</code> and the drag start/end handlers moved off the outer tile and onto a wrapper around the 6-dot handle. The outer tile keeps <code>onDragOver</code> so it remains a valid drop target &mdash; you can still drop anywhere on a tile to reorder, but you can only <em>initiate</em> a drag from the handle. <code>setDragImage(tile, 12, height/2)</code> is called in <code>onDragStart</code> so the drag ghost shows the whole tile rather than just the tiny handle. Cursor map across the tile is now: <code>grab</code> only on the 6 dots &rarr; <code>default</code> on the surrounding padding &rarr; <code>pointer</code> on the clickable middle &rarr; <code>default</code> between divider and icons &rarr; <code>pointer</code> on each icon button</>,
      <><strong>UX</strong> &mdash; Per-tile icon row in <code>ProjectsTab</code> restructured into two sub-groups separated by a thin vertical divider. The left slot always reserves a fixed footprint (<code>calc(18px + 0.7rem)</code>) for the share icon and renders the button only when <code>isCloudMode &amp;&amp; user &amp;&amp; project.owner === user.uid</code>. The right group (Export, Edit, Clone, Delete) now stays pixel-aligned across owner and non-owner tiles regardless of storage mode</>,
      <><strong>UX</strong> &mdash; All five icon buttons (<code>ShareIconButton</code>, <code>ExportIconButton</code>, <code>PencilIconButton</code>, <code>CloneIconButton</code>, <code>TrashIconButton</code>) now render at <code>18&times;18</code> instead of <code>20&times;20</code> for a tighter, more refined per-tile control strip. <code>viewBox</code> is unchanged at <code>0 0 24 24</code> so strokes scale rather than crop</>,
      <><strong>Behavior</strong> &mdash; No functional changes to share, export, edit, clone, or delete flows. Click handlers, <code>aria-label</code>s, focus/blur hover handling, and disabled states are preserved verbatim</>,
    ],
  },
  {
    version: '0.22.2',
    date: 'May 9, 2026',
    items: [
      <><strong>Security</strong> &mdash; <strong>v0.22.2 security audit fixes (S1, S2, S3, S4, S5, S6, S7, S9)</strong>. App-side companion to the suite-wide Firestore rules update. No user-visible behavior changes.</>,
      <><strong>Security (S1 / S8 — HIGH)</strong> &mdash; Deleted the legacy single-email <code>shareProject()</code> helper, the dead <code>FirestoreDriver</code> class, and the <code>INVITATIONS_ENABLED === false</code> branch in <code>ShareDialog</code>. The legacy helper performed an unbounded <code>getDocs(collection(&apos;ganttapp_profiles&apos;))</code> scan that, combined with the prior <code>allow read: if isAuth()</code> rule on profiles, permitted bulk profile enumeration by any authenticated SPERT user. Bulk invitations via the <code>sendInvitationEmail</code> Cloud Function are now the only email&rarr;share path.</>,
      <><strong>Security (S3 Option A)</strong> &mdash; <code>confirmKeepLocalCopy</code> now strips each project&apos;s cloud <code>owner</code> UID before persisting to <code>localStorage</code>. The UID is meaningful only in cloud mode; in local mode it leaked the cloud user&apos;s Firebase identity into a shared-browser surface. Round-trip preserved: re-upload via <code>projectToFirestoreMeta</code> re-binds <code>owner</code> from the current user.</>,
      <><strong>Security (S5)</strong> &mdash; Cloud <code>owner</code> UID stripped from all four JSON export entry points (<code>exportData</code>, <code>exportAllProjects</code>, <code>exportSingleProject</code>, <code>exportSelectedProjects</code>) via a new <code>stripCloudIdentity()</code> helper. Exported files no longer carry the originating user&apos;s Firebase UID for cross-app correlation.</>,
      <><strong>Security (S6)</strong> &mdash; Removed <code>firebaseUser.uid</code> from the <code>claimPendingInvitations</code> failure log. Devtools and screenshares no longer expose the user&apos;s Firebase identity; server-side CF logs retain the UID via the request context for triage.</>,
      <><strong>Security (S7)</strong> &mdash; Deleted the bare <code>signOut</code> helper from <code>AuthContext</code>&apos;s public surface. All sign-out paths now route through <code>StorageContext.performSignOutWithCleanup</code> (cancelPendingSaves &rarr; runAppDataReset &rarr; dispose &rarr; mode reset &rarr; storage swap &rarr; firebaseSignOut). Eliminates a footgun where a future contributor could bypass the cleanup chain.</>,
      <><strong>Security (S9)</strong> &mdash; <code>subscribeToProject</code> error callback now unsubscribes and removes the listener from the tracking array on <code>permission-denied</code> (e.g., when the owner removes the user mid-session). Other error codes (<code>unavailable</code>, <code>deadline-exceeded</code>) remain transient and are left to the SDK&apos;s retry loop.</>,
      <><strong>Companion rules</strong> &mdash; Suite-wide <code>firestore.rules</code> deploy ships with this release: <code>ganttapp_profiles</code> tightened to <code>get</code> + <code>limit(1)</code>-constrained <code>list</code> (S1); <code>ganttapp_projects</code> create now binds <code>owner == request.auth.uid</code> (S2); <code>ganttapp_projects</code> + <code>releases</code> + <code>snapshots</code> now enforce <code>keys()</code>/<code>affectedKeys()</code> field allowlists on create/update (S4).</>,
    ],
  },
  {
    version: '0.22.1',
    date: 'May 9, 2026',
    items: [
      <><strong>Refactor</strong> &mdash; Bulk-invitation flow extracted from <code>ShareDialog.tsx</code> as an in-file <code>InvitationSection</code> component. Parent retains the members section, the legacy single-email panel, the remove-member confirm modal, and the shared <code>OwnerStatus</code> gating. The legacy panel is intentionally <em>not</em> extracted &mdash; it is marked for deletion when <code>INVITATIONS_ENABLED</code> becomes permanent</>,
      <><strong>Refactor</strong> &mdash; New <code>triggerJsonDownload(payload, filename)</code> helper in <code>export.ts</code> centralizes the Blob &rarr; URL &rarr; anchor-click &rarr; revoke sequence shared by <code>exportData</code>, <code>exportAllProjects</code>, <code>exportSingleProject</code>, and <code>exportSelectedProjects</code> &mdash; single point of change for download UX</>,
      <><strong>Refactor</strong> &mdash; New <code>listMemberProjects()</code> private method on <code>FirestoreGanttStorageServiceImpl</code> dedupes the constrained-query + defense-in-depth preamble previously inlined in <code>loadAppData</code>, <code>loadSnapshots</code>, and <code>saveSnapshots</code></>,
      <><strong>Fix</strong> &mdash; <code>useInvitationLanding</code> cloud auto-flip now logs rejected attempts and drops the banner back to <code>idle</code> (consuming <code>SESSION_KEY</code> first, symmetric with <code>dismiss()</code>) so a transient flip failure no longer leaves the user stuck in <code>pre_auth</code> indefinitely</>,
      <><strong>Fix</strong> &mdash; <code>shareProject</code> now guards <code>meta.members</code> for null before the role check &mdash; a malformed project document yields the friendly &ldquo;Only the project owner can share projects&rdquo; error rather than an unhandled <code>TypeError</code></>,
      <><strong>Fix</strong> &mdash; Firestore reads in <code>userSettingsToAppData</code> and <code>firestoreSnapshotToFlat</code> now route <code>chartColors</code> and <code>chartDisplaySettings</code> through the existing <code>sanitizeChartColors</code> / <code>sanitizeDisplaySettings</code> helpers (defense-in-depth against schema drift or manual doc edits)</>,
      <><strong>Refactor</strong> &mdash; <code>migrateReleaseStatus</code> signature accepts <code>&#123; status?: unknown; completed?: unknown &#125;</code> directly. Eliminates the two <code>data as unknown as Record&lt;string, unknown&gt;</code> double casts at the call sites in <code>firestore-converters.ts</code></>,
      <><strong>Deps</strong> &mdash; <code>@types/react</code> <code>^19</code> &rarr; <code>^19.2.14</code>; <code>@types/react-dom</code> <code>^19</code> &rarr; <code>^19.2.3</code>. Type-only declarations; both released before the 60-day window</>,
    ],
  },
  {
    version: '0.22.0',
    date: 'May 8, 2026',
    items: [
      <><strong>Fix</strong> &mdash; <strong>Bulk-sharing retrograde-audit remediation</strong> (May 2026 audit). Nine confirmed gaps fixed across two PRs, hardening the invitation-banner state machine, the bulk-send pipeline, and the member-removal transaction</>,
      <><strong>Fix</strong> &mdash; <code>removeCollaborator</code> now runs all four guards inside <code>runTransaction</code> so the project-exists check, both ownership guards, and the membership write + <code>_changeLog</code> append cannot interleave with concurrent owner activity. New pre-transaction guard 1 surfaces a user-friendly &ldquo;Cannot remove yourself from a project.&rdquo; when an owner clicks Remove on themselves (LESSONS-LEARNED §50)</>,
      <><strong>Fix</strong> &mdash; <code>claimPendingInvitationsAndNotify</code> short-circuits on <code>firebaseUser.emailVerified === false</code>. Microsoft personal accounts and unverified Google accounts no longer trigger noisy <code>failed-precondition</code> console errors on every auth resolution (LESSONS-LEARNED §26)</>,
      <><strong>Fix</strong> &mdash; <code>useInvitationLanding</code> rewrite. Cloud auto-flip on invite-link arrival is now gated on <code>localProjectCount === 0</code> so users with local content keep their projects (LESSONS-LEARNED §28). The <code>spert:models-changed</code> listener checks <code>sessionStorage[SESSION_KEY]</code> as its first line so spurious &ldquo;you&apos;ve been added to&rdquo; banners no longer appear on normal sign-in (LESSONS-LEARNED §27). A 30 s grace timer transitions stuck <code>pre_auth</code> back to <code>idle</code> and consumes <code>SESSION_KEY</code> before <code>setState</code> so a reload mid-timer cannot rehydrate the stale state (LESSONS-LEARNED §59)</>,
      <><strong>Fix</strong> &mdash; <code>parseBulkEmails</code> now returns <code>&#123; valid, invalid &#125;</code> and runs every token through <code>EMAIL_RE</code>. Share dialog renders rejected tokens in a red &ldquo;Skipped N: &hellip;&rdquo; chip below the textarea instead of silently dropping them. When zero addresses are valid, no CF call fires and the textarea content is preserved so typos can be corrected in place (LESSONS-LEARNED §42)</>,
      <><strong>Fix</strong> &mdash; Share dialog gains a four-state <code>OwnerStatus</code> enum (<code>loading</code> / <code>owner</code> / <code>not-owner</code> / <code>error</code>). When <code>getProjectMembers</code> rejects, the bulk UI is replaced by &ldquo;Couldn&apos;t load sharing details. Refresh the page to try again.&rdquo; rather than leaving the user with a half-loaded dialog (LESSONS-LEARNED §60)</>,
      <><strong>Fix</strong> &mdash; Post-send refresh now uses <code>Promise.allSettled</code>. A transient error on <code>listPendingInvites</code> can no longer discard a fulfilled <code>getProjectMembers</code> value, and the members list updates independently (LESSONS-LEARNED §64)</>,
      <><strong>Refactor</strong> &mdash; <code>useInvitationLanding</code> initial state now derived in a <code>useState</code> lazy initializer. Pages Router has no SSR justification for <code>setState</code>-in-effect, so the <code>react-hooks/set-state-in-effect</code> rule holds without an <code>eslint-disable</code>. Eliminates the visible &ldquo;idle &rarr; pre_auth&rdquo; flicker on invite-link arrivals (LESSONS-LEARNED §66)</>,
      <><strong>UX</strong> &mdash; <code>InvitationBanner</code> renders as a 512 px max-width centered card so the sign-in CTA sits at the visual focus of the page. <code>FirstRunBanner</code> stays full-width as a passive info strip &mdash; the deliberate divergence is documented inline (LESSONS-LEARNED §56)</>,
      <><strong>Tests</strong> &mdash; +6 EMAIL_RE coverage tests on <code>parseBulkEmails</code>, +3 transaction-guard tests on <code>removeCollaborator</code>, +1 service-wrapper test for owner self-removal. Suite total: 1167 &rarr; 1173 (no regressions)</>,
    ],
  },
  {
    version: '0.21.1',
    date: 'May 5, 2026',
    items: [
      <><strong>UX</strong> &mdash; <strong>Export All</strong> and <strong>Import</strong> buttons in the Projects toolbar are now grayscale at rest (no fill, no border, just an icon and label in <code>#9ca3af</code>) and only adopt color on hover/focus. Export All hovers green (<code>#10b981</code>), Import hovers blue (<code>#0070f3</code>). Both pick up a 1px tinted outline and a soft tinted fill on hover, matching the v17.1 trashcan and v19.0.0 per-tile icon button pattern</>,
      <><strong>Why</strong> &mdash; These two actions are infrequent (most users export at the end of a session and import only when restoring or transferring a workspace). Filled high-contrast buttons commanded visual attention disproportionate to how often they&apos;re invoked, and they were the last toolbar element still using the pre-v17.1 button style. Now visually consistent with the rest of the projects toolbar</>,
      <><strong>A11y</strong> &mdash; Both buttons gain explicit <code>aria-label</code>s (&ldquo;Export all projects as JSON&rdquo;, &ldquo;Import projects from JSON&rdquo;) so screen reader users still get a clear action name as the visible styling becomes more subtle</>,
      <><strong>Behavior</strong> &mdash; No functional changes. Click handlers, file-picker behavior, the v19.0.0 toolbar position (between form card and tile list), and zero-projects centering are all preserved</>,
    ],
  },
  {
    version: '0.21.0',
    date: 'May 5, 2026',
    items: [
      <><strong>Fix</strong> &mdash; Cloud projects load again in multi-tenant Firestore. The unconstrained <code>getDocs(collection(&apos;ganttapp_projects&apos;))</code> in <code>loadAppData</code>, <code>loadSnapshots</code>, and <code>saveSnapshots</code> failed with <code>permission-denied</code> as soon as the collection contained any project owned by another user, because Firestore evaluates <code>list</code> rules against the query shape (not per-document) and the rule referenced <code>resource.data.members</code> which is undefined for list operations</>,
      <><strong>Fix</strong> &mdash; Switched to the canonical SPERT pattern (Story Map v0.14.3): constrained query with <code>where(`members.&#36;&#123;uid&#125;`, &apos;in&apos;, [&apos;owner&apos;, &apos;editor&apos;, &apos;viewer&apos;])</code> in all three methods. Server-side filter now returns only the user&apos;s projects; the client-side membership check is retained as defense-in-depth</>,
      <><strong>Rules</strong> &mdash; <code>ganttapp_projects/list</code> rule relaxed to <code>if isAuth()</code> only. The per-user filtering is now done by the <code>where()</code> clause server-side. <code>get</code>, <code>create</code>, <code>update</code>, and <code>delete</code> rules unchanged. Subcollection rules (<code>releases</code>, <code>snapshots</code>) unchanged. Matches the suite-wide pattern documented in <code>cloud-storage-guide/ARCHITECTURE.md</code> §6.5 and §7</>,
      <><strong>Tests</strong> &mdash; +1 regression test asserting <code>where(`members.&#36;&#123;uid&#125;`, &apos;in&apos;, [...])</code> is called during <code>loadAppData</code>. Existing 1165 tests continue to pass</>,
    ],
  },
  {
    version: '0.20.1',
    date: 'May 5, 2026',
    items: [
      <><strong>Fix</strong> &mdash; Share button now appears on owned project tiles immediately after creation in cloud mode. Previously, <code>addProject</code> built the new <code>Project</code> in-memory without seeding the <code>owner</code> field, so the render condition <code>project.owner === user.uid</code> evaluated false until a full reload re-fetched the project from Firestore (where the owner was correctly stored). Now seeded inline at creation time</>,
      <><strong>Fix</strong> &mdash; Cloning a project rebinds the clone&apos;s <code>owner</code> to the current user (cloud mode) instead of inheriting the source&apos;s <code>owner</code> via blind <code>...source</code> spread. Without this, cloning a project shared <em>to</em> you would carry the original owner&apos;s uid in the clone&apos;s in-memory state until reload, even though Firestore correctly wrote the new owner on save</>,
      <><strong>Fix</strong> &mdash; <code>validateLoadedData</code> now preserves the <code>owner</code> field through localStorage round-trips. Previously this sanitization function dropped the field on load, which could clear ownership on any path where cloud-mode data hit the local validator (defense-in-depth, not the primary user-visible path)</>,
      <><strong>Tests</strong> &mdash; +6 regression tests across <code>useProjects</code> (addProject + cloneProject local-mode owner handling) and <code>storage</code> (validateLoadedData owner preservation, sanitization, and absence handling)</>,
    ],
  },
  {
    version: '0.20.0',
    date: 'May 4, 2026',
    items: [
      <><strong>Versioning</strong> &mdash; Renumbered from <code>19.0.0</code> to <code>0.20.0</code> to align with the rest of the SPERT&reg; Suite, which uses standard <code>0.x.x</code> semver because none of those apps have reached a true 1.0 yet (planned for 2027). GanttApp was the first app in the suite and predated the convention; this is a one-time deliberate jump with zero functional impact. The &ldquo;20&rdquo; preserves the &ldquo;20th release&rdquo; intuition (v19 was last)</>,
      <><strong>Versioning</strong> &mdash; All historical changelog entries below remain labeled under their original version numbers (v3.0 through v19.0.0) &mdash; we don&apos;t rewrite history</>,
      <><strong>Versioning</strong> &mdash; Going forward, GanttApp follows standard pre-1.0 semver: <strong>patch</strong> bumps (<code>0.20.1</code>) for bug fixes, security patches, and copy/style tweaks; <strong>minor</strong> bumps (<code>0.21.0</code>) for new features, behavior changes, and refactors that touch user-visible state; no MAJOR bump until the eventual 1.0 launch. This is a behavior change from the prior habit of treating MAJOR as feature-level (e.g. v18.0.0, v19.0.0)</>,
    ],
  },
  {
    version: '19.0.0',
    date: 'May 4, 2026',
    items: [
      <><strong>Feature</strong> &mdash; <strong>Per-project export</strong>. Each project tile gets a new download icon next to Edit. Clicking it downloads a single-project JSON file (project record + releases) named <code>ganttapp-&#123;project-slug&#125;-&#123;YYYY-MM-DD&#125;.json</code>. The file is portable across workspaces and excludes global settings (chart colors, display settings, attribution, etc.) so importing it doesn&apos;t overwrite the recipient&apos;s configuration</>,
      <><strong>Feature</strong> &mdash; <strong>Project cloning</strong>. New duplicate icon next to Delete on each project tile. Clones the project, all releases, and all snapshots with new IDs. The clone appears immediately below the source with the suffix &ldquo;&nbsp;- Copy (1)&rdquo; (incremented as needed to avoid collisions). Snapshot cloning is skipped with a one-line alert if it would exceed the 100-snapshot workspace cap; the project + releases still clone</>,
      <><strong>Feature</strong> &mdash; <strong>Edit pencil icon</strong>. The text &ldquo;Edit&rdquo; button on each project tile is now a pencil icon (matching the visual weight of the trashcan and new export/clone icons). Clicking it scrolls to the form at the top of the page and applies a blue 600&nbsp;ms highlight pulse to the form card so the user can see where their attention is being directed</>,
      <><strong>Feature</strong> &mdash; New <strong>Export Projects</strong> section in Settings. Pick one, several, or all projects via checkboxes. Optional &ldquo;Include snapshots&rdquo; toggle controls whether snapshots are bundled into the file (snapshots can make the file noticeably larger). Downloads as <code>ganttapp-projects-export-&#123;YYYY-MM-DD&#125;.json</code></>,
      <><strong>Feature</strong> &mdash; <strong>Additive merge import</strong>. Importing a single-project or multi-project file (anything tagged <code>_exportType: &apos;ganttapp-project-export&apos;</code>) now <em>adds</em> projects to the existing workspace instead of replacing it. Projects whose <code>id</code> already exists are skipped with a count reported to the user; releases and snapshots associated with skipped projects are not imported. Importing an Export-All file (or a legacy file with no <code>_exportType</code>) still triggers the existing replace-all confirmation dialog &mdash; behavior is unchanged for those</>,
      <><strong>UX</strong> &mdash; The <strong>Export All</strong> and <strong>Import</strong> buttons moved out of the page header row into a toolbar row between the project form and the project tile list. <strong>Import</strong> remains visible at zero projects (it has to be reachable for first-import); <strong>Export All</strong> is hidden at zero projects</>,
      <><strong>Fix</strong> &mdash; Local-storage warning banner: text and &ldquo;Got it&rdquo; button are now vertically centered (previously the button hugged the top of the banner when the text wrapped to one line)</>,
      <><strong>Refactor</strong> &mdash; The snapshot caps (<code>MAX_SNAPSHOTS_TOTAL = 100</code>, <code>MAX_SNAPSHOTS_PER_PROJECT = 50</code>) were duplicated as private <code>const</code>s in both the local and Firestore storage services. Extracted to <code>src/shared/storage/snapshot-limits.ts</code> and imported by all three call sites (the two storage services and the new <code>cloneProject</code> in <code>useProjects</code>) so the cap can be changed in one place</>,
      <><strong>Refactor</strong> &mdash; <code>ConfirmDialog</code> modal-mode rendering now handles the <code>&apos;primary&apos;</code> variant (filled blue, white text) in addition to <code>&apos;danger&apos;</code> and the default secondary outline. Used by the new merge-import &ldquo;Add Projects&rdquo; CTA</>,
    ],
  },
  {
    version: '18.0.0',
    date: 'May 4, 2026',
    items: [
      <><strong>Feature</strong> &mdash; Bulk invitations on the Share Project dialog. Project owners can paste multiple email addresses (separated by commas, semicolons, or whitespace), pick a role (Editor / Viewer), and send invitations in one round-trip. Existing SPERT&reg; Suite users are auto-added to the project immediately; new users receive a branded invitation email and are auto-claimed on next sign-in via Google or Microsoft SSO</>,
      <><strong>Feature</strong> &mdash; Pending invitations list shows the recipient email, role, and email-send count (max 5 resends). Each pending invite has a Resend button (text affordance) and a Revoke button (trashcan icon, with confirmation dialog). Server-side caps enforce the 5-resend limit and the per-user 25/day send limit</>,
      <><strong>Feature</strong> &mdash; <code>InvitationBanner</code> renders at the top of the app when the URL contains <code>?invite=&lt;token&gt;</code> or after a successful claim. Three states: idle (hidden), pre-auth (sign-in prompt with Google + Microsoft SSO buttons), and claimed (&ldquo;You&apos;ve been added to: &lt;project list&gt;&rdquo;). Sign-in routes through the existing <code>useSignInWithTosGate</code> so the Terms-of-Service consent flow cannot be bypassed</>,
      <><strong>Architecture</strong> &mdash; Backend prerequisite: <code>spert-landing</code> Cloud Functions (<code>sendInvitationEmail</code>, <code>claimPendingInvitations</code>, <code>resendInvite</code>, <code>revokeInvite</code>) now register <code>ganttapp</code> as a supported <code>appId</code>. CORS allowlist covers the production domain and dev ports 3000&ndash;3010</>,
      <><strong>Architecture</strong> &mdash; <code>writeUserProfile</code> in <code>AuthContext</code> dual-writes <code>ganttapp_profiles/&#123;uid&#125;</code> + <code>spertsuite_profiles/&#123;uid&#125;</code> on every auth resolution. The cross-app <code>spertsuite_profiles</code> write enables email&rarr;uid lookup for the bulk-send path. <code>createUserProfile</code> deleted &mdash; profile writes are now no longer gated on cloud-mode switching</>,
      <><strong>Architecture</strong> &mdash; <code>removeProjectMember</code> renamed to <code>removeCollaborator</code> and refactored to use <code>deleteField()</code> on the specific <code>members.&#123;uid&#125;</code> key (race-safe under concurrent membership changes). The flag-off legacy single-email Share input panel is preserved byte-identical; the rename applies in both flag states</>,
      <><strong>Architecture</strong> &mdash; <code>AppDataContext</code> listens for <code>spert:models-changed</code> custom events dispatched by <code>claimPendingInvitationsAndNotify</code>. A new <code>reloadCounter</code> + <code>loadedDataRef</code> pattern triggers a Firestore reload without invoking the save effect &mdash; concurrent collaborator edits on the just-claimed project are not clobbered. CI-gated regression test covers this path</>,
    ],
  },
  {
    version: '17.3.3',
    date: 'May 3, 2026',
    items: [
      <><strong>Accessibility</strong> &mdash; Form-field hygiene residual sweep covering Chrome DevTools Issues panel rules: every <code>&lt;input&gt;</code>, <code>&lt;textarea&gt;</code>, and <code>&lt;select&gt;</code> now carries a <code>name</code> attribute, every sibling-style <code>&lt;label&gt;</code> is associated with its input via <code>htmlFor</code> + <code>id</code> (generated with <code>useId()</code> for collision-free uniqueness), and one orphan <code>&lt;label&gt;</code> for the WorkWeekSelector (a custom button-group with no single input target) was converted to a styled <code>&lt;span&gt;</code></>,
      <><strong>Hygiene</strong> &mdash; Added <code>autoComplete=&quot;name&quot;</code> to the Export Attribution &ldquo;Name&rdquo; input (placeholder &ldquo;e.g., Jane Smith&rdquo; matches the personal-name pattern; user&apos;s own name). The Identifier sibling stays free of <code>autoComplete</code> because its placeholder &ldquo;e.g., student ID, email, or team name&rdquo; is intentionally generic and not a category the browser knows how to autofill</>,
      <><strong>Accessibility (in passing)</strong> &mdash; Added <code>aria-label</code> to four inputs that lack a surrounding <code>&lt;label&gt;</code> element: ChartSettings &ldquo;Prepared By&rdquo;, ShareDialog email + role select, ReleasesTab + GanttChart project pickers, and the inline date / text / legend-label editors</>,
    ],
  },
  {
    version: '17.3.2',
    date: 'May 3, 2026',
    items: [
      <><strong>Fix</strong> &mdash; Cloud auto-save failures (background debounced writes from <code>FirestoreGanttStorageServiceImpl.executeSave</code>) were previously logged with <code>console.error</code> only and never surfaced to the user. The service now accepts an optional <code>onSaveResult(error | null)</code> callback that <code>StorageContext</code> wires to a new <code>saveError</code> state; the message renders in the Settings &rarr; Storage section using the same red-text pattern as <code>switchError</code> and <code>authError</code>, and clears automatically on the next successful save</>,
      <><strong>Fix</strong> &mdash; Both Firestore <code>onSnapshot</code> listener sites (<code>FirestoreGanttStorageServiceImpl.subscribeToProject</code> and <code>FirestoreDriver.onRemoteChange</code>) now provide an error callback that logs via <code>sanitizeFirebaseError</code>; <code>subscribeToProject</code> additionally surfaces the error through the same <code>onSaveResult</code> channel as auto-save. Permission revocations and network drops are no longer silent</>,
      <><strong>Accessibility / Hygiene</strong> &mdash; Added <code>autoComplete=&quot;off&quot;</code> to the share-project email input (avoids autofilling the signed-in user&apos;s own email when inviting another user) and <code>autoComplete=&quot;name&quot;</code> to the chart &ldquo;Prepared By&rdquo; input</>,
    ],
  },
  {
    version: '17.3',
    date: 'May 1, 2026',
    items: [
      <><strong>UX</strong> &mdash; Added a branded teal SPERT&reg; Suite favicon as both the browser tab icon and a header mark immediately to the left of the &ldquo;GanttApp&trade;&rdquo; title. A charcoal dark-mode variant swaps automatically when the active theme is dark, driven by the existing <code>useTheme()</code> hook</>,
    ],
  },
  {
    version: '17.2',
    date: 'April 28, 2026',
    items: [
      <><strong>UX</strong> &mdash; Lightened the default <code>TrashIconButton</code> color from theme-aware <code>colors.textSecondary</code> (<code>#666</code> in light mode) to a hardcoded soft gray <code>#9ca3af</code> across both themes. The previous shade read too dark next to the blue Edit / View Releases buttons; the lighter gray matches the standardized SPERT&reg; Suite trashcan look. Hover/focus state (red <code>#ef4444</code> + soft red background tile) is unchanged</>,
    ],
  },
  {
    version: '17.1',
    date: 'April 28, 2026',
    items: [
      <><strong>UX</strong> &mdash; Replaced the text <strong>Delete</strong> button on the Projects and Releases tabs, the <strong>Remove</strong> button in the project sharing dialog, and the snapshot delete button in the SnapshotBar with a single shared icon button. The trashcan is grayscale by default and turns red &mdash; with a soft red background tile &mdash; on hover or keyboard focus. Destructive actions now have a lower visual weight, matching the standardized SPERT&reg; Suite look. Confirmation dialogs (<code>ConfirmDialog</code>) are unchanged so the second-tier safety net stays in place</>,
      <><strong>Accessibility</strong> &mdash; Each icon button carries a specific <code>aria-label</code> (&ldquo;Delete project&rdquo;, &ldquo;Delete release&rdquo;, &ldquo;Remove member&rdquo;, &ldquo;Delete snapshot&rdquo;) and a matching <code>title</code> for hover tooltip + screen-reader announcement, so the loss of visible &ldquo;Delete&rdquo; text doesn&apos;t reduce discoverability for assistive tech</>,
    ],
  },
  {
    version: '17.0',
    date: 'April 26, 2026',
    items: [
      <><strong>Feature</strong> &mdash; New <strong>Cloud Storage</strong> modal opens from the header auth chip. Single click target across all three valid auth &times; storage states (signed-out + local, signed-in + local, signed-in + cloud). Replaces the prior in-chip <code>ConfirmDialog</code> popover and the Settings-tab detour for sign-in. Users can sign in, switch storage modes, edit Export Attribution, and toggle the local-storage warning &mdash; all from one dialog without leaving their current view</>,
      <><strong>Feature</strong> &mdash; Sign-in row uses native full-color Google and Microsoft logos (inline SVG) on a unified primary-blue background, matching the standardized SPERT&reg; Suite look</>,
      <><strong>Feature</strong> &mdash; Modal uses State 2 (signed-in + local) to expose a &ldquo;Keep using local storage&rdquo; secondary button so users who just signed in have a clear &ldquo;leave me on local&rdquo; action without needing to dismiss via &times; / Escape / backdrop</>,
      <><strong>UX</strong> &mdash; Sign-in error normalization in the modal: <code>auth/popup-closed-by-user</code> and <code>auth/cancelled-popup-request</code> are silent; <code>auth/popup-blocked</code> shows &ldquo;Allow pop-ups in your browser to sign in.&rdquo;; all others fall through to the standard <code>sanitizeFirebaseError</code> mapping</>,
      <><strong>UX</strong> &mdash; Identity card uses the new <code>normalizeDisplayName</code> helper so Microsoft Entra ID display names (returned as &ldquo;Last, First MI&rdquo;) render as &ldquo;First MI Last&rdquo; in the modal&apos;s account card. The chip&apos;s first-name segment continues to use the existing <code>getFirstName</code></>,
      <><strong>Refactor</strong> &mdash; Three prerequisite extractions land with the modal so Settings and the modal share a single source of truth: <code>UploadConfirmFlow</code> (radio-click upload + post-upload cleanup), <code>LocalStorageWarningToggle</code> (notifications checkbox + suppress-key write), and the <code>useSignInWithTosGate</code> hook (centralizes the load-bearing localStorage flag sequencing for Terms-of-Service consent)</>,
      <><strong>Architecture</strong> &mdash; <code>useSignInWithTosGate</code> lives in <code>src/shared/hooks/</code> rather than <code>src/features/settings/</code> because it&apos;s consumed by both a feature (SettingsTab) and a shared component (CloudStorageModal). Placing it in <code>features/</code> would invert layering &mdash; shared importing from feature</>,
      <><strong>Refactor</strong> &mdash; <code>StorageStatusChip</code> prop renamed <code>onSettingsClick</code> &rarr; <code>onOpenModal</code>. All popover, sign-out, and ConfirmDialog logic removed from the chip &mdash; it&apos;s now purely a click target. Settings tab retains its full cloud-storage section as a secondary entry point</>,
      <><strong>UX</strong> &mdash; Export Attribution input placeholders updated: name field shows &ldquo;e.g., Jane Smith&rdquo;; identifier placeholder typo fixed (&ldquo;e.g,&rdquo; &rarr; &ldquo;e.g.,&rdquo;)</>,
    ],
  },
  {
    version: '16.8',
    date: 'April 21, 2026',
    items: [
      <><strong>Fix</strong> &mdash; Saving a snapshot now captures any per-project legend label overrides that are active on the chart, not just the global labels from Settings. Previously, if a user customized legend labels while a project was selected (writing to the project-scope override introduced in v16.1), the snapshot froze the global baseline instead of what was actually on screen. Matches the precedence already used by the live chart rendering (<code>resolveLabel</code>)</>,
    ],
  },
  {
    version: '16.7',
    date: 'April 20, 2026',
    items: [
      <><strong>Fix</strong> &mdash; SnapshotBar chip row now scrolls horizontally with a standard vertical mouse wheel. On Windows, the browser did not reliably translate <code>deltaY</code> into horizontal scroll on containers whose only overflow axis is X, so users with many snapshots had no way to scroll back to newer chips without Shift-Wheel or a touchpad. A scoped native wheel listener redirects vertical wheel to <code>scrollLeft</code> only when the chip row is actually overflowing and the event has no horizontal component; touchpads with real <code>deltaX</code> still use native scroll</>,
      <><strong>Fix</strong> &mdash; Importing a JSON file with snapshots now updates the SnapshotBar immediately instead of requiring a page reload. The import path was writing snapshots directly to storage, bypassing the in-memory hook state. Now routed through <code>replaceAllSnapshots</code> so storage and state stay in sync</>,
      <><strong>Fix</strong> &mdash; Importing a legacy export with no <code>snapshots</code> key (or an empty snapshots array) now clears any pre-existing snapshots in storage. The replace-all import confirmation explicitly covers snapshots, but the previous code skipped the save when imported snapshots were absent, leaving orphaned snapshots under deleted project IDs</>,
    ],
  },
  {
    version: '16.6',
    date: 'April 19, 2026',
    items: [
      <><strong>Security</strong> &mdash; Centralized sign-out flow now clears all in-memory state (projects, releases, Export Attribution, legend labels, Prepared By, chart settings) on every sign-out path, including the ToS-version-mismatch auto-signout. Closes the multi-account data-leak vector on shared browsers</>,
      <><strong>Security</strong> &mdash; Pending cloud writes are cancelled (not flushed) at sign-out, rather than committing stale edits with about-to-be-revoked credentials</>,
      <><strong>Security</strong> &mdash; The switch-to-Cloud prompt now reads the project count from in-memory state instead of localStorage. Stale on-disk data from a previous user can no longer get silently uploaded to the current user&apos;s Firestore account</>,
      <><strong>UX</strong> &mdash; Header account pill now has a fourth state: signed-in-local. When you&apos;re signed in but haven&apos;t switched to Cloud storage, the pill shows your avatar, first name, and a lock icon. Clicking opens an account popover with &ldquo;Switch to Cloud Storage&rdquo;, &ldquo;Sign Out&rdquo;, and &ldquo;Cancel&rdquo;. Previously this state rendered as if you were signed out</>,
      <><strong>UX</strong> &mdash; Switching from Cloud to Local while signed in now prompts: &ldquo;Keep a local copy of your N cloud project(s)?&rdquo; with Keep Local Copy and Discard options. Previously the switch silently persisted cloud data to localStorage without asking</>,
      <><strong>UX</strong> &mdash; Microsoft accounts whose display name comes back as &ldquo;Last, First&rdquo; now render their first name correctly in both signed-in pill states. The name-extraction logic is a single shared utility, no duplication across branches</>,
      <><strong>Fix</strong> &mdash; Concurrent sign-in popup collisions (<code>auth/cancelled-popup-request</code>) now show a clear error message: &ldquo;Another sign-in is already in progress. Please complete or cancel it first.&rdquo;</>,
      <><strong>Fix</strong> &mdash; Removed the dead <code>ganttapp-has-uploaded-to-cloud</code> localStorage key. It was written but never read. A one-time migration removeItem runs during sign-out so existing users get their browser cleaned up</>,
      <><strong>Fix</strong> &mdash; Terms of Service acceptance Firestore write now retries on next sign-in if the initial write fails. Previously a transient network error would orphan the user&apos;s local &ldquo;accepted&rdquo; state from a missing Firestore record, causing re-consent prompts in other SPERT Suite apps</>,
      <><strong>Internal</strong> &mdash; Two new module-level registries (<code>signOutCleanupRegistry</code>, <code>appDataResetRegistry</code>) bridge the AuthContext/StorageContext/AppDataContext provider layers without violating React&apos;s provider ordering. <code>cancelPendingSaves()</code> added to the <code>GanttStorageService</code> interface</>,
    ],
  },
  {
    version: '16.5',
    date: 'April 17, 2026',
    items: [
      <><strong>Fix</strong> &mdash; Hid the horizontal scrollbar chrome on the snapshot chip bar (Gantt Chart tab) so it no longer visually overlays the bottom of the chip buttons when a project has many snapshots. Scrolling by drag/wheel/keyboard still works; partially-visible chips at the edge now signal overflow. Matches the pattern used in SPERT Scheduler v0.37.1</>,
    ],
  },
  {
    version: '16.4',
    date: 'April 17, 2026',
    items: [
      <><strong>Fix</strong> &mdash; The project form&apos;s Work Week selector now reflects the live global setting. Previously it showed a hardcoded Mon&ndash;Fri baseline when no project override was set, so changing the global work week in Settings had no visible effect on the Add Project form until the user explicitly created an override</>,
      <><strong>API</strong> &mdash; New optional <code>fallbackDays</code> prop on <code>WorkWeekSelector</code>. Caller can pass a fallback (e.g. the live global work days) that displays when <code>value</code> is undefined. Falls through to the hardcoded Mon&ndash;Fri only when both <code>value</code> and <code>fallbackDays</code> are absent</>,
      <><strong>Docs</strong> &mdash; Updated the Quick Reference Guide PDF (linked from the About tab). Content refreshed to reflect the current feature set</>,
    ],
  },
  {
    version: '16.3',
    date: 'April 16, 2026',
    items: [
      <><strong>Default</strong> &mdash; The global Work Week now defaults to Monday&ndash;Friday for all new users and for existing users who never configured one. Previously the feature was opt-in and silently did nothing until you picked days in Settings. You can still customize or override per project</>,
      <><strong>Feature</strong> &mdash; Non-workday warnings now appear everywhere dates are shown: the release list rows, project list rows next to Finish Date, and the Project Finish Date form field &mdash; not just while typing in the release form</>,
      <><strong>Feature</strong> &mdash; Chart date labels (Start, Early, Late, Most Likely) that fall on non-workdays render in amber bold with a hover tooltip explaining which day of the week the date lands on</>,
      <><strong>Feature</strong> &mdash; The inline chart date editor shows a non-workday warning beneath the input as you change a date, so you see the impact of your edit before saving</>,
      <><strong>UX</strong> &mdash; Updated the Settings &rarr; Work Week description to mention that new accounts start with Mon&ndash;Fri. Removed the &ldquo;not persisted until you change it&rdquo; placeholder copy since the default is now always persisted</>,
      <><strong>Data</strong> &mdash; First-time users get <code>globalWorkDays: [1,2,3,4,5]</code> persisted on first save. Existing users whose stored data omits <code>globalWorkDays</code> also receive the default on next save. Nothing overwrites an explicitly-configured work week</>,
    ],
  },
  {
    version: '16.2',
    date: 'April 16, 2026',
    items: [
      <><strong>Feature</strong> &mdash; New &ldquo;Default Legend Labels&rdquo; section in Settings lets you customize the five global chart legend defaults (Solid Bar, Hatched Bar, Project Finish Date, Most Likely Finish, In Progress). Closes the v16.1 UX gap where global defaults were unreachable once any project existed</>,
      <><strong>UX</strong> &mdash; Settings inputs start empty with the hardcoded defaults shown as placeholders. Clearing an input reverts to the placeholder default &mdash; no &ldquo;reset&rdquo; button needed. First-time users see placeholders until they type</>,
      <><strong>UX</strong> &mdash; Updated the chart legend scope hint to point to Settings &rarr; Default Legend Labels, so global-vs-project scope is discoverable from the legend itself</>,
      <><strong>UX</strong> &mdash; Removed italic styling on overridden legend labels. The &ldquo;&#8634;&rdquo; reset button is the sole visual indicator of an active project override. Mixed-italic legend rows looked inconsistent; all labels now share one font style</>,
      <><strong>UX</strong> &mdash; Per-project reset buttons and the scope hint are now excluded from the &ldquo;Copy Chart as Image&rdquo; capture (via the existing <code>copy-image-button</code> pattern)</>,
      <><strong>Data</strong> &mdash; State model change: uncustomized global labels are no longer stored literally. First-time users have no <code>legendLabels</code> entries in localStorage or Firestore until they customize. Existing customizations are unaffected; they continue to load and render identically to v16.1</>,
    ],
  },
  {
    version: '16.1',
    date: 'April 16, 2026',
    items: [
      <><strong>Feature</strong> &mdash; Per-project legend label overrides: each project can now have its own custom label text for Solid Bar, Hatched Bar, Project Finish Date, Most Likely Finish, and In Progress. Global labels remain the baseline and apply to any project that doesn&apos;t set its own override</>,
      <><strong>UX</strong> &mdash; In the chart legend, labels with project-scope overrides render in italic with a &ldquo;&#8634;&rdquo; reset button to revert to the global label. A one-line hint appears above the legend when a project is selected to clarify edit scope</>,
      <><strong>UX</strong> &mdash; Legend label edits save to the current project&apos;s scope when a project is selected. When no project is selected, edits save globally (existing behavior). Edit boxes open with the effective value &mdash; project override if present, otherwise global</>,
      <><strong>Data</strong> &mdash; Per-project labels persist in both local and cloud storage and round-trip through JSON export/import. Nothing breaks for existing data; projects without overrides behave identically to v16.0</>,
      <><strong>Resolver</strong> &mdash; New <code>resolveLabel</code> utility is the single source of truth for label precedence (snapshot &rarr; project override &rarr; global). Used by both the render path and the edit UI&apos;s starting value so the two can never disagree</>,
      <><strong>Risk mitigation</strong> &mdash; Firestore <code>contentChanged</code> diff check updated to compare <code>legendLabels</code>. Without this, a project label override change in cloud mode wouldn&apos;t trigger a Firestore write (same class as v12.5 reorder and v15.0 workDays bugs). Dedicated regression test added</>,
    ],
  },
  {
    version: '16.0',
    date: 'April 16, 2026',
    items: [
      <><strong>Feature</strong> &mdash; Added three-state release status: Not Started, In Progress, and Complete. Replaces the previous two-state completed toggle with a segmented control in the release list</>,
      <><strong>Feature</strong> &mdash; Added a customizable In Progress bar color to Chart Settings and all 10 color presets (default: amber)</>,
      <><strong>Feature</strong> &mdash; Added today&apos;s date label above the Today vertical line on the Gantt chart, using the line&apos;s color and formatted as a short date</>,
      <><strong>UX</strong> &mdash; In Progress legend entry appears on the chart when any release has In Progress status</>,
      <><strong>UX</strong> &mdash; The &ldquo;In Progress&rdquo; legend label is now editable in place, consistent with the Solid Bar, Hatched Bar, Project Finish Date, and Most Likely Finish labels</>,
      <><strong>UX</strong> &mdash; Legend entries reorder left-to-right to match status progression: Completed &rarr; In Progress &rarr; Not Started (solid + hatched) &rarr; vertical lines</>,
      <><strong>Migration</strong> &mdash; Existing releases with completed status are automatically migrated to the new Complete status on load. No manual action required. Snapshots are migrated at read time</>,
      <><strong>UX</strong> &mdash; Chart legend now wraps gracefully when many entries are visible (gap reduced, flex-wrap added)</>,
      <><strong>UX</strong> &mdash; Chart Settings color picker grid narrowed to fit the new In Progress swatch without adding a row</>,
    ],
  },
  {
    version: '15.3',
    date: 'April 15, 2026',
    items: [
      <><strong>Security</strong> &mdash; Sanitized Firestore-loaded snapshot names and release names in <code>firestoreSnapshotToFlat()</code> via <code>sanitizeString()</code>, matching the existing pattern in project and release converters</>,
      <><strong>Security</strong> &mdash; Replaced full error object logging with sanitized messages across 14 <code>console.error()</code> call sites (7 files); Firestore errors use <code>sanitizeFirebaseError()</code>, localStorage errors use <code>instanceof Error</code> guard</>,
      <><strong>Security</strong> &mdash; Added email format validation (<code>@</code> check) in ShareDialog before Firestore lookup for immediate user feedback on invalid input</>,
    ],
  },
  {
    version: '15.2',
    date: 'April 15, 2026',
    items: [
      <><strong>Refactor</strong> &mdash; Extracted <code>ReleaseFormFields</code> component from <code>ReleasesTab</code> (506 &rarr; 360 LOC), making the 5-field release form independently testable and reducing token cost for AI-assisted edits</>,
      <><strong>UX</strong> &mdash; Unbolded parenthetical text in &ldquo;Finish Date (Optional)&rdquo; and &ldquo;Work Week (Optional Override)&rdquo; labels for clearer visual hierarchy</>,
      <><strong>Code quality</strong> &mdash; Reviewed all post-v13.0 modules (WorkWeekSelector, WorkWeekSection, useSnapshots, SnapshotBar) &mdash; no issues found; all infrastructure dependencies audited against 60-day stability window</>,
    ],
  },
  {
    version: '15.1',
    date: 'April 15, 2026',
    items: [
      <><strong>UX</strong> &mdash; Moved the Save Snapshot and Delete Snapshot buttons to the left side of the snapshot bar so they are always visible without scrolling</>,
      <><strong>UX</strong> &mdash; Snapshots now sort newest-first so the most recent snapshot always appears immediately after &ldquo;Current&rdquo;</>,
      <><strong>Fix</strong> &mdash; Fixed horizontal scrollbar overlapping snapshot bar chips by adding padding for the scrollbar track</>,
      <><strong>Fix</strong> &mdash; Fixed cloud storage mode overwriting snapshots instead of accumulating them by using optimistic state updates</>,
    ],
  },
  {
    version: '15.0',
    date: 'April 15, 2026',
    items: [
      <><strong>Feature</strong> &mdash; Added a global work-week setting in the Settings tab &mdash; pick which days of the week count as workdays using a toggleable 7-chip selector (S&nbsp;M&nbsp;T&nbsp;W&nbsp;T&nbsp;F&nbsp;S)</>,
      <><strong>Feature</strong> &mdash; Added a per-project work-week override in the Project form, falling back to the global default when not set</>,
      <><strong>UX</strong> &mdash; Release date fields in the Releases tab now show an amber warning when a date falls outside your work week; saves are still allowed &mdash; warnings are informational</>,
      <><strong>Component</strong> &mdash; New <code>WorkWeekSelector</code> shared component: round day-chips with accessible labels (<code>aria-pressed</code>, <code>aria-label</code>), enforces at least one day selected</>,
      <><strong>Data</strong> &mdash; Work-week data persists in both local and cloud storage and round-trips through JSON export/import</>,
      <><strong>UX</strong> &mdash; Project form layout: work-week chips sit inline beside the finish date instead of on a separate row</>,
      <><strong>UX</strong> &mdash; Renamed &ldquo;Project Finish Date&rdquo; label to &ldquo;Finish Date&rdquo; and &ldquo;Export&rdquo; button to &ldquo;Export All&rdquo; for clarity</>,
      <><strong>Code quality</strong> &mdash; Fixed all pre-existing lint errors (8 issues across 6 files): removed stale eslint directives, converted effect-based derived state to render-time derivation, replaced setState-in-effect with lazy initializers where SSR-safe</>,
    ],
  },
  {
    version: '14.0',
    date: 'April 9, 2026',
    items: [
      <><strong>UX</strong> &mdash; Unified the header auth chip into a single click target. Clicking anywhere on the pill (avatar, name, or cloud icon) now opens an account popover when signed in to cloud storage</>,
      <><strong>UX</strong> &mdash; Account popover shows display name + email and exposes a Sign Out button directly from the header &mdash; no more navigating to Settings to sign out</>,
      <><strong>UX</strong> &mdash; Signed-out chip behavior unchanged: clicking anywhere on the pill opens the Settings tab to start the sign-in flow</>,
      <><strong>A11y</strong> &mdash; Chip is now a single <code>&lt;button&gt;</code> with <code>aria-haspopup</code>, <code>aria-expanded</code>, and a descriptive <code>aria-label</code>; Escape dismisses the popover</>,
      <><strong>Reliability</strong> &mdash; Sign Out uses a loading state with re-entry guards so the popover cannot be dismissed mid-await</>,
    ],
  },
  {
    version: '13.9',
    date: 'April 5, 2026',
    items: [
      <><strong>Legal</strong> &mdash; Updated Terms of Service and Privacy Policy to v04-05-2026</>,
      <><strong>Legal</strong> &mdash; Added SPERT&reg; AHP to list of covered apps</>,
      <><strong>Legal</strong> &mdash; Updated effective date to April 5, 2026</>,
    ],
  },
  {
    version: '13.8',
    date: 'April 4, 2026',
    items: [
      <><strong>UX</strong> &mdash; Added storage &amp; auth status chip in the upper-right header: shows a &quot;Local&quot; pill (with database icon) in local storage mode, and a user avatar initial + display name + cloud icon in cloud mode; clicking navigates to Settings</>,
    ],
  },
  {
    version: '13.7',
    date: 'April 2, 2026',
    items: [
      <><strong>UX</strong> &mdash; Added amber warning banner that appears on every app load when using local storage mode, reminding users to export their data; dismissible per session via &times;</>,
      <><strong>Settings</strong> &mdash; New &quot;Notifications&quot; section with a checkbox to permanently suppress the local storage warning banner (visible only in local storage mode)</>,
    ],
  },
  {
    version: '13.6',
    date: 'March 31, 2026',
    items: [
      <><strong>Legal</strong> &mdash; Updated Terms of Service and Privacy Policy to revised versions (effective March 31, 2026); existing Cloud Storage users will be prompted to re-accept on next sign-in</>,
      <><strong>Legal</strong> &mdash; Updated canonical legal document URLs to spertsuite.com</>,
      <><strong>UI</strong> &mdash; Updated consent UI text to SPERT&reg; Suite branding</>,
      <><strong>UI</strong> &mdash; Added License link to footer (links to GitHub LICENSE file)</>,
    ],
  },
  {
    version: '13.5',
    date: 'March 24, 2026',
    items: [
      <><strong>UX</strong> &mdash; Clicking Edit on a release now shows the edit form inline below that release instead of scrolling to the top of the page</>,
      <><strong>Chart</strong> &mdash; New &quot;Show Months&quot; toggle in Chart Settings displays abbreviated month labels and thin separator lines on the Gantt chart</>,
      <><strong>Chart</strong> &mdash; Renamed &quot;Show Project Finish Date&quot; to &quot;Show Finish Date&quot; in Chart Settings</>,
      <><strong>Export</strong> &mdash; JSON export filename changed from &quot;gantt-data&quot; to &quot;ganttapp-export&quot; prefix</>,
      <><strong>UI</strong> &mdash; Improved footer spacing between copyright row and legal links</>,
    ],
  },
  {
    version: '13.4',
    date: 'March 20, 2026',
    items: [
      <><strong>Legal</strong> &mdash; Updated Terms of Service and Privacy Policy to revised versions (effective March 20, 2026); existing Cloud Storage users will be prompted to re-accept on next sign-in</>,
    ],
  },
  {
    version: '13.3.1',
    date: 'March 16, 2026',
    items: [
      <><strong>UX</strong> &mdash; Updated first-run notification to clarify browsewrap agreement to Terms of Service and Privacy Policy</>,
    ],
  },
  {
    version: '13.3',
    date: 'March 11, 2026',
    items: [
      <><strong>Infrastructure</strong> &mdash; Pinned Node.js target to v22 LTS: added <code>engines</code> field to package.json, created <code>.nvmrc</code>, and updated <code>@types/node</code> to ^22 ahead of Node 20 EOL (April 30, 2026)</>,
    ],
  },
  {
    version: '13.2',
    date: 'March 11, 2026',
    items: [
      <><strong>Security</strong> &mdash; Added <code>sanitizeString()</code> to inline chart editing (release names and legend labels) for defense-in-depth consistency</>,
      <><strong>Security</strong> &mdash; Sanitized Firestore-loaded project and release names in converters, matching the localStorage validation path</>,
      <><strong>Security</strong> &mdash; Removed user email interpolation from sharing error messages to prevent information leakage</>,
      <><strong>Security</strong> &mdash; Sanitized raw Firestore error in cloud mode-switch re-thrown error via <code>sanitizeFirebaseError()</code></>,
      <><strong>Security</strong> &mdash; Added <code>maxLength</code> to project name, release name, and share email inputs for consistent client-side length limits</>,
      <><strong>Security</strong> &mdash; Applied <code>sanitizeString()</code> to share email and duplicate release name at point of entry</>,
    ],
  },
  {
    version: '13.1',
    date: 'March 11, 2026',
    items: [
      <><strong>Improvement</strong> &mdash; Replaced all remaining <code>window.confirm()</code> calls with styled <code>ConfirmDialog</code> component for consistent UX across project delete, release delete, member removal, and snapshot delete</>,
      <><strong>Improvement</strong> &mdash; Updated dependencies to latest within semver ranges: firebase 12.10.0, eslint 9.39.4, @types/react 19.2.14, @vitejs/plugin-react 5.1.4, firebase-tools 15.9.1</>,
    ],
  },
  {
    version: '13.0',
    date: 'March 11, 2026',
    items: [
      <><strong>Legal</strong> &mdash; Added Terms of Service and Privacy Policy links to persistent footer (browsewrap notice)</>,
      <><strong>Feature</strong> &mdash; First-run informational banner for new users (dismissible, non-blocking)</>,
      <><strong>Feature</strong> &mdash; Clickwrap consent modal required before enabling Cloud Storage (checkbox + agreement links)</>,
      <><strong>Feature</strong> &mdash; ToS acceptance recorded in Firestore (<code>users/{'&#123;uid&#125;'}</code>) for returning-user version verification</>,
      <><strong>Improvement</strong> &mdash; Centralized version constants in <code>src/lib/version.ts</code> (APP_VERSION, TOS_VERSION, APP_ID)</>,
    ],
  },
  {
    version: '12.6',
    date: 'March 9, 2026',
    items: [
      <><strong>Improvement</strong> &mdash; Added copyright headers to all 117 human-authored source files (GNU GPL v3 attribution)</>,
      <><strong>Improvement</strong> &mdash; Strengthened LICENSE file with author attribution block and Section 7 additional terms (Attribution Preservation, UI Notice Preservation)</>,
    ],
  },
  {
    version: '12.5',
    date: 'March 9, 2026',
    items: [
      <><strong>Bug Fix</strong> &mdash; Drag-and-drop release reordering now persists to Firestore in cloud mode (was silently lost on reload because diff-based saves only checked content fields, not array position)</>,
      <><strong>Bug Fix</strong> &mdash; Drag-and-drop project reordering now persists to Firestore in cloud mode (added <code>order</code> field to project documents)</>,
    ],
  },
  {
    version: '12.4',
    date: 'March 8, 2026',
    items: [
      <><strong>Docs</strong> &mdash; Added Quick Start Guide section to the About tab with a downloadable PDF covering project creation, releases, chart reading, and snapshots</>,
    ],
  },
  {
    version: '12.3',
    date: 'March 8, 2026',
    items: [
      <><strong>Bug Fix</strong> &mdash; Cloud sync no longer replaces local data with empty cloud results &mdash; guards added to both initial load and real-time sync to prevent silent data loss</>,
      <><strong>Bug Fix</strong> &mdash; &ldquo;Skip &mdash; Connect Without Uploading&rdquo; replaced with &ldquo;Cancel&rdquo; that stays in local mode, preventing data loss when cloud has no data</>,
      <><strong>UX</strong> &mdash; Cancelling the upload prompt during re-sign-in now reverts stored mode to local instead of switching to cloud without data</>,
    ],
  },
  {
    version: '12.2',
    date: 'February 22, 2026',
    items: [
      <><strong>Security</strong> &mdash; Firebase error messages are now sanitized before display, preventing internal details (project IDs, collection paths) from leaking to the UI</>,
      <><strong>Security</strong> &mdash; Project <code>owner</code> field from Firestore is now sanitized with <code>sanitizeId()</code> to prevent injection of control characters or oversized strings</>,
      <><strong>Security</strong> &mdash; User profile data (displayName, email) is now sanitized with <code>sanitizeString()</code> before writing to Firestore (defense-in-depth)</>,
      <><strong>Security</strong> &mdash; Project names in error messages are now sanitized to prevent control character injection</>,
      <><strong>Tests</strong> &mdash; Added 10 new security tests: sanitizeFirebaseError (6), owner sanitization (2), StorageContext error handling (2). Total: 696 tests across 45 files</>,
    ],
  },
  {
    version: '12.1',
    date: 'February 22, 2026',
    items: [
      <><strong>Bug Fix</strong> &mdash; &ldquo;Skip &mdash; Connect Without Uploading&rdquo; now correctly connects to cloud without uploading local data (was triggering upload)</>,
      <><strong>Bug Fix</strong> &mdash; Skipping the upload prompt now persists the cloud mode preference (was re-prompting on every reload)</>,
      <><strong>Bug Fix</strong> &mdash; Fixed <code>as any</code> type cast in cloud storage service (now uses proper <code>FirestoreSnapshot</code> type)</>,
      <><strong>Refactor</strong> &mdash; Created shared <code>ConfirmDialog</code> component for inline and modal confirmation dialogs, reducing code duplication across StorageSection and ProjectsTab</>,
      <><strong>Tests</strong> &mdash; Added 47 new tests: ConfirmDialog (13), StorageSection (30), StorageContext (4). Total: 686 tests across 45 files</>,
    ],
  },
  {
    version: '12.0',
    date: 'February 22, 2026',
    items: [
      <><strong>Architecture</strong> &mdash; Cloud is now the source of truth: switching to local no longer downloads cloud data (one-way upload only)</>,
      <><strong>Feature</strong> &mdash; Existence-based dedup: re-uploading projects that already exist in the cloud are automatically skipped, preventing duplicates</>,
      <><strong>Feature</strong> &mdash; Post-upload cleanup dialog prompts users to clear local copies after successful cloud upload</>,
      <><strong>Feature</strong> &mdash; Smart re-sign-in: detects local projects on cloud mode restoration and prompts to upload or skip</>,
      <><strong>Feature</strong> &mdash; &ldquo;Download All Projects as JSON&rdquo; button in cloud mode for backup and portability</>,
      <><strong>UX</strong> &mdash; Sign-out no longer downloads data &mdash; flushes pending writes and switches to local mode cleanly</>,
      <><strong>Robustness</strong> &mdash; Network errors during upload are surfaced to the user instead of silently creating duplicate projects</>,
    ],
  },
  {
    version: '11.3',
    date: 'February 21, 2026',
    items: [
      <><strong>UX</strong> &mdash; Cloud storage radio button now disabled until user signs in (was showing an error after click)</>,
      <><strong>UX</strong> &mdash; Sign-in buttons moved into the Storage section with helper text &ldquo;Sign in to enable cloud storage and sharing&rdquo;</>,
      <><strong>Refactor</strong> &mdash; AccountSection merged into StorageSection for a more intuitive settings layout</>,
    ],
  },
  {
    version: '11.2',
    date: 'February 20, 2026',
    items: [
      <><strong>Security</strong> &mdash; Sharing functions now enforce owner-only access (prevents editors from adding/removing project members)</>,
      <><strong>Security</strong> &mdash; All user text inputs sanitized at point of entry via <code>sanitizeString()</code> (project names, release names, snapshot names, export attribution, Prepared By)</>,
      <><strong>Security</strong> &mdash; HTTP security headers added: X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy</>,
      <><strong>UI</strong> &mdash; Share button now only visible to project owners in cloud mode</>,
      <><strong>UI</strong> &mdash; Export attribution inputs now have <code>maxLength</code> enforcement</>,
    ],
  },
  {
    version: '11.1',
    date: 'February 20, 2026',
    items: [
      <><strong>Bug Fix</strong> &mdash; export attribution now persists correctly in cloud mode (was lost on save/load)</>,
      <><strong>Bug Fix</strong> &mdash; &ldquo;Prepared By&rdquo; field can now be cleared to empty in cloud mode</>,
      <><strong>Bug Fix</strong> &mdash; changing export attribution now triggers cloud save</>,
      <><strong>Refactor</strong> &mdash; ChangelogTab converted to data-driven rendering (512 &rarr; ~50 LOC component + data file)</>,
      <><strong>Refactor</strong> &mdash; FirestoreGanttStorageService decomposed into focused modules (559 &rarr; ~280 LOC)</>,
      <><strong>Refactor</strong> &mdash; StorageContext switchMode logic extracted to standalone functions (217 &rarr; 105 LOC)</>,
      <><strong>Refactor</strong> &mdash; SettingsTab split into StorageSection, AccountSection, and ExportAttributionSection sub-components</>,
      '35 new tests across 2 new test files; total test count: 616 across 40 files',
    ],
  },
  {
    version: '11.0',
    date: 'February 20, 2026',
    items: [
      <><strong>Cloud Storage</strong> &mdash; optional Firebase/Firestore backend with Google and Microsoft SSO authentication</>,
      <><strong>Settings Tab</strong> &mdash; new tab for storage mode selection, account management, and export attribution</>,
      <><strong>Real-Time Sync</strong> &mdash; changes sync across devices and tabs in cloud mode via Firestore onSnapshot</>,
      <><strong>Project Sharing</strong> &mdash; share projects with team members as owner, editor, or viewer (cloud mode)</>,
      <><strong>Export Attribution</strong> &mdash; exported JSON now includes preparer name, identifier, and timestamp</>,
      <><strong>Origin and edit history</strong> &mdash; projects stored in the cloud record the account that created them and keep a rolling audit trail of edits (up to 50 entries per project, oldest dropped)</>,
      'Local/cloud mode switching with automatic data migration in both directions',
      'Firestore security rules for project-level access control',
      'About page updated with dual-storage documentation',
      'All chart display settings are per-user (personal preferences, even on shared projects)',
    ],
  },
  {
    version: '10.0',
    date: 'February 20, 2026',
    items: [
      <><strong>Storage Abstraction Layer</strong> — internal refactoring to support future cloud storage, with zero functional changes</>,
      'Introduced StorageDriver and GanttStorageService interfaces for pluggable storage backends',
      'All data persistence now routes through a storage service instead of direct localStorage calls',
      'Added Firebase SDK (conditionally initialized, inactive until cloud mode is enabled in a future release)',
      'New StorageContext provides storage service to all components via React context',
      'Theme preference continues to use localStorage directly (unaffected by storage mode)',
      '37 new tests added (497 total, up from 459) covering storage driver, service, and context',
      'All 497 tests pass, production build succeeds, zero functional changes for users',
    ],
  },
  {
    version: '9.0',
    date: 'February 16, 2026',
    items: [
      <><strong>Import Warning Dialog</strong> — importing now shows a confirmation dialog when existing data would be replaced</>,
      <><strong>Customizable Completed Release Color</strong> — completed releases now use a configurable color instead of hardcoded green</>,
      <><strong>Completed Release Solid Bar</strong> — completed releases render as a single solid bar from start to late finish (no hatching, since there is no uncertainty for delivered releases)</>,
      <>New &ldquo;Completed&rdquo; color picker in Chart Settings (always visible)</>,
      'All 10 color presets updated with Completed Bar color (default: light green #90ee90)',
      <>Chart Settings color picker labels shortened for cleaner layout (e.g., &ldquo;Solid Bar&rdquo; instead of &ldquo;Solid Bar Color&rdquo;)</>,
      'Color picker grid now uses flexible layout to accommodate 5-6 pickers dynamically',
      'Backwards compatible: new completedBar field defaults gracefully for existing data',
    ],
  },
  {
    version: '8.0',
    date: 'February 13, 2026',
    items: [
      <><strong>Most Likely Finish Date</strong> — optional per-release date field rendered as a vertical line within the hatched bar</>,
      <>New optional date input on the Releases tab: &ldquo;Most Likely Finish Date (Optional)&rdquo;</>,
      'Validation ensures the Most Likely date falls between the Early and Late Finish dates',
      <>Toggle in Chart Settings: &ldquo;Show Most Likely Finish&rdquo; controls visibility for all releases</>,
      'Configurable line color via new color picker (only shown when toggle is on)',
      'Click-to-edit inline on the chart — same UX pattern as Start, Early, and Late dates',
      <>Editable legend entry: &ldquo;Most Likely Finish&rdquo; (shown when toggle on and at least one release has the date)</>,
      'Smart label suppression: ML date label hidden when too close to Start, Early, or Late labels (40px threshold)',
      'Line uses the existing Vertical Line Width setting for consistent appearance',
      'All 10 color presets updated with Most Likely Line color (defaults to hatched bar color per preset; red for Grayscale for visibility)',
      'Snapshots capture Most Likely data per-release, line color, and legend label',
      'Export/Import fully supports the new field with sanitization and validation',
      '35 new tests added (428 total, up from 393) — all passing',
      'Backwards compatible: all new fields are optional with defaults, no migration needed',
      <><strong>Post-release refactoring:</strong> 7 bug fixes (showTodayLine persistence, deprecated onKeyPress, dark mode preset buttons, empty label rejection, ML cross-validation), DRY improvements (shared validateReleaseDateChange, formatDateLocale utility), 19 additional tests (447 total)</>,
    ],
  },
  {
    version: '7.1',
    date: 'February 9, 2026',
    items: [
      <><strong>Codebase Refactoring</strong> — improved maintainability, readability, and test coverage with zero functional changes</>,
      'Eliminated ~140 lines of duplicated validation code across storage, export, and snapshot utilities (DRY)',
      'Wired up useChartCalculations hook as single source of truth for chart math (fixed stale constants)',
      'Reduced GanttChart props from 52 individual to 9 grouped props for cleaner component API',
      'Extracted ChartReleaseBar component from GanttChart (120 lines → self-contained, testable component)',
      'Extracted useEffectiveChartProps hook for snapshot vs live data resolution',
      'Fixed barrel export gap for useKeyboardShortcuts hook',
      'Added 66 new tests across 6 new test files: useSnapshots, SnapshotBar, ChartLegend, ChartSettings, ChartReleaseBar, useEffectiveChartProps',
      'Test suite expanded from 327 to 393 tests (28 test files)',
      'All 393 tests pass, production build succeeds, type-check clean',
    ],
  },
  {
    version: '7.0',
    date: 'February 9, 2026',
    items: [
      <><strong>Release Plan Snapshots</strong> — save read-only historical records of your release plan after each sprint review</>,
      'Chip navigation bar above the chart to toggle between Current and saved snapshots',
      <>One-click snapshot creation with optional custom name (defaults to today&apos;s date)</>,
      'Snapshots capture releases, chart colors, legend labels, project finish date, and Prepared By',
      'Historical snapshots are fully read-only — inline editing of names, dates, and legend labels is disabled',
      'Date Prepared is frozen to the snapshot timestamp for historical accuracy',
      'Read-only banner appears below the chart to avoid layout shift when toggling',
      'Delete old snapshots you no longer need (with confirmation)',
      'Snapshots cascade-delete when their parent project is deleted',
      'Export/Import now includes snapshots — share full history via JSON',
      'Snapshots stored in separate localStorage key for data isolation',
      'Added Prepared By field in Chart Settings with show/hide toggle',
      'Security: full validation and sanitization for all snapshot data on load and import',
      'Limits: 100 total snapshots, 50 per project, 2MB storage cap',
    ],
  },
  {
    version: '6.1',
    date: 'February 7, 2026',
    items: [
      <><strong>Row Spacing Control</strong> — new S/M/L setting to tighten or loosen space between release rows</>,
      'Defaults to Medium; Small tightens rows, Large matches previous spacing',
      'Bar Height now uses compact S/M/L labels to fit both controls on one row',
      'Independent of bar height — adjust spacing without changing bar size',
    ],
  },
  {
    version: '6.0',
    date: 'February 6, 2026',
    items: [
      <><strong>Click-to-Edit Dates on Chart</strong> — click any date label below a bar to edit it inline</>,
      'Date picker appears directly on the chart for quick date adjustments',
      'Validates date ordering in real-time (start < early finish ≤ late finish)',
      'Chart automatically rescales when dates change',
      'Same intuitive pattern as release name editing',
      <><strong>Configurable Bar Height</strong> — Small/Medium/Large options in Chart Settings</>,
      'Larger bars look better when displaying fewer releases',
    ],
  },
  {
    version: '5.7',
    date: 'February 6, 2026',
    items: [
      <><strong>Productivity Release</strong> — duplicate release, keyboard shortcuts, and dark mode</>,
      'Added Duplicate Release button — one-click release cloning with dates shifted forward',
      'Added keyboard shortcuts: Escape to cancel edits, Ctrl/Cmd+S to save forms, arrow keys for tab navigation',
      'Added Dark Mode with system preference detection (light/dark/system toggle)',
      'Theme persists to localStorage separately from app data',
      'All components updated with theme-aware styling',
    ],
  },
  {
    version: '5.6',
    date: 'February 3, 2026',
    items: [
      <><strong>Security Hardening Release</strong> — comprehensive input validation and sanitization</>,
      'Added sanitizeString() and sanitizeId() functions to remove control characters and limit lengths',
      'Added isValidHexColor() and sanitizeColor() for strict color input validation',
      'Enhanced data import with full sanitization of all string fields (projects, releases, labels)',
      'Added file size limit (1MB) and array limits (50 projects, 500 releases) to prevent DoS via imports',
      'Added date format validation on imported release dates (rejects invalid calendar dates)',
      'Added whitelist validation for display settings (font sizes, colors, line widths)',
      'Added whitelist validation for color preset names',
      'Enhanced localStorage loading with full data validation (defense-in-depth)',
      'All imported/loaded IDs now sanitized to alphanumeric + hyphens only (safe for SVG pattern IDs)',
      'npm audit: 0 vulnerabilities maintained',
    ],
  },
  {
    version: '5.5',
    date: 'February 2, 2026',
    items: [
      'Upgraded Next.js from 15.5.11 to 16.1.6 (major version upgrade)',
      'Turbopack is now the default bundler (faster builds)',
      'Removed ESLint bridge packages (@eslint/compat, @eslint/eslintrc, @eslint/js) — eslint-config-next@16 exports native flat config',
      'Simplified eslint.config.mjs to use native Next.js 16 flat config directly',
      'Removed obsolete eslint config block from next.config.js',
      'Refactored project auto-selection from useEffect to computed value (fixes react-hooks/set-state-in-effect lint rule)',
      'Removed unused useEffect import from main page',
      'npm audit: 0 vulnerabilities — fully JFrog scan ready',
      'All 288 tests pass, build succeeds, lint clean',
    ],
  },
  {
    version: '5.4',
    date: 'February 2, 2026',
    items: [
      'Upgraded Next.js from 14.2.35 to 15.5.11 (major version upgrade)',
      'Upgraded React from 18 to 19 and React DOM from 18 to 19',
      'Updated @types/react and @types/react-dom to v19',
      'Migrated Context.Provider to React 19 direct Context syntax',
      'Aligned eslint-config-next to 15.5.11 to match Next.js version',
      'Resolved all Next.js 14 CVEs (GHSA-h25m, GHSA-9g9p) by upgrading to 15.x',
      'All 288 tests pass on React 19 with zero code changes required',
    ],
  },
  {
    version: '5.3',
    date: 'February 2, 2026',
    items: [
      'Upgraded ESLint from v8 to v9 to resolve moderate security vulnerability (GHSA-p5wg)',
      'Upgraded eslint-config-next from 14.0.4 to 15.1.7 for ESLint 9 compatibility',
      'Migrated to ESLint flat config format (eslint.config.mjs) for forward compatibility',
      'Added ESLint bridge packages (@eslint/js, @eslint/eslintrc, @eslint/compat)',
      'Fixed 21 unescaped entity lint errors across JSX components',
      <>Changed lint command from &ldquo;next lint&rdquo; to &ldquo;eslint .&rdquo; for ESLint 9 support</>,
      'Reduced npm audit vulnerabilities from 5 to 1 (remaining: Next.js CVE that does not apply to Pages Router)',
    ],
  },
  {
    version: '5.2',
    date: 'February 1, 2026',
    items: [
      'Expanded automated test suite from 157 to 288 tests across 19 test files',
      'Added tests for useProjects hook: CRUD operations, form state, cascade delete (23 tests)',
      'Added tests for useReleases hook: CRUD operations, validation, toggle operations (27 tests)',
      'Added tests for ProjectsTab component: rendering, form, edit/delete, navigation, validation (20 tests)',
      'Added tests for ReleasesTab component: rendering, project selection, form, toggles (18 tests)',
      'Added tests for UI components: Tabs, DragHandle, ColorSwatchPicker, GrayscaleSwatchPicker, PresetButtonGroup (34 tests)',
      'Added tests for static pages: AboutTab and ChangelogTab (9 tests)',
    ],
  },
  {
    version: '5.1',
    date: 'January 29, 2026',
    items: [
      'Added automated test suite with 157 tests across 8 test files (Vitest + React Testing Library)',
      'Fixed date validation bug: invalid calendar dates (e.g., Feb 30, Month 13) are now rejected',
      'Fixed timezone inconsistency: date comparisons now use local timezone consistently',
      'Fixed potential ID collision by replacing Date.now() with unique ID generator',
      'Improved data import validation: projects and releases are now schema-validated on import',
      'Fixed chart rendering edge case when all release dates are identical',
      'Consolidated duplicate localStorage save effects in state management',
      'Removed unused useLocalStorage hook (dead code cleanup)',
      'Fixed date input placeholder styling: empty inputs show mm/dd/yyyy in light gray, entered values in dark color',
      'Copy chart as image button now excluded from captured images',
      <>Improved inline &ldquo;Releases for&rdquo; dropdown styling on Releases tab</>,
    ],
  },
  {
    version: '5.0',
    date: 'January 22, 2026',
    items: [
      'Complete architectural refactoring to Feature Modules pattern',
      'Extracted utilities, types, and components for better maintainability',
      'Reduced token usage for AI-assisted development by 75-85%',
      'Improved code organization with feature-based folder structure',
      'Created centralized context for state management',
      'All features work identically - zero functional changes for users',
    ],
  },
  {
    version: '4.4',
    date: 'January 21, 2026',
    items: [
      'Enhanced Chart Settings with configurable display options',
      'Added Release Name Font Size control: Small (14px), Medium (16px), or Large (18px)',
      'Added Date Label Font Size control: Small (9px), Medium (11px), or Large (13px)',
      'Added Date Label Color control: grayscale swatches from light gray to black for better contrast',
      <>Added Vertical Line Width control: Thin (2px), Medium (3px), or Thick (4px) for Today&apos;s Date and Project Finish Date lines</>,
      'Increased left margin space for release names and optimized chart layout',
      'All display settings persist to localStorage and survive export/import',
    ],
  },
  {
    version: '4.3',
    date: 'January 21, 2026',
    items: [
      'Added release visibility toggle: hide releases from chart while keeping them in the list',
      'Added completion status: mark releases as done to render them in green',
      <>Enhanced Releases tab with &ldquo;Show&rdquo; checkbox and &ldquo;Mark Done&rdquo; button for each release</>,
      'Completed releases display in light green (solid) and forest green (hatched)',
    ],
  },
  {
    version: '4.2',
    date: 'January 20, 2026',
    items: [
      'Added optional project finish date field (Projects tab)',
      <>Renamed &ldquo;Chart Color Settings&rdquo; to &ldquo;Chart Settings&rdquo;</>,
      'Moved chart display toggles to Chart Settings section (cleaner exported images)',
      'Added project finish date vertical line visualization (bright green by default)',
      'Added quarter labels (Q2, Q3, Q4) to timeline above vertical gridlines',
      'Enhanced Chart Settings with toggle controls and finish date color picker',
    ],
  },
  {
    version: '4.1',
    date: 'January 20, 2026',
    items: [
      <>Removed &ldquo;Gantt Chart:&rdquo; label prefix from chart display (project name only)</>,
      'Added collapsible color settings section (collapsed by default)',
      'Made legend labels editable with localStorage persistence',
      <>Enhanced About page formatting (bolded &ldquo;GanttApp&rdquo; in description)</>,
    ],
  },
  {
    version: '4.0',
    date: 'January 19, 2026',
    items: [
      'Revert from Firebase to localStorage for better data persistence',
      'While Firebase provided cloud storage, anonymous authentication sessions expired unpredictably',
      'localStorage puts users in control - data persists until they choose to clear their browser cache',
      'Export/Import feature provides reliable backup mechanism',
    ],
  },
  {
    version: '3.5',
    date: 'January 19, 2026',
    items: [
      'Add configurable chart colors with preset themes',
      <>Users can now customize solid bar, hatched bar, and today&apos;s line colors</>,
      'Includes preset color themes: Classic Blue, Ocean Green, Purple Haze, Sunset Orange, Ruby Red',
    ],
  },
  {
    version: '3.4',
    date: 'January 19, 2026',
    items: [
      'Add intelligent label hiding on Gantt chart to prevent overlapping date labels',
    ],
  },
  {
    version: '3.3',
    date: 'January 19, 2026',
    items: [
      'Add real-time validation for project names, release names, and date logic',
    ],
  },
  {
    version: '3.2',
    date: 'January 19, 2026',
    items: [
      'Add Change Log accessible via footer link',
    ],
  },
  {
    version: '3.1',
    date: 'January 18, 2026',
    items: [
      'Fix timezone bug in date display',
    ],
  },
  {
    version: '3.0',
    date: 'January 18, 2026',
    items: [
      'Initial release with Firebase integration',
      'Project and release management',
      'Gantt chart visualization with uncertainty ranges',
    ],
  },
  {
    version: '2.1',
    date: 'January 17, 2026',
    items: [
      'Add copyright footer and GNU GPL v3 license',
    ],
  },
  {
    version: '2.0',
    date: 'January 17, 2026',
    items: [
      'Add Export/Import functionality and copy chart as image',
    ],
  },
  {
    version: '1.0',
    date: 'January 17, 2026',
    items: [
      'Initial release with localStorage, Projects, Releases, and Gantt chart',
    ],
  },
];
