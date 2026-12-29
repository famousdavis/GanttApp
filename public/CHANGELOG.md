# Change Log

## Version 0.40.6 (2026-12-29)

### Fixed

- **If the answer to "Leave project" comes after you've signed out, it no longer affects whoever has signed in since.** Before, in a rare case, the project could disappear from that person's page and, if they owned it, be deleted from their account.

If a GanttApp tab has been open since before this release, reload it.

## Version 0.40.5 (2026-12-28)

### Changed

- **Deleting a project from your account also deletes its releases and saved snapshots.** If that can't be done, the project stays, and GanttApp tells you why.
- **Importing a file that replaces a project does the same** for the project it replaces.

If a GanttApp tab has been open since before this release, reload it.

## Version 0.40.4 (2026-12-27)

### Security

- **Updated packages with published security advisories.** Nothing changes in how the app looks or works, and none of these packages is in the code your browser loads. All were published more than 60 days ago.
- **protobufjs 7.6.6** (was 7.6.5), which Firebase uses on the server, fixes two advisories.
- **Vitest 4.1.12** (was 4.1.5), **undici 7.30.1** (was 7.29.1), **zod 4.6.7** (was 4.4.3), **fast-uri 3.1.9** (was 3.1.8) and **qs 6.17.1** (was 6.15.1), used only to test and check the app, fix 19 more.

### Changed

- **@testing-library/jest-dom 7.0.1** (was 6.10.0) and **@types/node 24.19.2** (was 24.19.1), used only in development.

## Version 0.40.3 (2026-12-26)

### Changed

- **When you sign in, GanttApp asks you to accept the new Terms of Service and Privacy Policy, effective December 31, 2026.** If you're already signed in and haven't accepted them, it signs you out the next time you open it, so that you can accept them when you sign in again.
- In Settings, the hint for the export Identifier is now "e.g., team name".

If a GanttApp tab has been open since before this release, reload it.

## Version 0.40.2 (2026-12-22)

### Fixed

- **Screen readers now read the guide's link on the About page clearly:** "Open PDF (Quick Reference Guide, opens in a new tab)". Before, it had a stray space and a colon in the middle.
- **On the About page, a link's arrow (↗) no longer drops onto a line by itself** when the window is narrow.

## Version 0.40.1 (2026-12-22)

### Fixed

- **Changes no longer stop saving after you've been offline or your computer has been asleep.** If GanttApp couldn't renew your sign-in at that moment, nothing more in that tab was saved, even back online, and you weren't told. Now those changes are saved once you're back online.

## Version 0.40.0 (2026-12-17)

### Changed

- **Signing in now means your account.** Signed in, you see and save the projects in your account. Signed out, you see the projects saved in this browser. There is no separate storage setting.
- **Signing in or out never deletes the projects saved in this browser.** When you move a project into your account, it leaves this browser only once it's safely there, and you can keep a copy here.
- **The account button opens one small dialog, on every page.** Sign-in and storage are no longer in Settings.
- **You can move this browser's projects into your account from that dialog.** Nothing is ticked until you choose. Each one arrives as a new project, with its color and archive.
- **Moving a project never changes your account's settings.** If this browser's work week is different from your account's, a project with no work week of its own keeps this browser's, shown as its custom work week.
- **Download All Projects as JSON is gone from Settings.** Export All on the Projects page does the job. When you import a file you exported while signed in, "Merge into workspace" is now selected first, instead of "Replace entire workspace".
- **Signing in asks which account to use,** so a shared computer doesn't sign you in as the last person.

### Added

- **If some changes haven't reached your account when you sign out, you're asked** whether to stay signed in, keep your project edits in this browser for your account, or sign out anyway.
- **If your account can't be reached, GanttApp says so and keeps trying,** instead of showing an empty list.

### Fixed

- **A shared project no longer stays hidden when a save is slow.** If you accepted an invitation while a change took more than 10 seconds to save, the project didn't appear until your next visit. It now appears once the change is saved.
- **Text in an open form is no longer cleared when a shared project arrives.**
- **Two quick changes on a poor connection no longer end with the older one.** If you made two changes a few seconds apart while offline or on a slow connection, the earlier one could be what reached your account, even though your screen showed the later one.
- **Two rarer losses are fixed.** Merging an import while a shared project was arriving could delete that project's snapshots. And after you deleted a project that was already deleted on another device, later changes weren't saved.

If a GanttApp tab has been open since before this release, reload it.

## Version 0.39.3 (2026-12-13)

### Fixed

- **Accepting a project invitation no longer loses changes that had not yet reached your account.** Before, they could be lost, and sometimes no later change in that session was saved.

## Version 0.39.2 (2026-12-12)

### Fixed

- **Signing out no longer deletes projects kept in this browser.** Copies you chose to keep after an upload, and projects saved by another GanttApp tab, stay in this browser.

## Version 0.39.1 (2026-12-11)

### Fixed

- **Deleting a project while signed in to Cloud Storage no longer reports "Project deleted, but its saved snapshots could not be removed. Permission denied."** The project's saved snapshots are now removed first, and the project after them. Before, the project could reach the cloud first. The security rules check a snapshot delete against its project, so once the project was gone they refused it. When the project got there earlier still, its snapshots could be left behind in the cloud with no message. Snapshots left behind like this do not count toward the 100-snapshot limit. (Corrected December 28, 2026: this entry used to say that no one could open them. That was wrong. See the GanttApp advisory at spertsuite.com/security.)

### Changed

- **If a project's snapshots cannot be removed, the project is not deleted.** It stays as it was, with its releases and snapshots, and the message reads "This project was not deleted, because its saved snapshots could not be removed." followed by the reason. Before, the project was deleted anyway.
- **After you confirm a delete, the project's tile stays on screen until its snapshots are removed.** In Cloud Storage that takes a round trip to the server. Keyboard focus stays on the tile's Delete button until the tile goes, then moves to the next tile, as before.

### Note

- A change that arrives while the snapshots are being removed, such as a collaborator's edit, is kept: the delete is applied to the latest data, not to a copy taken before the wait.
- Snapshots left behind by earlier deletes stay in the cloud; this release does not remove them.
- Tested in 3,108 automated tests in 154 files, all passing (3,103 before). Of the 7 new or rewritten tests, 6 fail against version 0.39.0. The seventh checks that a change made during the wait is kept; version 0.39.0 never waited, so it passes there, and it was proved by breaking that step on its own. The cloud failure itself was not reproduced: it was worked out from the code and the security rules.

## Version 0.39.0 (2026-12-05)

### Added

- **Counts page visits with Vercel Web Analytics, as the SPERT® Suite Privacy Policy 1.5 §2.8 describes.** Page addresses are sent without their query string or project identifiers; no cookies. An invitation link's token, which is in the query string, is never sent.
- **An address GanttApp has no page for is counted without its content.** Each part of the path becomes "[id]", and the page is named as the 404 page, so nothing typed after the domain name reaches Vercel.

## Version 0.38.3 (2026-12-05)

### Added

- **You can now leave a project someone shared with you.** On the Projects tab, a project you are a member of but do not own shows a Leave project button where its owner sees Delete. You are asked first: you will no longer see the project or be able to open it, and its owner can add you back at any time, without asking you. Once you have left, the project goes from your list straight away, with its releases and snapshots, and a note says "You left “‹name›”." Nothing of the project is deleted: it stays with its owner and anyone else it is shared with.
- **If a project cannot be left, you are told why, and nothing changes.** The note reads "You couldn’t leave “‹name›”: ‹reason›. Nothing was changed.", where the reason is that you are no longer a member of it, that you are its owner, that the server refused it, that the server could not be reached, or that something went wrong.

### Changed

- **Edits not yet saved wait while you leave a project.** An edit to the project you are leaving is not sent after you have left it; an edit to any other project is sent as soon as the Leave is done, or refused.
- **After you leave a project, or its owner removes you, no save writes it again.** Before, a save in the moment before the project left the screen could try to write it back as a new project.

### Note

- Leaving removes only your own entry from the project's members. The project's history of changes does not record that you left: the security rules let a member who leaves change nothing else.
- Tested in 3,086 automated tests in 153 files, all passing (3,064 before). Of the 22 new tests, 20 fail against version 0.38.2; the other two check that Leave is not offered to an owner or in local mode, and were proved by breaking each check on its own. The write was also checked on the Firestore emulator: the landing page's rules at version 2.15.14 allow it, and the rules before them refuse it.

## Version 0.38.2 (2026-12-03)

### Changed: development tools only

Nothing changes in how the app looks or works. Every package updated here is used only to build, test or check the app; none of them is part of what the browser loads.

- **Vite 7.3.7** (was 7.3.5), the tool the automated tests run on. It fixes five published security advisories in Vite's development server: GHSA-587h-7wmj-h5pm (high), GHSA-698v-4r3x-3vcv, GHSA-r825-w8mm-5pxw and GHSA-rq7h-c2jc-7f22 (moderate), and GHSA-9jrq-w75r-8gcw (low).
- **esbuild 0.28.2** (was 0.27.7), which Vite uses. It fixes GHSA-g7r4-m6w7-qqqr (low).
- **@types/node 24.19.1** (was 24.12.2), still matching Node 24; **@testing-library/jest-dom 6.10.0** (was 6.9.1); and **eslint-plugin-sonarjs 4.2.2** (was 4.0.3), the code-complexity check.

### Taken before the 60-day wait

- **Vite 7.3.7 was published on 2026-10-06 at 05:11 UTC,** about 59 days before this release. It clears the suite's 60-day wait on 2026-12-05 at 05:11 UTC. William approved taking it early, on 2026-12-03: "Tonight, a day early." It is a development tool only, so this is his approval, not the security exception for shipped code. Every other version here was published more than 60 days ago.

### Tested

- **Each step changed exactly what was predicted before it ran.** Vite alone; then esbuild and its 26 platform packages; then @types/node with undici-types 7.24.6; then jest-dom; then sonarjs, with globals 17.13.0 and two new packages of its own, yaml 2.9.1 and @sonarsource/analyzer-commons-configurations 2.31.0-5284. In all, 33 packages changed and 2 were added; none was removed.
- **npm audit: 31 distinct advisories, down from 37** (25 findings, down from 28). The 8 advisories in packages installed for production are unchanged. They are in @grpc/grpc-js and websocket-driver, which the app never loads in the browser.
- **The code check reports the same 12 complexity findings under sonarjs 4.2.2 as under 4.0.3,** at the same lines with the same scores.
- **3,064 automated tests in 153 files, all passing, none changed.** The type check and the production build pass.

## Version 0.38.1 (2026-12-03)

### Changed

- **In the chart legend, Most Likely Finish now comes right after Delivery Uncertainty.** It used to come last, after Today's Date (or Status Date) and Project Finish Date. Those two lines span the whole project, while a Most Likely Finish line is drawn for each release, inside that release's delivery-uncertainty window, so it belongs with the release entries. The legend now reads: Completed, In Progress, Design, Code, Test, Delivery Uncertainty, Most Likely Finish, Today's Date, Project Finish Date. Copied chart images show the same order.

### Internal

- **`ChartLegend.tsx`:** the Most Likely Finish entry moved unchanged, and the order comment above the legend now names every entry.
- **Tested in 3,064 automated tests in 153 files, all passing (3,063 before).** The new test renders every legend entry and checks their order; against the legend as it was in version 0.38.0, it fails. Checked in Chrome on the development build: the order is as above, and clicking Most Likely Finish still opens its label for editing.

## Version 0.38.0 (2026-12-03)

### Added

- **The project finish date can be set and changed in Chart Settings,** in a date field beside Show Finish Date, as well as on the Projects tab. It sets the finish date of the project shown on the chart, and is saved when you leave the field or press Enter. Emptying the field removes the finish date.
- **Show Finish Date is always shown in Chart Settings.** It was hidden until the project had a finish date, so nothing in Chart Settings showed a new user where one is set.
- **Entering a project's first finish date ticks Show Finish Date** if it had been unticked, so the date appears on the chart at once. Changing or removing a date leaves the box as it is. Show Finish Date applies to all your projects.

### Changed

- **A half-typed or out-of-range finish date never replaces the saved one.** The field is outlined in red and says "Please enter a complete date" or "Date must be between 2000 and 2050", followed by "The saved date is unchanged." A date input reports a half-typed date as empty, the same as a deliberate clear, so the browser's own "incomplete" flag tells the two apart.
- **A finish date outside the project's work week shows the same amber note as on the Projects tab,** without blocking it.

### Internal

- **`ChartSettings`** takes `projectFinishDate`, `setProjectFinishDate` and `workDays` in place of `hasProjectFinishDate`, and is keyed by the shown project so a half-typed entry never carries over to another project. `GanttChart` passes the shown project's current finish date (`liveProjectFinishDate`), not the date the chart draws: while a snapshot is open, the chart keeps the snapshot's date and the field edits the project's own, as the status-date field does. New `withProjectFinishDate` (`src/features/chart/projectFinishDate.ts`) sets the date; a removed date is written as `undefined`, as the Projects tab does. Nothing new is stored.
- **Tested in 3,063 automated tests in 153 files, all passing (3,047 before).** Ten new Chart Settings tests cover the field, five cover `withProjectFinishDate`, and one renders the real chart. Each change was undone on its own to see its tests fail: ignoring the half-typed flag (1 failed), clearing on an out-of-range date (1), no automatic tick (1), passing the chart's drawn date instead of the project's (1), no date check in `withProjectFinishDate` (1), and saving an unchanged date (3). Checked in Chrome on the development build: typing a first finish date saved it, ticked Show Finish Date and drew the labelled line; deleting only the day part and leaving the field kept the saved date and showed the message.

## Version 0.37.0 (2026-12-03)

### Added

- **The project finish date is labelled on the Gantt chart.** While Show Finish Date is on, the date appears above the finish line, on the same row as today's date, as "Aug 31, 2027". Hovering over it shows "Project finish date: August 31, 2027". The label is part of the chart, so it appears in copied images and in snapshots.
- **The label is drawn in the finish line's colour at half brightness, so it can be read.** The default line colour, bright green, is 1.37:1 against the chart's white background, too faint for text; at half brightness it is 5.14:1, and every color preset's finish label is at least 5.1:1.

### Changed

- **When today and the finish date are close, their labels sit side by side instead of on top of each other.** Today's label ends just before its line and the finish label starts just after its own; near the edge of the chart the pair moves inward together, so neither is cut off. On an 11-month chart this applies when the two dates are within about 26 days. When the dates are further apart, today's label is centred over its line, as before.

### Internal

- **New `src/features/chart/headerDateLabels.ts`:** `layoutHeaderDateLabels` places the two labels from their line positions and text, using an estimated 6.5 px per character, a little more than the widths measured in Chrome (31 px for "Dec 3", 72 px for "Aug 31, 2027"). New `formatDateMedium` in `dates.ts`. `GanttChart` draws the finish label (class `finish-date-label`) and places the today label through the same function. Nothing new is stored.
- **Tested in 3,047 automated tests in 152 files, all passing (3,030 before).** 9 new tests cover the label positions, including a sweep of close pairs across the whole chart; 2 cover the date format; 6 render the chart, including a contrast check of every preset's finish label. Each change was undone on its own to see its tests fail: drawing the label in the raw line colour (1 failed), never pushing labels apart (7), no right-edge shift (2), and no finish label (4). Checked in Chrome on the development build: far from today, six days from today at the chart's right edge (6 px between the labels, both inside the chart), and with Show Months on.

## Version 0.36.4 (2026-12-03)

### Fixed

- **The project finish date's line now appears even when the finish date is after the last release.** The chart's time axis ran only from the earliest release start to the latest release finish, and the finish-date line was drawn only inside it, while the legend still listed "Project Finish Date". So a project finishing after its last release showed the legend entry and no line. Now, while Show Finish Date is on, the axis reaches the project finish date, after the last release or before the first, so the line is always drawn: at the right end of the chart when the finish date comes after every release. The bars take up less of the width to make room.
- **Unticking Show Finish Date gives back the tighter chart,** with the axis fitted to the releases alone, as before.

### Changed

- **The status-date warning in Chart Settings now says the chart reaches the project finish date while Show Finish Date is on.** A status date between the last release and the finish date is drawn once the axis reaches it.

### Internal

- **`useChartCalculations`** takes `showFinishDateLine` as a sixth argument; while it is on and there are releases, a valid project finish date joins the dates the span is built from. Off or absent, the span is the releases' alone, so every other caller behaves as before. `GanttChart` passes the toggle. Nothing new is stored.
- **New shared test helper `src/test/renderGanttChart.tsx`**, used by v0.36.3's copy-image test and the new `GanttChart.finishDate.test.tsx`.
- **Tested in 3,030 automated tests in 151 files, all passing (3,018 before).** Seven new tests cover the span and five the rendered chart. Each change was undone on its own to see its tests fail: never adding the finish date to the span (5 failed), `GanttChart` not passing the toggle (2), and dropping the no-releases guard (1). Checked in Chrome on the development build with a finish date three months after the last release, with Show Finish Date on and off.

## Version 0.36.3 (2026-12-03)

### Fixed

- **A copied chart image no longer has a wide blank strip on the right on a large screen.** Copy Chart as Image copied a box as wide as the page, but the chart is always the same width, so in a window wider than about 1,230 px the image carried blank space after the chart: 368 px (about a quarter of the image) in a window 1,600 px or wider, and 238 px in a 1,470 px window. The copied box now ends at the chart's edge, so the image is the same size on any screen wide enough to show the whole chart: 1,168 px plus the legend's height. In a narrower window it is as wide as the page, as before. The page itself looks the same.

### Internal

- **`GanttChart.tsx`:** the element `copyChartAsImage` hands to html2canvas is `width: fit-content; max-width: 100%`, where it was a plain block. It has been a block since the chart was written; it showed only once the SPERT® Suite frame widened the page column from 1,136 px to 1,536 px in version 0.34.0.
- **Tested in 3,018 automated tests in 150 files, all passing (3,015 before).** The new `GanttChart.copyImage.test.tsx` clicks the copy button with html2canvas mocked and checks the element it receives: it sizes to its content, holds the header, chart and legend, and leaves the copy button out. With the fix undone, the sizing test fails. Measured in Chrome on the development build at 1,920, 1,470 and 1,024 px windows, with every legend entry shown.

## Version 0.36.2 (2026-12-01)

### Fixed

- **Signing in with Microsoft now accepts an invitation.** An invitation link sends you to GanttApp™ to sign in, and the invitation is accepted when you do. With a Microsoft work or school account it never was: GanttApp skipped accepting it for any sign-in whose email address Firebase did not mark verified, and Firebase marks no Microsoft sign-in verified. The server has accepted Microsoft sign-ins since September, so GanttApp now always asks it, and the server decides.
- **A slow sign-in no longer loses the invitation.** The invitation notice used to disappear 30 seconds after the page loaded, so a Microsoft sign-in with a second step (a code or an app approval) could take longer than that, and the project then arrived with nothing said. The notice now stays until you sign in, and the 30 seconds start only once you have.

### Changed: what the invitation notice says

- **After you sign in, the notice says "Verifying invitation…" until the server answers,** instead of still offering the sign-in buttons.
- **When the invitation is accepted, the notice names the project as before.** In local storage, which is where you are when you arrived signed out, it now adds "Switch to Cloud in Settings → Storage to view it.", because a shared project is kept in the cloud; "The project should now appear in your project list." is shown only in cloud storage.
- **When the invitation was for another SPERT® app, the notice says so:** "Your invitation was accepted in SPERT Story Map, not in GanttApp. Open SPERT Story Map to see it." It used to say you had been added to that other app's project, as if it were here.
- **When nothing could be accepted, the notice now says why, in amber:** no pending invitation for your address (and that if you accepted it before, you should already have access), your sign-in could not be used, your session expired, a temporary problem, or no answer within 30 seconds. Before, the notice simply went away. These show only when you arrived through an invitation link.
- **The Share dialog no longer tells an owner that personal Microsoft accounts are not supported when an invitation cannot be sent.** The server never gives that reason for sending, and personal Microsoft accounts cannot sign in to GanttApp at all.

### Internal

- **New `src/lib/claimPendingInvitations.ts`:** the claim, moved out of `AuthContext.tsx`, without its `emailVerified` check. It calls the callable whenever invitations are on and Cloud Functions is available, settles every answer as exactly one window event (`spert:models-changed` for rows, unchanged; the new `spert:invite-claim-settled` for no rows or a refusal), logs only the error code (`functions/failed-precondition` at debug, every other at error), and never throws. The event's name is in the new `src/lib/invite-claim-event.ts`, and its detail type beside `ClaimPendingInvitationsOutput` in `src/lib/firebase.ts`.
- **`useInvitationLanding`** has six states (`idle`, `pre_auth`, `claiming`, `claimed`, `claimed_elsewhere`, `failed`). It files rows on the app id `'ganttapp'`, shows a blank project name as "Untitled", needs the invitation key for every outcome, and runs its 30-second timer from `claiming`. Signing out while `claiming` goes back to `idle`. The wording is in the new `src/lib/claim-wording.ts`. `InvitationBanner` keeps one notice element in every state, so a screen reader announces each change.
- **Tested in 3,015 automated tests in 149 files, all passing (2,959 before).** The test that pinned the old check ("does not try to claim invitations for an unverified email") is inverted. Seven checks were each undone on their own to see their tests fail: the deleted check (18 tests failed), the app id the rows are filed on (11), the one code logged at debug (1), the new event's name (11), the notice shown while a signed-in user's claim is starting (2), the claim never throwing (2), and the 30-second timer starting at sign-in (2).

## Version 0.36.1 (2026-11-29)

### Fixed

- **Saving a shared cloud project no longer undoes a change made to its members or its history at the same moment.** A save read the project, then wrote all of it back, including its members, owner, origin and change log. A change made in between was lost: a member the owner had just removed came back, a member an invitation had just added was dropped, and an account id replaced when that account was deleted was written back into the project's history. A save now writes only what you changed (the name, finish date, work week, legend labels and order) plus one line in the change log, and does so in a transaction: if the project changes on the server after the save has read it, the save starts again from the new version. Members, owner, origin and creation date are never written by a save.
- **When a save of a new project failed partway, sending it again no longer re-creates that project.** The project had been created, but the next attempt created it again, which dropped any member added in between and reset its change log. It is now updated instead.
- **A save that failed because you were offline is sent again by itself.** It is tried again after 2 seconds, then after 4, 8 and 16, and then every 30 seconds, and at once when the browser says it is back online. Your changes stay on screen meanwhile, and a later edit is sent with them, so nothing is lost while the page stays open (closing the page while still offline loses unsent changes, as before).

### Changed: what you see offline

- **Editing a cloud project while offline now shows "Cloud sync error: Service temporarily unavailable" in Settings → Storage, a few seconds after the edit,** and the message clears once the change has been saved. Before, an offline save could wait without a word until the connection came back. A save the security rules refuse is not retried on a timer; it is sent again with your next change, as before.

### Internal

- **`firestore-save-executor.ts`:** phase 2 of a save (project updates, releases, project deletes and settings) runs in one `runTransaction`, with every read first and a `tx.update` limited to the save's own fields (new `projectUpdateFields`); a cleared work week or set of labels is removed with `deleteField()`. Phase 1 (new projects) is still a batch committed first, and a new `onNewProjectsCommitted` callback tells the cloud service which projects it created, so a failed phase 2 leaves them in the save baseline. No Firestore rules change: every field the update writes is already allowed, and owner and members are never in it.
- **`firestore-gantt-storage-service.ts`:** a failed save whose error is transient (`unavailable`, `deadline-exceeded`, `aborted`, `resource-exhausted`, `internal`, `unknown`, `cancelled`) is retried on a timer (2 s, doubling to 30 s) and on the browser's `online` event; the timer stops on dispose and on cancel.
- **Test fakes:** eight in-memory Firestore fakes stubbed `runTransaction` as a function that did nothing. They now run a real one (new `src/test/fakeRunTransaction.ts`) that follows the SDK: reads before writes, a document changed since it was read aborts the attempt and runs it again, and transient failures are retried up to 5 times. With the stubs left in place, 99 existing tests failed.
- **Tested in 2,959 automated tests in 147 files, all passing (2,945 before).** New: seven tests that land a change on the server between a save's read and its write (`firestore-save-executor.residual.test.ts`), and seven for the new-project retry and the automatic retry (`firestore-gantt-storage-service.sync.test.ts`). Each was seen to fail on version 0.36.0, apart from three controls that pass there by design, and each change was undone on its own to see its tests fail. Also checked once against the Firestore emulator with the production security rules, using test data only.

## Version 0.36.0 (2026-11-27)

### Changed: the About page

- **The About page has a new layout, shared across the SPERT® Suite: what GanttApp™ is, how it works, its guide, your data and storage, and the version and license.** Its heading is "About GanttApp™" (it was "About This App"). "How it works" lists four steps, from creating a project to taking snapshots. The guide row opens the Quick Reference Guide in a new tab, with its description from the Help Center, and a link leads to GanttApp's page in the Help Center. "Your data and storage" says where your projects are kept with and without cloud storage, and which chart settings are yours alone: colors, toggles and default legend labels are personal, while a legend label you edit on a project's chart is saved with that project, so everyone who shares it sees it. "Version and license" shows the version, with a "What's new" link to the changelog, the source code, the license, the trademarks and the GNU GPL's warranty text. Before, About said that chart labels were personal on a shared project, which was not so for a label edited on the chart.
- **The © year in the footer and on About is the current year.** It was fixed at 2026.

### Fixed

- **Chart Settings no longer runs off the side of the window at 125 % and 150 % zoom.** With Chart Settings open, the page was 124 and 295 pixels too wide there. Its six display settings and its row of toggles now wrap onto a second line when the window is narrow, and stay on one line when it is wide.
- **On the Gantt Chart, Date Prepared and the copy button end at the chart's right edge**, not at the far side of the page (368 pixels past the chart on a 1,920-pixel window, 48 at 1,280). A copied chart image keeps its size; in it, Prepared By and Date Prepared now sit at the chart's right edge, as on screen.
- **The Storage settings' error and success messages are easier to read.** The error lines were #e53e3e, 4.12:1 in the light theme and 4.30:1 in the dark; they are now the frame's error red, 8.35:1 and 12.21:1. The "exported successfully" line was #38a169, 3.24:1; it is now the frame's success green.

### Internal

- **The SPERT® frame's stylesheet, `styles/spert-frame.css`, is re-vendored at version 4** (md5 `7f8e40a37b008027e06123fe13e1b2f8`), byte for byte from `spert-suite-docs`. Version 4 adds the About page's classes (`.sf-about`, `.sf-guides`, `.sf-about-legal`). `frame-stylesheet.test.ts` pins the new md5 and version.
- **`AboutTab.tsx` is rewritten on the frame's classes**, with no inline style and no colour of its own, and renders as `main`'s next child after the heading row, outside the `.sf-below` wrapper the other tabs keep. Its What's new is a link to `/?tab=changelog` that, on a plain click, opens the Changelog tab through the footer's own handler. New `src/shared/utils/copyrightYear.ts` gives the footer and About one © year. Chart Settings' display settings use the new `.chart-display-settings` rule in `styles/globals.css`.
- **Tested in 2,945 automated tests in 146 files, all passing (2,926 before).** New: the About page's words, order, guide row, links, marks and year (`AboutTab.test.tsx`, rewritten); About's place, its heading, What's new and the year through the real page, and the chart's header row (`frame-about.page.test.tsx`); Chart Settings' wrapping, the footer's year and the Storage colours (`frame-about.test.tsx`, `StorageSection.test.tsx`). Each new test was seen to fail with its change undone, and to pass again once the file was put back and matched to its saved copy by hash.
- **Checked in Chrome on a production build:** the suite's frame-check tool found no unregistered deviations on Projects, a first visit, the Gantt Chart, About and with classic scrollbars. The same tool, run over About in both themes, What's new from About, the Changelog, the 404 and the Gantt Chart with Chart Settings open at 125 % and 150 % zoom, found none either.

## Version 0.35.0 (2026-11-26)

### Added: a Welcome panel on an empty Projects tab

- **With no projects, the Projects tab now shows a Welcome panel**, in the same place and the same look as in the other SPERT® apps: "Welcome to GanttApp™", two lines about the app, the **Create New Project** and **Load Sample Project** buttons, and a note on what the sample holds. Create New Project does what the toolbar's New Project does, and Load Sample Project what its Load Sample does. Before, the tab showed one line, "No projects yet."
- **The 404 page is now inside the app's frame**, with the header, the tabs and the footer: "Page not found", "There's no page at this address." and a link back to Projects. Before, an unknown address got the framework's plain "404 | This page could not be found."
- **If GanttApp itself fails to start or draw, it now shows "Something went wrong"** with a Reload button, on the app's own background in the light or dark theme you chose. Before, such an error showed the framework's "Application error" page, in the system's colours and with no way to reload.

### Changed: Load Sample

- **The sample project is now named "Sample: Mobile App Launch"**, and a second one "Sample: Mobile App Launch (2)", then (3) and so on, the lowest number free. A project you have archived keeps its name, so the next sample skips it. Samples you already have keep their old names ("Mobile App Launch (Sample)").
- **After Load Sample, a screen reader hears "Added “Sample: Mobile App Launch” to your projects and opened it."**, the same words as the other SPERT® apps. It still opens the sample on the Gantt Chart tab.

### Fixed

- **On a wide window, the Gantt chart's white card is as wide as the chart.** Since version 0.34.0 it had stretched across the whole page (1,536 pixels at a 1,920-pixel window) while the chart inside stayed 1,100 pixels wide. It now hugs the chart (1,168 pixels) and stays at the left.
- **The grey "muted" text is easier to read**: the "No projects yet. Create a project first!" and "No releases" lines, the changelog's dates, About's storage note and Settings' small print. In the light theme it was #999, 2.84:1 against white, and in the dark theme #718096, 4.41:1; it is now #6a7282 and #99a1af, 4.83:1 and 6.82:1, the same grey as the rest of the SPERT® frame.
- **The red error line on the invitation notice is easier to read**: 7.67:1 in the light theme and 10.17:1 in the dark, where it was 3.79:1 and 3.58:1.
- **The Chart Settings heading can be reached with the keyboard.** It is a button inside the heading now: Tab reaches it, Enter or Space opens and closes the settings, and a screen reader says whether they are open. It looks the same as before.
- **In the dark theme, the page no longer shifts sideways between short and long pages.** GanttApp styled the page's own scrollbar in the dark theme, which took 10 pixels from the page on a long page (the Changelog, a long chart) but not on a short one, so the header and everything below it moved. The dark scrollbar now styles only GanttApp's own scrolling panels.
- **The favicon in the header has the faint white ring the other SPERT® apps draw.**

### Internal

- **The SPERT® frame's stylesheet, `styles/spert-frame.css`, is re-vendored at version 3** (md5 `b00d0759ec0a0a4d2db6ba10b16678f0`), byte for byte from `spert-suite-docs`. Version 3 adds the Welcome panel's classes (`.sf-empty`). `frame-stylesheet.test.ts` pins the new md5 and version.
- **New `ProjectsWelcome.tsx`, `CrashScreen.tsx` (wrapping every provider in `pages/_app.tsx`), `AppNotices.tsx` (the notices slot, shared by the app's page and the 404), `pages/404.tsx` and `src/shared/utils/tabLink.ts`.** On the 404 page each tab links to `/?tab=<id>`; the app opens that tab on load and drops the parameter from the address, keeping any other.
- **"Show archived" is the frame's filter row** (`data-sf="filters"`, 16 pixels below the heading row; it was 12), and the "All projects are archived" line sits 16 pixels below it. Its words are unchanged.
- **`styles/globals.css`:** the dark scrollbar rules are scoped to `#__next`, so they never reach the page's own scrollbar (nor `body`'s direct children, where the suite's frame-check measures the platform's scrollbar); the duplicate `html { scrollbar-gutter: stable }` is gone, since the frame's stylesheet sets it; new `.ga-favicon`, `.ga-link` and `.chart-settings-toggle` rules.
- **Tested in 2,926 automated tests in 144 files, all passing (2,890 before).** New: the sample's name in seven cases; the Welcome panel's markup, its two buttons and the message; the filter row; the chart card; the muted text against every background it sits on; the invitation's error line; the Chart Settings button; the scrollbar, gutter and favicon rules; the crash screen in both themes; the 404 page; and the tab links. Each new test was seen to fail with its change undone, and to pass again once the file was put back and matched to its saved copy by hash.
- **Checked in Chrome on a production build:** the suite's frame-check tool found no unregistered deviations on Projects with data, on a first visit (48 before, all about the missing Welcome panel), on the Gantt Chart (3 before, the dark scrollbar's 10-pixel shift) and with classic scrollbars. The same tool, run over the first and second Load Sample, every project archived, Releases, Settings, About, the Changelog and the 404, found none either. The one exception is the Gantt Chart with Chart Settings open at 125 % and 150 % zoom, where the page is 124 and 295 pixels too wide: the same as in version 0.34.2, and not changed here. The crash screen was forced in both themes and its Reload reloaded the page.

## Version 0.34.2 (2026-11-23)

### Fixed: the header lines up with the other SPERT® apps when scrollbars are always shown

- **On a wide window with scrollbars that are always shown, GanttApp's header and page sat 7.5 pixels left of where the other SPERT® apps put theirs.** That happens on a Mac with a mouse attached, or on Windows, in Chrome and Edge. A 15-pixel width cap left over from the app's first skeleton (`max-width: 100vw` on the page's root) made the page narrower than the window by one scrollbar's width. The cap is gone, and the header now sits exactly where the other apps' does (184.5 pixels from the left at a 1,920-pixel window, 504.5 at 2,560). With scrollbars that appear only while scrolling, as on a trackpad, nothing moves. The page still never scrolls sideways: a wide Gantt chart is clipped as before.

### Internal

- **`styles/globals.css` drops `max-width: 100vw` from `html, body` and keeps `overflow-x: hidden`.** The cap came with the create-next-app skeleton (`7597cb6`); nothing depended on it.
- **New `src/lib/__tests__/page-width.test.ts`** loads `globals.css` and the frame's stylesheet and checks that `html` and `body` have no computed `max-width` and no width in viewport units. A third test checks that it can see such a cap when one is there. It was seen to fail with the old line put back, and to pass again once the file was restored and matched to its saved copy by hash.
- **Tested in 2,890 automated tests in 139 files, all passing (2,887 before).**
- **Checked in Chrome on a production build, with scrollbars always shown:** the header's left edge was 177 before and 184.5 after at 1,920 pixels, and 497 before and 504.5 after at 2,560, on a short page and a long one, against Forecaster's 184.5 and 504.5. With overlay scrollbars both read 192 and 512 before and after. At 1,024 pixels on the Gantt Chart with the sample project, the page did not scroll sideways, before or after. The suite's frame-check tool found no unregistered deviations.

## Version 0.34.1 (2026-11-23)

### Changed: the Help Center link's underline comes from the shared frame

- **The Help Center link still underlines when you point at it, now drawn by the SPERT® Suite's shared stylesheet**, the same way in every SPERT® app. Pressing Tab to it shows the frame's focus ring, as on every other control in the tab row; it no longer also underlines on keyboard focus.

### Internal

- **The frame's stylesheet, `styles/spert-frame.css`, is re-vendored at version 2** (md5 `69146fd77679c71e03d2f06cfea96cf1`), byte for byte from `spert-suite-docs`. Its one new rule is `.sf-help:hover { text-decoration: underline; }`. `frame-stylesheet.test.ts` pins the new md5 and version.
- **`Tabs.tsx` no longer sets the Help Center link's underline in JavaScript.** The four handlers (`onMouseEnter`, `onMouseLeave`, `onFocus`, `onBlur`) that set and cleared an inline `textDecoration` are gone, and the link carries no inline style at any point.
- **"No projects yet." and the "All projects are archived" line carry the frame's empty-collection hook, `data-sf="empty"`,** so the suite's frame-check measures a first visit instead of reporting a missing tile grid. Their look and place are unchanged.
- **Tested in 2,887 automated tests in 138 files, all passing (2,883 before).** New: each empty panel is the one empty panel, inside the page's main area, with no tile grid; a shown project brings the grid with no empty panel beside it; and `Tabs.tsx` gives the link no hover or focus handlers. The hover test was rewritten: the link now has no style attribute after a hover, a focus, and leaving both. Each was seen to fail with its change undone, and to pass again once the file was put back and matched to its saved copy by hash.
- **Checked in Chrome with the suite's frame-check tool on a production build:** no unregistered deviations on Projects with data, Projects on a first visit, and the Gantt Chart.

## Version 0.34.0 (2026-11-23)

### Changed: GanttApp now uses the SPERT® Suite's shared page frame

- **The top of the page is two compact rows, laid out as in the other SPERT® apps.** The first row holds the GanttApp™ icon and title, the tagline, the theme button and the account button. The second holds the tabs: Projects, Releases and Gantt Chart on the left; Settings, About and Help Center on the right. The title is 24 pixels tall (it was 33.6) and keeps its teal gradient. The current tab is underlined in blue instead of filled.
- **The icon and title are a link to the Projects tab.** Click it to go back to your projects from any tab. Ctrl-click or Cmd-click opens GanttApp in a new browser tab.
- **The page is wider.** The content can now be up to 1,600 pixels wide, with 32-pixel margins (it was 1,200). On a 1,920-pixel-wide window the project tiles sit four to a row; at 1,280 and 1,440 they sit three to a row. Settings, About and the Changelog keep a narrower column, which is easier to read.
- **Every screen has one heading in the same place.** It reads Projects, Settings, About This App or Changelog. On Releases and the Gantt Chart it is the selected project's name, or the tab's name when there is no project. The Releases tab's own "Releases for" picker and the Gantt Chart's project picker stay where they were. The chart's picker is still part of a copied chart image.
- **The toolbar's buttons are all 36 pixels tall.** They keep their colours and their order: Export All, Import, Load Sample and New Project.
- **The notices share one style.** The first-visit notice, the local-storage warning, the invitation and the cloud-loading notice sit under the tabs. They span the content's full width, and their "Got it" buttons are smaller and outlined. The invitation is now full width too: it was a narrow card in the middle of the page.
- **The theme button shows a drawn sun, moon or screen in grey**, instead of a coloured emoji. Its name for screen readers is unchanged, "Theme: light", "Theme: dark" or "Theme: system". So is the order it cycles in.
- **The dark theme's page is a slightly deeper navy**, the shade every SPERT® app uses. Every text colour on it gains a little contrast. The title's dark gradient now measures at least 3.24:1 (it was 3.12:1).
- **The footer runs the full width of the window**, above a thin line. Its links are now the frame's blue: 5.25:1 on the white page, and 6.72:1 on the dark one. Its wording and links are unchanged, and Version still opens the Changelog.
- **A "Skip to main content" link** appears at the top left when you first press Tab. It moves keyboard focus straight past the header and tabs.
- **While your data loads**, the header, tabs and footer show at once, and only the content area says "Loading...". On Projects the four toolbar buttons are already in place, greyed out until the data arrives. Before, the whole page said "Loading..." on its own.
- **The trademark sign after the title is now the ™ symbol**, in a readable grey, 4.84:1 on white. It was the letters "TM" in a pale grey that measured 1.91:1. Screen readers now read the link as "GanttApp™".

Nothing about how projects are stored has changed.

### Internal

- The frame is the SPERT® Suite's shared stylesheet, `styles/spert-frame.css`, copied byte for byte from `spert-suite-docs` (md5 `6e1fa767…`) and never edited here. It is imported once, last, in `pages/_app.tsx`. `.sf-btn` and `.pt-btn` are one class each, so the import order decides which wins, and the frame's button size must win.
- New components:
  - `AppHeader` (the brand row);
  - `AppFooter`;
  - `HeadingRow`;
  - `ThemeButton`;
  - `ProjectsToolbar` (moved out of `ProjectsTab.tsx`, so the loading screen can show it);
  - the pure `screenHeading()`.
- `pages/index.tsx` is the frame's root, in this order:
  - the skip link;
  - the header;
  - the tabs;
  - the notices slot;
  - `main`, holding the heading row and the tab;
  - the footer.

  The heading row of every tab but Projects sits outside the tab's error boundary, so a view that fails keeps its heading. Projects draws its own row, because its toolbar's state lives in that tab.
- Retired, because the frame replaces them:
  - `TITLE_GRADIENT` and the `.hdr26-title` fallbacks (the title is the frame's `.sf-grad`, with the same two ramps in `--app-grad-light` and `--app-grad-dark` in `globals.css`);
  - `FOOTER_LINK`, `CHIP_MUTED` and `CHIP_LINK`;
  - the `.storage-status-chip` focus ring;
  - `.app-main::after`;
  - the tile grid's container queries.
- The dark ground `#101828` replaces `#1a1a2e` in three places whose job is the page: `theme.ts` `background`, `globals.css` `--bg`, and the Projects tab palette's `bg`. `theme.ts` `buttonBg` keeps `#1a1a2e`, because it is a button colour on darker panels and never sits on the page.
- Help Center's hover underline is cleared afterwards rather than set to none. A leftover inline "none" would hide the underline that the frame adds under "more contrast".

### Tested

- 2,882 automated tests in 138 files, all passing (2,834 in 130 before).
- **Eight new test files:**
  - `frame-stylesheet` pins the copy's md5 and its single, last import;
  - `Tabs.frame` checks the tab rows, the one current tab and Help Center's hover;
  - `frame-pages` renders the real page: one heading on every screen, the narrow column, the skip link, the notices, a failing view, and the loading state;
  - `AppHeader.brand` checks the brand link's name and its plain and modified clicks;
  - `ThemeButton.icons` checks the drawn icons;
  - `notices.frame` checks the four notices;
  - `screenHeading` checks the heading for each screen;
  - `dark-ground` checks the one dark ground.
- **Rewritten onto the frame's colours:** `frame26-stage0.page` (the footer's link colours) and `StorageStatusChip.frame26` (the account button's text, icons, hover and focus ring). `title-gradient` and `title-gradient.page` were re-pinned to the new ground and the frame's fallbacks.
- **Edited only where the page's markup changed:** the tab tests, the three tabs' heading tests, three page tests whose loaded signal was a toolbar button that now shows, disabled, while loading, and `control-styles`. Each is listed in the pull request.
- Each new test was seen to fail with its fix undone, and to pass again once the file was put back and matched to its saved copy by hash (15 breaks).
- Checked in Chrome with the suite's frame-check tool on a production build:
  - 0 deviations on Projects and the Gantt Chart, at 1,280, 1,440 and 1,920 pixels, in both themes, with more contrast, and at 125% and 150% zoom;
  - 0 on Releases, Settings, About, the Changelog, the Gantt Chart with Chart Settings open, and Projects with the notices showing.

## Version 0.33.2 (2026-11-23)

### Fixed: readable links and labels in the header and footer, and a visible keyboard focus on the account button

- **The footer's links are readable in the dark theme.** Version, SPERT® Suite, Terms of Service, Privacy Policy and License were the same blue in both themes, which measured 3.75:1 against the dark page, below the 4.5:1 bar for text. In the dark theme they are now a lighter blue, at 6.47:1. In the light theme they are unchanged, at 4.55:1.
- **"Local only" is readable in the light theme.** The grey words on the account button at the top right measured 2.54:1 on the white page. They are now a darker grey, at 4.84:1. The lock beside them, which is the only sign of local storage when you are signed in, is drawn in the same grey, so it now meets the 3:1 bar for icons. In the dark theme both keep their colour, at 6.72:1.
- **"Sign in" on the same button is readable in the dark theme.** It measured 3.75:1 and is now 6.47:1, in the same lighter blue as the footer. In the light theme it is unchanged, at 4.55:1.
- **The account button shows where keyboard focus is.** Moving to it with the Tab key now draws a blue ring around it, 2 pixels wide and 2 pixels out from its edge, in a lighter blue in the dark theme. Before, nothing showed. Clicking it with the mouse draws no ring.
- **Screen readers name the theme button.** It was announced by its picture, as "sun", "crescent moon" or "desktop computer". It is now announced as "Theme: light", "Theme: dark" or "Theme: system". It looks and works as before, and the picture is hidden from screen readers.

Nothing about how projects are stored has changed.

### Internal

- The footer's link colour is `FOOTER_LINK` in `pages/index.tsx`, chosen by the resolved theme. The account button's colours are `CHIP_MUTED` and `CHIP_LINK` in `StorageStatusChip.tsx`. The button is transparent, so its ground is the page: `#ffffff` and `#1a1a2e` in `theme.ts`.
- The focus ring is the `storage-status-chip` class in `styles/globals.css`, on `:focus-visible` only. It uses the SPERT® Suite frame's focus colours, `#2563eb` and `#60a5fa`. The button used to set `outline: none` as an inline style, which beats any stylesheet rule, so that line is gone. All three forms of the button carry the class: signed out, signed in with local storage, and signed in with cloud storage.
- The button has no hover background, so it has no hover colours to check.

### Tested

- 2,834 automated tests in 130 files, 15 of them new, in two files. `frame26-stage0.page.test.tsx` (2 tests) renders the whole page, switches the theme with its own button from System to Light to Dark and back to System, and checks after each switch that the five footer controls take that theme's colour, at 4.5:1 or more against `theme.ts`'s background, and that the theme button is named "Theme: <mode>" with its picture hidden. `StorageStatusChip.frame26.test.tsx` (13 tests) checks the colours of "Local only", "Sign in" and the lock in both themes and their contrast, that the cloud icon is unchanged, that all three forms of the button carry the focus-ring class and set no inline outline, and that `globals.css` has the ring's rules.
- Each fix was undone on its own, and its check was seen to fail with the expected message while every other check passed: the footer's old dark blue; the old grey for "Local only"; the old blue for "Sign in"; the theme button's label removed; the inline `outline: none` put back; the ring's rule removed; and the lock's old grey. Each file was put back and matched to its saved copy by hash.
- Checked in Chrome at 1,280 by 900 pixels against the previous version, in both themes. The footer, "Local only", "Sign in" and the lock measured the values above. Pressing Tab to the account button drew a solid 2-pixel ring in `#2563eb` (light) and `#60a5fa` (dark); a mouse click drew none, and closing the dialog with Escape returned focus to the button with its ring showing. The theme button's accessible name read "Theme: light", from its label.

## Version 0.33.1 (2026-11-21)

### Changed: the GanttApp title in GanttApp's own teal

The name at the top of the page, GanttApp™, is now drawn in GanttApp's own teal, the colour of its icon, as a gradient from a lighter teal on the left to a deeper teal on the right. It was a blue gradient. Its size, weight and place are unchanged, and so is the small ™ beside it. Nothing about how projects are stored has changed.

- **It now meets the contrast bar in both themes.** At every point along the gradient, the title has at least 3:1 contrast against the page behind it: 3.02:1 at its weakest on the light theme's white page, and 3.12:1 on the dark theme's page. The old blue fell below that, at 2.99:1 on white and 2.47:1 on the dark page. The title is large, bold text (33.6 pixels), and 3:1 is the bar WCAG sets for large text.
- **It prints.** Browsers leave out background graphics when printing unless you turn them on, and a gradient title is drawn as one, so the old title printed as a blank space. In print, the title is now solid dark grey, in both themes.
- **It follows a "more contrast" setting.** If your system asks apps for more contrast (on a Mac, "Increase contrast" in the Accessibility settings), the title is drawn as solid text in the theme's own text colour: dark grey in the light theme and near-white in the dark theme. The ™ keeps its own light grey either way.

### Internal

- **A known limitation in print.** If you print in the dark theme with "Background graphics" turned on, the page prints dark, and the solid dark-grey title on it measures 1.35:1, which is hard to read. The old blue title measured 2.47:1 there. This was accepted rather than changing how the page prints. With background graphics off, the browser's default, the title prints dark on white in both themes.
- **How the gradient is set.** The title's gradient is chosen by theme and set as `backgroundImage`, never through the `background` shorthand. React re-applies only the style values that change, and setting the shorthand resets how the background is clipped, so a theme-chosen shorthand would turn the title into a solid bar the first time the theme was switched. The two gradients are whole strings in one object, `TITLE_GRADIENT` in `pages/index.tsx`.
- **How the fallbacks are set.** They are two rules for the title's class, `hdr26-title`, in `styles/globals.css`, marked `!important` because the gradient is an inline style. The more-contrast rule reads the theme's text colour from a CSS variable that the title sets, so it switches together with the gradient. The print rule comes second, so it wins on a system set to more contrast, which also prints.

### Tested

- 2,819 automated tests in 128 files, 15 of them new, in two files. `title-gradient.test.ts` (14 tests) reads the two gradients from the page's source and checks their end colours, and that each keeps at least 3:1 at all 41 points sampled along it, in two colour spaces, on the page background. It also checks that those backgrounds are still `#ffffff` and `#1a1a2e` in `theme.ts`, that the title sets its gradient as `backgroundImage` and never through the shorthand, that both fallbacks are present and in that order, and that the ™ keeps its colour. `title-gradient.page.test.tsx` (1 test) renders the whole page, switches the theme with its own button from System to Light to Dark and back to System, and checks after each switch that the title is still clipped to its text, in that theme's gradient.
- Each check was seen to fail on purpose, one change at a time, while every other test passed. The changes were: the old blue put back in the light theme, and in the dark theme; the dark page background changed by one step; the gradient written with the `background` shorthand; the more-contrast rule removed, and separately pointed at another class; and the print rule moved above the more-contrast rule. With the shorthand, both new files failed, and the page test failed the way the bug would show: after the switch to dark, the title was no longer clipped to its text.
- Checked in Chrome against the previous version, without a "more contrast" preference. In both themes, at 1,024 and 800 pixels wide, the title has the same text, weight, width and ™ position, and is drawn in the new gradient on the expected background. Switching the theme without reloading, both with the theme button and by changing the system's light or dark setting, gave the right gradient each time, and the browser console showed nothing new. With more contrast requested, the title was solid #333 (12.63:1) in the light theme and #e2e8f0 (13.83:1) in the dark theme. Printed to PDF, the title was solid #333 in both themes, with background graphics off and on; the previous version printed it blank with them off.

## Version 0.33.0 (2026-11-16)

### Added: a Help Center link

A Help Center link at the end of the tab bar opens the SPERT® Suite Help Center, with the GanttApp guide, in a new tab.

- **Where it is.** The link sits at the right-hand end of the tab bar, after About. It opens GanttApp's page in the SPERT® Suite Help Center, https://spertsuite.com/help/ganttapp, in a new browser tab, and GanttApp stays open in the tab you were using. That page lists the GanttApp guide, points back to the About tab, and says how to get help. The Quick Reference Guide is still on the About tab, as before.
- **It is a link, not a sixth tab.** The five tabs (Projects, Releases, Gantt Chart, Settings, About) are unchanged. The link is smaller grey text with a small ↗ arrow, apart from the tabs at the far end of the bar, and it is underlined when you point at it or move to it with the keyboard. It never takes the blue fill of the active tab, and it stays in the same place whichever tab is open. The left and right arrow keys still move through the five tabs only. Pressing Tab moves through the five tabs and then to the link.
- **Screen readers announce it as "Help Center (opens in a new tab)".** The arrow is hidden from them, and the words "(opens in a new tab)" are read aloud but not shown. The link opens with `rel="noopener noreferrer"`, so the Help Center page gets no hold on the GanttApp tab and is not told which page you came from.

### Security: Next.js 16.4.6

This part is a security update. Nothing changes in how the app looks or works because of it, and nothing about how projects are stored has changed.

- **The app now runs on Next.js 16.4.6** (was 16.4.1). Version 16.4.1 is covered by a published security advisory, GHSA-mfr8-8qww-v76h (moderate), about information disclosure when a `'use cache'` function is called through `unstable_cache()`. It affects Next.js 16.3.0 to 16.4.4. The app uses neither, but Next.js 16.4.1 now refuses to build it.
- **Only Next.js itself moved:** `next`, `@next/env` and the eight platform builds of its compiler, each from 16.4.1 to 16.4.6. No other installed library changed. The security audit lists 26 issues, down from 27, with this advisory cleared.
- **Taken inside the usual 60-day waiting period** for new versions: 16.4.6 was published on 2026-11-09. William approved it for this release.

### Tested

- 2,804 automated tests in 126 files, 13 of them new, in `Tabs.help-center.test.tsx`. They check the exact address, the new tab, the name a screen reader reads, and that the link comes directly after About as the bar's last item, with each tab active in turn. They also check that the link is not a tab: the bar holds exactly five buttons, the five tabs in order. The older tab test reads the first five buttons and never counts them, so it could not see a sixth. One new test checks that the arrow keys step through exactly the five tabs, in order. Nothing checked that before.
- Each new test was seen to fail on purpose. The changes tried were: a wrong address; the new-tab setting removed; `noreferrer` removed; the screen-reader words removed; the screen-reader words made visible; the arrow not hidden from screen readers; the link moved to the other side of the tabs; the link turned into a sixth tab, both instead of the link and beside it; a sixth tab added to the arrow-key order; and two tabs swapped in that order. Each one turned the new tests red, and none of the older tab tests failed.
- Checked in a browser, in the light and dark themes, with each tab active in turn. The link's text contrast measured 5.74:1 on the light background and 7.56:1 on the dark one, above the 4.5:1 that WCAG AA asks for. The browser used for this does not let an automated click open a new tab, so the new tab itself was not seen there.
- A note for whoever adds a guide: a comment at the top of the new test file, `static-assets.test.ts` and `AboutTab.test.tsx` says to add any new guide in `public/` to the Help Center's guide list as well.

## Version 0.32.8 (2026-11-16)

### Fixed: clearer messages when sharing a project

This affects sharing a project in cloud mode. Nothing about how projects are stored has changed.

- **A resend or revoke that worked is no longer reported as failed.** After you resend or revoke an invitation, the Share dialog reloads its list of pending invitations. If that reload failed, the dialog said "Failed to resend invitation." or "Failed to revoke invitation.", although the resend or revoke had gone through. It now says "Invitation resent, but the list below could not be updated. Close and reopen this dialog to see the latest.", or "Invitation revoked, …" for a revoke.
- **More than 25 addresses at once are caught before anything is sent.** The server accepts at most 25 addresses in one send. With more, the dialog used to send them anyway and pass on the server's reply, which was written for developers: "Failed to send invitations. emails must be a non-empty array of at most 25 entries." Now it sends nothing, keeps what you typed, and says, for example, "You can invite at most 25 people at a time. Remove 3 addresses and try again." An address entered twice counts once.
- **Messages passed on from the server no longer end with a number in brackets.** Since version 0.32.7, they ended with the server's status code, such as " [400]" or " [500]". It is now left off.

### Tested

- 2,791 automated tests in 125 files, 12 of them new. Against the previous version, 6 of the new tests fail; the other 6 check things that already worked and must keep working, such as sending exactly 25 addresses.
- One new test passes a request through Firebase's own code, with only the network replaced, and checks that the message it produces ends with the status code. If a later Firebase version changes that format, this test fails.
- Each change was broken on purpose, one way at a time, and each time the tests written for it failed: never removing the status code; removing it from errors that do not come from the server; reporting a failed reload as a failed resend or revoke; treating a resend as done before the server answered; refusing exactly 25 addresses; and dropping the 25-address check.
- Not tried in a browser or against the live server: the Share dialog needs a signed-in cloud account.

## Version 0.32.7 (2026-11-14)

### Changed: Firebase 12.19.0

Apart from one detail in an error message, described below, nothing changes in how the app looks or works, and nothing about how projects are stored has changed.

- **The app now uses Firebase 12.19.0** (was 12.12.1), the library behind sign-in and cloud storage. The parts of it that the app uses are now: Firestore, the database, 4.17.2 (was 4.14.0); Authentication 1.13.6 (was 1.13.0); Cloud Functions 0.14.0 (was 0.13.3); and Firebase's core 0.16.2 (was 0.14.11).
- **It also includes re2js 2.8.7**, a library that Firebase's database code now uses, at a version that fixes a published security advisory. Firebase 12.19.0 on its own would have brought in re2js 2.8.6, which the advisory covers.
- **The one detail:** when the Share dialog cannot match an invitation error to one of its own messages, it shows a general message followed by the reason Firebase gives. That reason now ends with a number in brackets, the server's status code, for example "[500]".
- **The app's JavaScript files are larger:** 1,753,102 bytes in all, up from 1,541,548, an increase of about 207 KB. All of the increase is in the file that holds Firebase.

### Tested

- 2,779 automated tests in 125 files, none changed. The type check and the code check report the same results as before.
- The production build lists the same pages as before, with no warnings.
- In Chrome 154 on a Mac, headless, against the app's production build in local mode, the same script ran before and after the update. It loaded the sample project and opened each of the five tabs. It created a project in the New Project dialog, added a release to it, and changed the release's late finish date on the chart. It deleted the release, then the project, through their confirmation dialogs. It saved a snapshot, viewed it, and went back to the current plan. It set the theme to System and had the browser report a dark, then a light, then a dark system preference; the app's theme followed each time. It then reloaded the page: the sample project, the snapshot and the System setting were all still there. All 37 checks passed both times. The browser reported no console messages of any kind and no page errors, and no request failed.
- Full-page screenshots of each tab were taken at 1280 pixels wide in the light and the dark theme, with the version number left unchanged. The five light-theme screenshots and three of the dark ones were the same, byte for byte, before and after the update. The other two dark ones differed in 6 pixels each, by one step in one colour, at the rounded ends of the header's Local only · Sign in button. The same 6 pixels also differed between two runs of version 0.32.4, when that version was tested.
- Cloud mode was tested in the same browser against local copies of Firebase's sign-in service and database (Firebase's own emulators, running on this computer with the production security rules), 30 times on the previous version and 30 times on this one. Each run signed in as a test user and loaded the sample project, then switched storage to Cloud in Settings, which uploaded it. It changed a release's late finish date on the chart, renamed a release on the chart, saved a snapshot, and deleted a release through its confirmation dialog, and after each change it read the database to check that the change had arrived. It reloaded the page and checked that the plan on screen matched the database. A second browser, signed in as the same user, renamed a release, and the first browser showed the new name without reloading. Finally it signed out from the account button in the header: the app went back to local mode, and the cloud project left the screen.
- All 30 runs on the previous version passed every check. On this version, 29 of 30 passed. In the one that failed, sign-in succeeded, but the database refused the account's requests from the first one, so the project was never uploaded, and the run did not recover. It did not happen again in 20 further runs on each version that recorded the sign-in in detail: in all 40, every request that opened a connection to the database carried the account's credentials. Its cause is not known.
- In every run that passed, neither browser showed a console message or a page error, apart from the database's own detailed log, which was turned on for the 40 detailed runs. In all 60 runs, every request the page made stayed on this computer, apart from one deliberate test request, which was blocked.
- Not tried: signing in with a real Google or Microsoft account, Firebase's live servers, sending invitations (they need the live server), Firefox, Safari, Windows and real phones.

## Version 0.32.6 (2026-11-14)

### Fixed: invitation errors show their own message

This affects sharing a project in cloud mode. Nothing about how projects are stored has changed.

- **When the server turns down an invitation, the Share dialog now says why.** For example, after the daily limit of 25 invitations it says "You've reached today's invitation limit (25). Try again tomorrow." Before, every such error showed a generic message instead: "Failed to send invitations.", "Failed to resend invitation." or "Failed to revoke invitation.", followed by the server's own text.
- **Sending:** the daily limit, sharing a project you do not own, an email address that could not be verified (such as a Microsoft personal account), a project that cannot be found, and being signed out each have their own message.
- **Resending and revoking:** the limit of 5 resends per invitation, an invitation that can no longer be resent or revoked, an invitation that only the person who sent it can change, and an invitation that cannot be found each have their own message.
- These messages were added in version 18.0.0 but never appeared. Firebase names these errors with a "functions/" prefix, as in "functions/resource-exhausted", and the app looked for the names without it.
- If reloading the list of pending invitations fails just after a resend or revoke, the dialog no longer reports it as the server refusing the resend or revoke (for example "Only the original inviter can resend this invitation."). It shows the generic message with the reason, which still begins "Failed to resend invitation." or "Failed to revoke invitation." even though the resend or revoke went through.

### Tested

- 2,779 automated tests in 125 files. The tests of these messages now build their errors with Firebase's own error classes, the ones the app receives, instead of hand-made copies. Against the previous version, 16 tests fail: 15 of the message tests, and a new test of the Share dialog that has a resend turned down for its limit and checks that the dialog shows the resend-limit message. All of them pass now.
- The fix was checked by breaking it one way at a time. Putting the resend limit's error name back without the prefix makes three tests fail, including the resend-limit test. Letting names without the prefix match again makes the two tests fail that cover the list-reload case above. Writing an error name without the prefix also fails the type check.
- Not tried against the live server: these errors need a signed-in cloud account and the server's own limits, so the dialog was not opened in a browser.

## Version 0.32.5 (2026-11-14)

### Changed: React 19.3.0

Nothing changes in how the app looks or works, and nothing about how projects are stored has changed. This is a routine update: it fixes no security advisory.

- **The app now runs on React 19.3.0** (was 19.2.5), with React DOM 19.3.0 (was 19.2.5). React's scheduler, which comes with React DOM, is now 0.28.0 (was 0.27.0).
- **The testing libraries were updated to match:** React Testing Library 16.3.3 (was 16.3.2), DOM Testing Library 10.4.2 (was 10.4.1), and React's type definitions 19.3.0 (were 19.2.14 for React and 19.2.3 for React DOM).
- **ESLint, which checks the code, is now 9.39.5** (was 9.39.4), along with three small packages it uses.

### Tested

- 2,773 automated tests in 125 files, none changed. The type check and the code check report the same results as before.
- The production build lists the same pages as before, with no warnings.
- In Chrome 154 on a Mac, headless, against the app's production build in local mode, the same script ran before and after the update. It loaded the sample project and opened each of the five tabs. It created a project in the New Project dialog, added a release to it, and changed the release's late finish date on the chart. It deleted the release, then the project, through their confirmation dialogs. It saved a snapshot, viewed it, and went back to the current plan. It set the theme to System and had the browser report a dark, then a light, then a dark system preference; the app's theme followed each time. It then reloaded the page: the sample project, the snapshot and the System setting were all still there. All 37 checks passed both times. The browser reported no console messages of any kind and no page errors, and no request failed.
- Full-page screenshots of each tab were taken at 1280 pixels wide in the light and the dark theme, with the version number left unchanged. The five light-theme screenshots and two of the dark ones were the same, byte for byte, before and after the update. The other three dark ones differed in 6 pixels each, by one step in one colour, at the rounded ends of the header's Local only · Sign in button. The same 6 pixels also differ between two runs of the app before the update.
- The development server was started before and after the update, and the page loaded with the same console messages both times.
- Firefox, Safari, Windows, real phones and cloud mode were not tried.

## Version 0.32.4 (2026-11-14)

### Changed: development tooling only

Nothing changes in how the app looks or works, and nothing about how projects are stored has changed.

- **The Firebase command-line tools were removed from the development dependencies.** Nothing in this project ran them. This removes 562 packages from the development install.
- **Several development-only packages were updated to versions with fixes:** brace-expansion, browserslist, undici, fast-uri and js-yaml.
- **With browserslist, the browser-support data that Next.js reads when it builds the app (caniuse-lite) was updated too.** Built from the same app code, the app's JavaScript files came out 676 bytes smaller in total.
- **Next.js's development server no longer writes its own instructions file for AI coding tools (AGENTS.md) into the project folder** when such a tool runs it.

### Tested

- 2,773 automated tests in 125 files, none changed.
- The production build lists the same pages as before, with no warnings.
- In Chrome 154 on a Mac, headless, against the app's production build in local mode, before and after the update: the sample project was loaded, each of the five tabs was opened, and a full-page screenshot of each was taken at 1280 pixels wide in the light theme. The chart showed the same five release bars both times. With the version number left unchanged, the five screenshots were the same, byte for byte. The browser reported no errors or warnings, and no request failed.
- The development server was run under an AI coding tool before and after the new setting. Before, it created AGENTS.md; after, it did not. An AGENTS.md without Next.js's own section was left byte for byte as it was. From one that had Next.js's section, it removed that section and left the rest as it was.
- Firefox, Safari, Windows, real phones, the dark theme and cloud mode were not tried.

## Version 0.32.3 (2026-11-14)

### Security: Next.js 16.4.1, and fixed versions of the libraries that come with it

This is a security update. Nothing changes in how the app looks or works, and nothing about how projects are stored has changed.

- **The app now runs on Next.js 16.4.1** (was 16.2.11). The new version fixes security advisories published against the version the app used.
- **The image library sharp, which Next.js installs alongside it, is now 0.35.5** (was 0.35.3). It too fixes published security advisories. The app itself does not use sharp.
- **Three smaller libraries that Next.js uses when it builds the app were updated to versions with fixes:** nanoid 3.3.19 (was 3.3.16), source-map-js 1.2.2 (was 1.2.1) and baseline-browser-mapping 2.11.23 (was 2.10.38).

### Tested

- 2,773 automated tests in 125 files, none changed.
- The production build lists the same pages as before, with no warnings. The files it produces for the browser come to 1,512 KB, against 2,119 KB before.
- In Chrome 154 on a Mac, headless, against the app's production build in local mode, before and after the update: the sample project was loaded, each of the five tabs was opened, and a full-page screenshot of each was taken at 1280 pixels wide in the light theme. The chart showed the same five release bars both times. With the version number left unchanged, the five screenshots were the same, byte for byte, before and after the update. The browser reported no errors or warnings, and no request failed.
- The development server was also started before and after the update, and the page loaded both times. Under Next.js 16.4.1 the browser console shows one new warning there, from Next.js's own development tools; the production build does not show it.
- Firefox, Safari, Windows, real phones, the dark theme and cloud mode were not tried.

## Version 0.32.2 (2026-11-12)

### Fixed: the New Project and Create buttons keep their blue, and buttons and fields use the page's font

Nothing about how projects are stored has changed.

- **The New Project button, and the Create button in the New Project dialog, keep their blue when you point at them.** Since version 0.32.0, in the light theme they turned light grey (#f5f5f5) under the pointer, behind white text that was hard to read; in the dark theme they turned dark grey (#2d3748). They now turn a darker blue. The Load Sample and Cancel buttons still turn grey under the pointer, and a greyed-out Export All still does not change.
- **Buttons and fields across the app now use the same font as the rest of the page.** Before, most of them used the browser's own font for controls: in Chrome on a Mac, Arial, and a fixed-width font for date fields. That included the tabs, the notices' Got it buttons, the Releases tab's form and status buttons, the Chart Settings controls, and the Settings tab's fields and work-week buttons. Only the typeface has changed: every font size and weight is as before. Buttons are at most 5 pixels wider or narrower than before. In a window 375 pixels wide, the five legend-label fields on the Settings tab are 16 pixels wider.

### Tested

- 2,773 automated tests in 125 files. A new test reads the app's two stylesheets. It checks that the primary button's hover rule wins over the general button hover rule, deciding between them as the browser does (by importance, specificity and order), and that buttons, fields, drop-down lists and text areas take the page's font family. It was checked by breaking each fix in eight ways, one at a time, and confirming that the test then fails: putting back the old hover rule, making the general hover rule more specific, moving the primary rule above it, marking the general rule important, deleting the font rule, narrowing it to buttons alone, adding a later rule giving date fields a fixed-width font, and setting the whole font instead of the family.
- In Chrome 154 on a Mac, headless, against the app's development build in local mode, before and after the change. Under a real pointer, the New Project and Create buttons were light grey (#f5f5f5) in the light theme and dark grey (#2d3748) in the dark theme before the change, and blue (#005bc4) in both themes after it, with a border of the same blue. At rest they are unchanged.
- Every visible button and field was read on all five tabs with the sample project loaded, and again with the project dialog, a release's edit form, the chart's date editor and Chart Settings open. This was done at 1280 pixels wide in both themes and at 375 pixels wide in the light theme: 840 readings in all. Before the change, 732 of them were Arial and 30 a fixed-width font. After it, all 840 were the page's system font. No control's text overflows its box that did not already, and no control has moved past the edge of the window.
- At 375 pixels the page was already wider than the window before this change: the Settings and About tabs, and the right-hand parts of the Releases, Gantt Chart and Settings tabs, are cut off at the right edge. This change does not fix that.
- Firefox, Safari, Windows, real phones and cloud mode were not tried.

## Version 0.32.1 (2026-11-09)

### Changed: the footer sits at the bottom of the window

This brings GanttApp into line with the other SPERT® Suite apps. Nothing about how projects are stored has changed.

- **The footer now sits at the bottom of the window** when a tab is shorter than the window, for example the Projects tab with only a few projects. Before, it sat just under the tab's content, partway up the window. On a tab taller than the window it still follows the content, with the same space above it as before. The footer's contents and look are unchanged.

### Tested

- 2,765 automated tests in 124 files, none changed. No automated test covers where the footer sits, because the test environment does not lay out the page.
- In the browser pane of the Claude desktop app (the app's development build, local mode, light theme), the new layout was compared with the old one on every tab at 1024 by 768 pixels, with no projects and with the sample project, and on the Projects, Releases and About tabs at 375 by 812. On tabs taller than the window, every measured position, the page's height and the Gantt chart's width were the same in both. On shorter tabs the footer reached the bottom of the window, inside the page's usual 2rem margin, and no scrollbar appeared. There was no horizontal scrolling at 375 pixels. The dark theme, cloud mode, Firefox and Safari were not tried.

## Version 0.32.0 (2026-11-08)

### Changed: Export All stays in the toolbar, and the notices sit below the tabs

These bring GanttApp into line with the other SPERT® Suite apps. Nothing about how projects are stored has changed.

- **Export All is always in the toolbar.** With no projects it is greyed out and does nothing, where before it was hidden. The four buttons, Export All, Import, Load Sample and New Project, now keep the same places whether or not you have projects. A screen reader announces Export All as unavailable while it is greyed out. This reverses an earlier decision, made for version 0.30.0 in its build instructions (Brief 19, §4 and §4.9) and its mock-up report (Brief 18, item 3), to hide Export All when there are no projects.
- **The app-wide notices now sit below the tabs**, above each tab's own content, instead of between the header and the tabs. Their order is unchanged: an invitation, if you have one; the notice about the Terms of Service and Privacy Policy; the caution that your data is stored only in this browser; and the notice about cloud data that could not be read. Their wording, and how each is dismissed, are unchanged.

### Tested

- 2,765 automated tests in 124 files. The tests changed or added for this release were each checked by putting back the old behaviour, Export All hidden or always enabled, and the notices above the tabs, and confirming that they then fail. Three tests of cloud timing failed in some runs while this machine was heavily loaded and passed when rerun; they do not touch the toolbar or the notices.
- In a browser (the app's development build, local mode) at 1280 and 375 pixels wide, in light and dark themes, with no projects and with the sample project: the toolbar's order and the greyed-out Export All, the two notices below the tabs on a first visit, and no horizontal scrolling. Cloud mode was tested by automated tests only.

## Version 0.31.0 (2026-11-06)

### Added: tile colours and archived projects

Both are yours alone. They are saved with your own settings, not with the project, so on a shared project the other members see neither, and any member, viewers included, can colour or archive a project for themselves. Nothing is added to a project or a release, and files exported by earlier versions import as before.

- **Tile colours.** A new Tile color button among a tile's icons opens a small list of six choices: Blue, Teal, Slate, Purple, Pink and No color. The whole tile takes the colour. A mouse click on a choice applies it and closes the list. An arrow key applies a choice at once, and Enter or Escape closes the list. Focus goes back to the button. Tab or a click outside also closes the list.
- **Archive.** A new Archive project button among a tile's icons takes the project off your Projects tab, and focus moves to the next tile, or the previous one, or New Project.
- **Show archived.** While you have archived projects, a "Show archived (N)" box under the toolbar lists them again. It is not remembered: it is unticked each time you come back to the tab, and it goes away when no archived project is left.
- **An archived tile** has an "Archived" badge, a dashed border and, if it has a colour, half its tint. Its Archive button becomes Unarchive, which is always shown. Delete, Share, Export, Edit, Clone, Tile color and Move work as on any tile.
- **A click on an archived tile unarchives the project and opens its Releases tab.** The tile's tooltip says so.
- **Archived projects leave the project pickers on the Releases and Gantt Chart tabs.** If the project you had selected is archived, those tabs show the first project that is not. If every project is archived, they say "All projects are archived. Unarchive one on the Projects tab to see it here.", and the Projects tab says "All projects are archived. Select "Show archived (N)" to see them." Settings' Export Projects still lists every project, and Export All still includes every project.
- **Reordering works on the tiles you can see.** With archived projects hidden, Move earlier, Move later and dragging change the order of the tiles shown, the position in the message counts those tiles, and a hidden project keeps its place in the list.
- **A copy takes its source's colour, and is never archived.** Load Sample and New Project add a project with no colour, not archived.
- **Exports carry them.** Export All, a project's own export and Settings' Export Projects each carry the colours and archives of the projects in the file. Replace All replaces yours with the file's, so a file with none clears them. In a merge, a project you replace, add or copy takes what the file says, and a project you skip keeps yours.
- **Uploading local projects to the cloud keeps the colours and archives you already hold there.** If your cloud settings cannot be read, the upload stops before anything is written.
- **If your cloud data did not load, a colour or archive is refused with a message**, as a delete is, and the tile does not change. If a save fails later, the tile keeps the change and Settings shows a cloud sync error, as for any other edit.

**Corrections to v0.30.0's notes.** The shared icon buttons' darker resting grey applies to the light theme only, and their Delete and Edit hover colours are unchanged in the light theme. Escape closes the modal confirmation dialogs; the two inline cloud upload prompts are not modal and do not take it. The two guards on the disabled Move buttons were not measured in a browser: the automated tests cannot reach them, and whether a browser test could was not tried.

### Tested

- 2,763 automated tests in 124 files. Each new or changed test was checked by breaking the code it guards, one behaviour at a time, and confirming that the test then fails. Where a break passed every test, a test was added or changed until it failed, except for eleven breaks that cannot change what the app does. Six tests of the Colour button's spoken name were not checked this way.
- In Chrome 154, headless, over the DevTools protocol, against the app in local mode, 220 checks, none failed: every tile tint, the Tile color button's dot and archived tiles, in light and dark themes; the grid at 1280, 1024 and 768 pixels wide in both themes, with no horizontal scrolling at 1024 and wider; the list's place on the page at 1280, 1024, 768 and 375 pixels wide; choosing a colour by real key and mouse events; archiving and the Show archived box; the icons appearing on hover, on keyboard focus and, in the light theme, with touch emulated (no hover); a reload keeping a colour and an archive; both pickers, and what each tab says with every project archived; and a re-check of version 0.30.0's grid, New Project dialog and keyboard handling. Forty breaks to the stylesheet each failed one of those checks. A separate review, in the same browser, ran 131 more checks, none failed: dragging tiles with the mouse past hidden projects, with Show archived off and on; Export All, clearing the site's data, importing the file, and Replace All; and a reload with the selected project archived and with every project archived.
- Cloud mode, a change refused because cloud data did not load, and shared projects were tested by automated tests only, not in a browser. Firefox, Safari and real touch screens were not tried.

## Version 0.30.0 (2026-11-01)

### Added: the Projects tab is a grid of project tiles, with a New Project dialog

The way projects are stored has not changed: no new or changed field, and files exported by earlier versions import as before.

- **Projects are shown as tiles in a grid** of up to three columns, by the width available: two in a window about 768 pixels wide, one in a narrow one. A tile shows the project's name, its number of releases ("1 release" in the singular), its finish date, and "Custom work week" with its days when the project has its own. A finish date outside the work week now shows a line on the tile saying so, for example "Saturday is outside the work week". A click on a tile opens that project's releases, as before.
- **New Project opens a dialog** with the same three fields as the form it replaces: Project Name, Finish Date and Work Week. Edit (the pencil on a tile) opens the same dialog, filled in. Create and Update are never greyed out: with no name, the dialog says "Enter a project name." Enter or Ctrl/Cmd+S saves, Escape or Cancel closes without saving, and focus goes back to the button that opened the dialog.
- **A tile's icons appear when the pointer is over the tile or keyboard focus is in it, and are always shown on touch screens.** Delete is always shown, at the tile's top right.
- **Move earlier and Move later** reorder projects without dragging, and say the project's new position. Dragging still works.
- **Load Sample** adds a sample project, "Mobile App Launch (Sample)", with five releases dated from today on the days of the work week, and opens it on the Gantt Chart tab with focus on the chart's project picker. A second press adds "Mobile App Launch (Sample 2)", and so on.
- **The toolbar sits beside the "Projects" heading:** Export All, Import, Load Sample and New Project. Import can now be reached with the keyboard. With no projects, the tab shows the toolbar and "No projects yet."
- **After a project is deleted, focus moves to the next tile**, or the previous one, or New Project.

### Changed: dialogs and the keyboard

- **Escape closes every confirmation dialog that has a Cancel:** Delete Project, Delete Release, Delete Snapshot, Remove Member and Revoke Invitation.
- **While any dialog is open, the page's own shortcuts wait** (the arrow keys, Ctrl/Cmd+S and Escape). An arrow key no longer switches the tab behind a dialog.
- **While a confirmation dialog is open, the page behind it can be neither reached nor read by a screen reader**, on every tab, as with the New Project dialog. Before, the confirmation dialogs said they were modal, but Chrome still exposed the page behind them.

### Changed: colours

- **The Projects tab, its dialogs, the import preview and the Share dialog now reach WCAG AA contrast in both themes:** text at least 4.5:1, and icons, borders and focus rings at least 3:1. Focus rings are visible, and date pickers and radio buttons follow the dark theme. The chart's project picker now shows a focus ring. Replace All's button is a stronger red.
- **The shared icon buttons (delete, edit, export, clone and share) rest in a darker grey and hover in stronger colours on every tab that uses them:** the Releases tab, the snapshot bar and the Share dialog as well as the Projects tab. Other tabs' own colours are unchanged.

### Tested

- 2,374 automated tests in 120 files. Each new or changed test was checked by breaking the code it guards, one behaviour at a time, and confirming that the test then fails. Where a break passed every test, a test was added or changed until it failed, except for a few breaks that change nothing a user can see, two guards on the disabled Move buttons that no automated test can reach, and the order in which a closing confirmation dialog hands back focus, which only a browser shows: the browser check catches that one. Among them, the Share dialog's error messages each take the tab's red, in both themes.
- In Chrome 154, headless, over the DevTools protocol, against the app in local mode: the grid at 1280, 1024, 768 and 520 pixels wide, with no horizontal scrolling at 1024 and wider; light and dark themes; with a pointer and with touch emulated (no hover); visible focus; the dialogs; and Load Sample landing on the chart. Contrast was computed for every colour pair in both themes. The Share dialog appears only in cloud mode, so its colours were checked from the source, not in a browser.
- The accessibility tree, read in Chrome in nine states: the tab at rest, with no projects, with keyboard focus in a tile, the New Project dialog empty and with "Enter a project name.", the Edit Project dialog, the Delete Project confirmation, after Move later, and after Load Sample on the Gantt Chart tab. Every control has a role and a name, and the icon buttons keep their names; each dialog is a modal dialog named by its title, with the page behind it out of the tree; the empty name field is marked invalid and described by its message; the headings are "Projects" and one per tile; Import's file input is reachable and named; and the Move and Load Sample messages are read from polite live regions. This check found the confirmation dialogs' page behind still exposed, fixed above. A pass with a screen reader is still to come.

## Version 0.29.12 (2026-11-01)

### Changed: tests now cover importing a file, managing projects and snapshots, the Projects tab, and saving a snapshot from the chart

Nothing about how the app works changed. Tests only: no application code, no behaviour, no appearance, no data.

There is no version 0.29.5: this release was prepared under that number while other releases shipped first.

Future changes to the messages shown after a project or snapshot action, to how an import is applied, and to the layout of the Projects tab will touch this code, so this release puts tests under it first. The aim is that a regression there fails a test before it can reach you. The tests cover:

- importing a file: the preview, merging and Replace All, the message each one shows, the checks that stop an import when a project changed since the preview or the cloud cannot be written, and picking, re-picking and cancelling a file;
- the Projects tab: the project form, its date checks and work-week choice, its keyboard shortcuts (Escape, Ctrl+S and Enter), the project tiles and their Export, Edit, Clone, Share and Delete buttons, Export All and Import, and the confirmation dialogs;
- adding, editing, copying and deleting projects, including who owns a project created or copied in cloud mode;
- saving and deleting snapshots, and the snapshot bar above the chart;
- saving a snapshot from the Gantt Chart tab, through the whole app: the snapshot keeps the legend labels, finish date, colours, "Prepared by" name and status date shown at that moment, and only the visible releases. A snapshot imported from a file shows on the chart, and one deleted from the chart is gone.

Each new test was checked by breaking the code it guards, one behaviour at a time, and confirming that the test then fails.

Two more rounds of checks broke each of these behaviours on a side the first tests did not reach, and a test was added or changed for each break that passed: each release and snapshot of an imported project gets an id of its own; Replace All runs again after one that failed or was refused; a success message clears the file picker, as an error does; a conflict that moved to another project stops Confirm; a project the workspace holds takes no owner from the file; a snapshot keeps the global label of every key a project leaves alone and the finish date of a selected project that is not the first, and stores no status date when none is set; a snapshot of a selected project with no finish date stores none, though another project has one; Escape leaves an edit that cannot be saved; a copy that brings the snapshots to exactly the limit copies them; a copy counts the snapshots of the project being copied against the limit, tested with one, two and three of them; who owns a new project or copy is checked against a signed-in user who also has an email and a name; long names read back from the cloud keep their beginning; a seven-day work week is saved to the cloud; and the message after a Replace All or a merge import whose projects were not saved is shown as an alert.

Five older tests passed whether or not the code they were named for worked. They now check it: a second click on Confirm during an import, a second file picked while the first is being read, an old message cleared when a new file is picked, the file picker cleared on Cancel, and copying a project that has no snapshots. Two tests checked a copy of the snapshot-label logic written into the test rather than the app's own; they were removed, and the whole-app test checks the real logic. The test of the message shown when a copy would exceed the snapshot limit now checks its exact words.

Two tests from version 0.29.4 were made stricter: long names read back from the cloud, and the list of projects in the invitation banner. The two tables of single cloud writes from version 0.29.4 also gained a one-day work week.

The test run no longer prints 16 "Not implemented" messages about alerts. One group of tests had been running on snapshots left behind by another.

Coverage measured over every file rises from 89.42% to 91.45% of statements, from 84.10% to 86.95% of branches, from 84.09% to 87.36% of functions and from 90.89% to 92.86% of lines. No build or release check reads these figures.

Three files outside this release's scope run inside the new tests, so their figures rose. They are not tested in their own right: the main page beyond saving a snapshot and its two snapshot connections, the Gantt chart, and the export and import helpers.

## Version 0.29.11 (2026-10-31)

### Fixed: an import's message, or a project name being typed, could be lost when the selected project changed

Since version 0.29.10, the Projects tab started over whenever the selected project changed, and lost what it was showing or holding:

- An import that changed which project was selected showed no message when it finished: for example an import into an empty workspace (Replace All, or a project file merged in), or a Replace All after which a different project came first in the list, when no project had been chosen. If such an import could not save its snapshots, for example because the browser's storage was full, the error was not shown either: the imported projects appeared, and nothing said the snapshots had not been saved.
- Deleting the selected project discarded the name typed in the new-project form.

An import that left the same project selected was not affected. Each case was reproduced in tests on version 0.29.10.

What changes when the selected project changes:

- The Projects tab no longer starts over. The import's result or error message appears, and the name typed in the form stays.
- The Releases tab clears its form and closes any edit in progress, without starting over, so its project selector keeps keyboard focus. Version 0.29.10 also cleared the form, by starting the tab over, which moved keyboard focus from the selector to the page.
- The Gantt Chart tab no longer starts over either. That follows from the code, and no test covers it.
- What version 0.29.10 added still holds: a tab that cannot be displayed shows "This view could not be displayed.", and the other tabs keep working. Changing tab, or choosing "Try again", shows it again. A change of the selected project still does, now without starting over a tab that is working.

Tested in automated tests that render the whole app: each import and draft case above, an import that keeps the selected project, the Releases tab's form when the selected project changes (from its selector, and when the project is removed elsewhere), its keyboard focus when its selector is used, and a tab that cannot be displayed being shown again when its project is removed or another tab is opened. It was not tried in a browser. These tests are the first to run the app's main page (`pages/index.tsx`), so its measured coverage rises from 0 to 33 of its 87 branches; that rise is incidental, and the rest of the page is not tested by them.

## Version 0.29.10 (2026-10-29)

### Security: project data loaded from cloud storage is now checked before it is shown

- **Projects loaded from cloud storage are now checked before they are shown.** A release, snapshot or other value that GanttApp itself could not have saved is left out, and the rest of the project loads normally. A notice names the project when this happens. Loading a project changes nothing in the cloud, and projects saved by GanttApp load exactly as before.
- **The chart's timeline now covers at most the years 2000 to 2250.** A release dated outside that range is still loaded, listed and editable; only its bar is cut off at the edge of the chart.
- **An error in one tab no longer stops the whole app.** That tab shows a message, and the other tabs and projects keep working.

## Version 0.29.9 (2026-10-25)

### Added: a security.txt file, so researchers know where to report a vulnerability

- **GanttApp now publishes a security.txt file (RFC 9116)**, so a security researcher can find where to report a vulnerability: by email to security@spertsuite.com, or privately through GanttApp’s GitHub repository. Nothing about how the app works, looks or stores data changed.
- A new test checks the file on every release, and fails a month before the file expires, as a reminder to renew it.

## Version 0.29.8 (2026-10-25)

### Changed: new Terms of Service and Privacy Policy, which you will be asked to accept again

The SPERT® Suite **Terms of Service** and **Privacy Policy** have new editions — **version 1.4 of each, effective October 26, 2026** — published at the same spertsuite.com addresses GanttApp already links to.

- **If you use cloud storage, you'll be asked to accept them the next time you sign in.** If you are signed in, GanttApp signs you out the next time you open it, so that you can accept them. The acceptance it had recorded was for the October 5, 2026 editions (`TOS_VERSION` `'10-05-2026'`); it is now `'10-26-2026'`, so the record names the edition you actually accept. Nothing changes if you use GanttApp without signing in.
- **What the documents now say:** they replace a personal contact address with the SPERT® Suite's own addresses (privacy@, security@ and contact@spertsuite.com), name Microsoft as the provider for email to those addresses, and clarify several disclosures.
- The copies kept in this repository, `legal/TOS.pdf` and `legal/PRIVACY.pdf`, are now byte-identical to the October 26 editions on spertsuite.com.

## Version 0.29.7 (2026-10-25)

### Security: signing out now resets Terms-of-Service acceptance on this browser

Signing out now clears this browser's record that the Terms of Service were accepted, so the next person who signs in on the same browser is asked to accept the Terms, rather than being let through on the previous person's acceptance. This matters most on a shared computer.

Nothing else about how the app works, looks or stores data changed.

## Version 0.29.6 (2026-10-25)

### Security: stronger HTTPS enforcement and a least-privilege release workflow

- The site now sends a stronger HTTP Strict-Transport-Security header (`max-age=63072000; includeSubDomains; preload`), telling browsers to use HTTPS for this site and its subdomains and making it eligible for the browser preload list. This matches the other SPERT® Suite apps.
- The release workflow now declares least-privilege permissions (read-only access to the repository).

Nothing about how the app works, looks or stores data changed.

## Version 0.29.4 (2026-10-16)

### Changed: tests now cover signing in, the Settings tab, project sharing, the invitation and storage banners, and how data is converted for the cloud

Nothing about how the app works changed. Tests only: no application code, no behaviour, no appearance, no data.

Future changes to how cloud-sync and sign-in errors are shown will touch this code, so this release puts tests under it first. The aim is that a regression there fails a test before it can reach you. The tests cover:

- signing in: the Terms of Service check that runs each time you sign in, the record it saves when you accept the terms, and what it does when that record is missing, out of date or cannot be read; the profile saved when you sign in; and the claim of any project invitations waiting for you, whose error log must never contain your account ID;
- the Settings tab and its Storage section: how errors from signing in, signing out and switching storage are shown and cleared, the terms dialog, and the "Download All Projects as JSON" button;
- the Cloud Storage window, the account button in the header, and the banner that warns your data is stored only in this browser;
- project sharing: sending, resending and revoking invitations, removing a collaborator, and the lists of members and pending invitations;
- the invitation link and the invitation banner;
- how projects, releases, snapshots and settings are converted when they are saved to the cloud and read back, field by field, including settings that are switched off, empty or zero, and fields that are absent.

Each new test was checked by breaking the code it guards, one behaviour at a time, and confirming that the test then fails.

One older sign-in test passed only because its stand-in for the cloud failed, and the sign-in check lets you in when the cloud cannot be read. It now passes the check the intended way, and that let-in path has a test of its own.

Coverage measured over every file rises from 83.64% to 88.09% of statements, from 78.39% to 82.82% of branches, from 78.75% to 82.58% of functions and from 85.18% to 89.67% of lines. No build or release check reads these figures.

Two files outside this release's scope run inside the new tests, so their figures rose a little. They are not tested in their own right: the shared input-validation and sanitising helpers, and the hook that holds a text field's edits until it is saved.

## Version 0.29.3 (2026-10-06)

### Fixed: in cloud mode, a merge import could delete the saved snapshots of every project you could edit

In cloud mode, importing projects into your workspace could delete the saved snapshots of every cloud project the importing person could edit, including projects shared with them, so a collaborator's import could remove snapshots you saved. It happened when GanttApp could not read the snapshots at that moment: a read that failed, for example because the person lost access to a shared project during the import, or a dropped connection, when GanttApp read its own out-of-date copy of the snapshots without noticing. The import then replaced every snapshot with the incomplete list it had read, and reported success.

- This has been possible since version 19.0.0 for a merge import, unless its file set a snapshot under a project new to the cloud. That covers a file with no snapshots, and one whose snapshots belonged only to projects it skipped or (since version 0.24.0, which added Replace) replaced in place. Version 0.29.2 opened it to every merge import.
- Since version 0.29.2, copying a project with snapshots during a dropped connection could also delete a collaborator's newer snapshot.

The versions come from reading the code's history; the loss was reproduced in tests on versions 0.29.0 and 0.29.2.

What changes:

- If a merge import cannot read every saved snapshot from the cloud, it stops before anything changes. Nothing is imported, nothing is deleted, and the message says "Nothing was imported, because your saved snapshots could not be loaded from the cloud. Please try again."
- If a copy cannot read every saved snapshot from the cloud, the copy and its releases are kept, its snapshots are not copied, and the message says "Project cloned, but its snapshots were not copied, because your saved snapshots could not be loaded from the cloud."
- While the connection is down, every merge import in cloud mode stops, and every copy that goes ahead shows that message, even when nothing would have been lost, including a copy of a project that has no snapshots.
- In a cloud session whose data did not load, an import still says to reload the page, and now says it before reading anything.

What it cannot do: bring back snapshots that were deleted. A file from Export All, or from "Download All Projects as JSON" in Settings, made before they went missing may still hold them; an export whose own read of the snapshots failed left them out, which is a separate, known issue. A per-project export never includes snapshots, and an Export Projects file includes them only if "Include snapshots" was ticked.

## Version 0.29.2 (2026-10-05)

### Fixed: in cloud mode, a project you added, copied or imported could vanish, and was often never saved

Since version 0.27.0, in cloud mode, a project you added, copied or imported could disappear from the screen a moment after it appeared. The app asked the cloud for the project's live updates before the cloud held the project; the cloud refused, and the app treated that refusal as a lost permission and removed the project. Depending on timing, the project was never saved, or was saved and then deleted by the next save, or stayed in the cloud and came back after a reload.

- An import that replaced projects you own (Replace All, or "Replace" on a name conflict) deleted the projects it replaced, as it should, but did not save the imported ones; after a reload they were gone. Its banner said the import had worked or, when the file held snapshots, showed a permission error.
- A copy of a project with snapshots vanished with the alert "Project cloned, but its snapshots could not be copied. Permission denied. Please check your account access." A merge import whose file held snapshots showed an error banner.
- Even when the new project stayed, its snapshots could fail to save: a copy's and a merge import's since version 19.0.0, and a Replace All's, for projects not already in your cloud, since version 11.0. They were sent before the project itself was saved, and the cloud refuses a snapshot under a project it does not hold yet.

### Fixed: other ways a save could fail every time after it, or undo a change

- If you lost access to a shared project, or a project was deleted on another device, while a save was under way, every later save could fail until the page was reloaded (since version 0.27.0). In a rarer order of events, a project deleted on another device was created again in the cloud, as yours.
- If a project was shared with you as a viewer, every later save of yours could fail until the page was reloaded: when its owner changed, added or deleted one of its releases (since version 11.0); when you deleted or moved a project listed above it (since version 12.5); or when you changed its name or finish date (since version 11.0) or its work week (since version 15.0).
- If someone else's project was shared with you and you deleted it from its tile, the cloud refused the delete, and every later save failed until a reload. An editor's delete first removed the project's snapshots for everyone (since version 11.0).
- A change you made to a release could be undone, on screen and in the cloud: when you added, copied, imported or deleted a project within a moment of the change, or when a collaborator's change to the same project arrived while your save was under way (both since version 11.0).

The dates come from the code's history, read change by change, not from running the old versions.

What changes:

- A project you add, copy or import in cloud mode stays on screen, and Settings → Storage shows no error. It is saved about 200 ms later, plus the time the save takes, and its live updates start once the cloud holds it. A copy's or an import's snapshots are saved right after the project.
- If that first save fails, the snapshots are not sent, and the message says so: "Project cloned, but its snapshots were not copied, because the copy was not saved to the cloud.", "The projects were imported here, but they were not saved to the cloud, so the file's snapshots were not imported.", "Your data was replaced here, but the imported projects were not saved to the cloud, so the file's snapshots were not imported.", and for a new snapshot "Snapshot not saved, because this project has not been saved to the cloud."
- Projects you import in cloud mode are saved as new projects of yours, with you as their owner from the start, so their Share and Delete buttons show at once rather than after a reload. That includes a project exported from someone else's account. The exception is a project you already have (the same project, not one that only shares its name): it stays the same project, with the same owner.
- In cloud mode only a project's owner sees Delete on its tile, as only the owner sees Share.
- When you lose access to a project, or it is deleted elsewhere, during a save, the project leaves the screen, and later saves are no longer refused because of it.
- For a project shared with you as a viewer, the owner's changes to it, and moves of the projects around it, no longer make your saves fail. Your own change to it is still not saved, and Settings → Storage says "Cloud sync error: You can only view this project, so your change was not saved." A change to its releases stays on screen until they next arrive from the cloud, such as when someone else changes one of them or you add, copy, import or delete a project; a change to its name, finish date or work week stays until your projects are next loaded, as when you reload. Before, a change to its name, finish date or work week made every later save fail, and a change to one of its releases was undone after a moment.
- A release change is no longer undone by adding, copying, importing or deleting a project right after it, or by a collaborator's change that arrives during your save. The cost: while a release change of yours in a project is waiting to be saved or being saved, a collaborator's change to that project's other releases appears only with the project's next update, and a collaborator's change to the same release, or its deletion, is overwritten by your save.

What it cannot do: bring back projects, releases or snapshots that earlier versions lost or deleted. A Replace All in a workspace that holds a project someone else shared with you still tries to delete that project; the cloud refuses it, and every later save fails until the page is reloaded. If you are a viewer of any project that has snapshots, copying a project that has snapshots, and importing, still cannot save snapshots; the message no longer blames your account access, and says "Project cloned, but its snapshots could not be copied." or "Projects imported, but snapshots could not be saved." If a new project's own first save fails, for example offline, the project stays on screen without being saved until a later change is saved, and an import whose file held no snapshots still reports success. A merge import whose file carries a snapshot can now delete every snapshot of your cloud projects if the import's read of those snapshots fails.

## Version 0.29.1 (2026-10-05)

### Changed: new Terms of Service and Privacy Policy, which you will be asked to accept again

The SPERT® Suite **Terms of Service** and **Privacy Policy** have new editions — **version 1.3 of each, effective October 5, 2026** — published at the same spertsuite.com addresses GanttApp already links to.

- **If you sign in to use cloud storage, GanttApp asks you to accept the new Terms and Privacy Policy again.** The acceptance it had recorded was for the April 5, 2026 editions (`TOS_VERSION` `'04-05-2026'`, which had never moved); it is now `'10-05-2026'`, so the record names the edition you actually accept. Nothing changes if you use GanttApp without signing in.
- **What the documents now say** — none of it a change to what GanttApp collects or does: database backups are kept (daily backups for up to 98 days, point-in-time recovery for up to 7 days), data is stored at rest in the United States, and project sharing and invitation emails are described.
- **The copies kept in this repository were out of date.** `legal/TOS.pdf` and `legal/PRIVACY.pdf` still held the April 5 editions, three re-issues behind. Both are now byte-identical to the October 5 editions on spertsuite.com.

## Version 0.29.0 (2026-10-02)

### Fixed: in cloud mode, the app could save over your cloud data before it had loaded

When GanttApp opened in cloud mode, or switched to cloud storage, it could save what was on screen before the switch to the cloud before your cloud data had loaded. What that save did depended on timing:

- Cloud users with no projects lost their cloud settings on every page load: on slow loads since version 11.0, on fast loads since version 18.0.0.
- When the load finished just before the save, cloud projects were deleted (since version 18.0.0). When the save ran before the load finished, cloud settings were overwritten (since version 11.0).
- In a narrow timing band, projects were written again as if new: their collaborators were removed and their history reset.
- A slower switch to Cloud wrote again the projects this browser also held, removing their collaborators, and wrote the uploaded projects a second time, so they appeared twice (since version 11.0).
- When the cloud data failed to load, the app saved anyway, without a word: on opening the app, settings were reset and the workspace showed empty; on a switch to Cloud, collaborators were removed.

The dates come from tests of today's code with a later safeguard removed, not from running the old versions.

Why it mostly went unnoticed: for users with projects and a fast connection, the cloud's first live update usually arrived in time to replace the early save with the freshly loaded data, so nothing harmful was written.

What changes:

- Apart from the upload you confirm when switching to Cloud, your projects and settings are no longer saved to the cloud before your cloud data has loaded. If it does not load, Settings → Storage says "Cloud sync error: Your cloud data did not load, so changes are not being saved. Reload the page to try again.", and edits made then are not saved.
- In that state, deleting or copying a project, importing, and saving or deleting a snapshot are refused with a message saying so, instead of appearing to work.
- After a switch to the cloud, this browser's copies of the projects it uploaded are removed, and the prompt to clear local copies is gone. Projects already in your cloud are not uploaded: they are now listed by name, and you can download this browser's copies of them as a file and then remove them, or keep them, in which case GanttApp asks again on each visit.
- Switching from Cloud to Local with no projects open no longer copies your cloud settings into this browser: it shows what this browser has saved, or the default settings if it has nothing saved.

What it cannot do: restore anything earlier versions overwrote or deleted, or remove duplicate projects they created. It stops the copies written at the switch, and copies of projects uploaded on this version when the upload is confirmed again. Most copies kept in this browser under earlier versions are uploaded once more the first time the upload is confirmed on this version, and then removed from this browser; a kept copy of a project that is already in your cloud is listed with the skipped projects instead.

## Version 0.28.26 (2026-09-29)

### Changed: tests now cover how cloud data is saved, synced and reported, and coverage is measured over every file

Nothing about how the app works changed. Tests and one test setting only: no application code, no behaviour, no appearance, no data.

Future changes to how cloud-sync errors are shown will touch the code that saves and syncs your cloud data, so this release puts tests under that code first. The aim is that a regression there fails a test before it can reach you. The tests cover what the app writes when it saves projects and settings to the cloud; how it reports a save that fails, and clears the report when the next save succeeds; what happens when a project's live connection reports an error; how switching between local and cloud storage behaves; and how your data loads and stays in sync while you work. Three tests follow a failed save all the way to the "Cloud sync error" message in Settings, with only Firebase itself replaced.

Some older tests are gone. They checked copies of the cloud writer's own comparisons rather than the writer itself, so they still passed with the writer's comparison deleted. The writer now runs for real in its tests.

The coverage report now lists every source file, including files no test loads, which it used to leave out. That lowers the reported figure although nothing got worse. On its own, this change takes statement coverage from 82.22% to 77.04% (−5.18 points), branch coverage from 77.16% to 72.70% (−4.46), function coverage from 77.73% to 71.28% (−6.45) and line coverage from 83.91% to 79.11% (−4.80).

With this release's tests, coverage measured over every file is 81.12% of statements, 75.75% of branches, 75.33% of functions and 82.91% of lines. Against the figures previously reported that is −1.10, −1.41, −2.40 and −1.00 points; against the same every-file measure before these tests it is +4.08, +3.05, +4.05 and +3.80. No build or release check reads these figures.

Five files outside this release's scope run inside the new tests, so their figures rose a little. They are not tested by this release: the Settings tab, its Storage and Export Attribution sections, the project-sharing helpers and the Firestore data converters.

## Version 0.28.25 (2026-09-28)

### Changed: a code comment put Firebase's automatic retry in the wrong place

Nothing about how the app works changed. Code comments only: no behaviour, no appearance, no data.

In cloud mode the app listens for changes to each project, so collaborators' edits appear without a reload. A comment on the listener's error handler said that errors other than a permission error are temporary and left to Firebase's automatic retry. The retry is real, but it happens below the handler. Tested against the Firestore emulator on Firebase 12.12.1 (its Firestore library, 4.14.0), in Node and in one Chromium browser, none of the dropped, stalled or dead connections tried ever reached the error handler, and in the browser the listener caught up afterwards with nothing lost. An error that does reach the handler is different: Firebase's documentation says no further updates follow it, and the app does not start listening again in response. The one such error the app handles specially is a permission error, such as when a project's owner removes you; the app then takes that project out of your list.

The comment now says this, and names the Firebase version and platforms it was tested on. Three more comments about the same cloud-storage code are corrected or removed too: two about how the app sets up and re-creates these listeners, and one that described the rule for listing projects as it was before August 19, 2026.

Two older entries made related claims: Version 0.22.2 (item S9) and Version 17.3.2. They are left as written, as the record of what was believed then, and corrected here. Version 0.22.2 said the other errors are temporary and left to Firebase's automatic retry. In the tests dropped connections were retried, but they never reached the handler that entry describes, and, by Firebase's documentation, an error that does reach it is final. The Markdown changelog's copy of that entry also said that, before it, a removed user's listener kept retrying; Firebase's documentation says a listener that reports an error receives nothing further. Version 17.3.2 said network drops would no longer go unnoticed. The drops tested never reached the error handler, so that change did not make them visible. In the browser tests the listener caught up after each drop without the app's help, so the app did not need a reconnect of its own for them. Both releases used an earlier Firebase, 12.10.0, which was not tested.

## Version 0.28.24 (2026-09-13)

### Changed: A note in the release checks said the licence is copied into nine projects. It is eight.

Nothing about the app changed. A comment in a release check only: no application code, no behaviour, no appearance, no data.

The licence file is copied byte-for-byte into every project in the suite, and each project carries a check that its own copy still matches. The note explaining that check said the licence lives in nine projects. It has been eight since August 21, 2026, when one project — private, instructor-only and distributed to nobody — withdrew the open-source grant and deleted its copy.

The note now says eight, and says why. It also warns against “correcting” the references to nine that remain in the same note: those describe the July 2026 audit, when there really were nine, and changing them would make them false.

Worth a release on its own because the note is an instruction, not decoration. It tells whoever changes the licence next how many projects to update in the same pass, and a wrong number there sends them hunting for a project that no longer carries the file.

## Version 0.28.23 (2026-09-13)

### Changed: the licence names the company that owns the SPERT&reg; marks

Licence text only. No application code changed and nothing about how the app behaves is different.

The SPERT&reg; Suite business &mdash; the spertsuite.com website, the hosting it runs on, and the
SPERT&reg;, Statistical PERT&reg; and Estimation Made Easy&reg; trademarks &mdash; transferred to
famousdavis, LLC on September 12, 2026. The licence&rsquo;s trademark clause still named the previous
owner while the newly published Terms of Service named the company, so two published legal documents
disagreed about who owns the marks.

The clause now names the company. Fifteen lines changed, all inside that one clause; the file is still
756 lines and the clause is still what it was, a declination to grant trademark rights permitted by
Section 7(e) of the GPL.

Copyright in the software did not transfer, and the licence still says so. It is held by William W.
Davis, MSPM, PMP personally and licensed to the company. The clauses requiring his name to be kept as
the author, and withholding his name from promotional use, are unchanged &mdash; as are the copyright
notices in every source file and the credit shown on the About tab. Two different names now appear in
the licence and both are correct: the company operates the service, the individual owns the code.

Nothing you may do with this software changed. It is still the GNU General Public License v3 with the
same additional terms &mdash; the code is free to take, change and share, a modified version must
still be released under a different name, and credit to the original author must still travel with it.

The licence is one file copied byte-for-byte into eight projects, each of which pins a checksum of it,
so changing it in one place alone fails the other seven at once. All eight were updated in the same
pass and are released separately.

## Version 0.28.22 (2026-09-04)

### Fixed: a release check that quietly stopped running whenever a release was prepared the usual way

Development tooling only. No application code changed and nothing about how the app behaves is different.

The release gate checks that this project&rsquo;s internal notes file declares the same version number as
everything else, so the notes cannot drift out of date unnoticed. That check has a skip condition: the
notes file is deliberately excluded from the repository, so on the automated build server it genuinely
is not there, and skipping is correct.

The trouble is that the file is also missing for a second, completely different reason. When a release
is prepared in a separate working copy &mdash; which is how these releases are normally prepared &mdash; the
tooling that creates that copy leaves excluded files behind. The check saw the same absence, assumed
the automated-build reason, and skipped. It reported a skip and the gate went green, so nothing looked
wrong.

The check now tells the two reasons apart. When it is running on the build server it skips as before.
Otherwise it looks for the notes file in the main working copy and checks it there. If it still cannot
find it, that is now a failure rather than a skip, because a check that cannot run should say so
instead of passing quietly.

This is the same class of problem the notes file itself once had: it sat thirteen releases out of date
because the tool that was supposed to notice could not see it.

## Version 0.28.21 (2026-09-04)

### Fixed: confirmation dialogs are now reachable by keyboard, and Escape no longer throws away an import review

Two problems in the same interaction, fixed together because fixing only one would have left the same
person stuck in the same place.

**Confirmation dialogs did not take keyboard focus.** When a dialog such as &ldquo;Replace All Data&rdquo; opened,
the keyboard stayed wherever it had been, behind the dialog. Anyone navigating by keyboard or using a
screen reader was never moved into the dialog, could tab through the page behind it, and was dropped
back to the top of the document afterwards. Dialogs now move focus to the safe choice &mdash; the button
that cancels, never the one that destroys &mdash; keep the keyboard inside while they are open, and return
it to whatever you were on when the dialog closes. They also now identify themselves as dialogs to
screen readers, which they previously did not.

**Pressing Escape on the &ldquo;replace everything&rdquo; confirmation discarded the entire import.** The import
review sits behind that confirmation and was still listening for Escape, so the key reached the review
instead of the dialog and cancelled the whole thing &mdash; including every per-file choice you had made.
Escape now dismisses the confirmation and leaves your review exactly as it was. Pressing Escape again,
with the confirmation closed, cancels the review as it always did.

**Dialogs that appear on their own do not steal your place.** Some confirmations appear because you
clicked something; others appear by themselves when a background task finishes. Only the first kind
takes focus. A prompt that arrives unannounced while you are typing somewhere else leaves you where you
are.

## Version 0.28.20 (2026-09-04)

### Fixed: duplicating a project with a very long name produced a copy you could not tell apart

If you duplicated a project whose name was at or near the maximum length the name field allows, the
copy came back looking exactly like the original the next time the app loaded.

Duplicating a project adds a marker to the end of the new name so you can tell the two apart. The name
field has a maximum length, and anything longer is trimmed to fit when the app saves and reloads your
data. For a name already at that maximum, the marker sat entirely past the limit &mdash; so it was
trimmed away, and the copy came back with a name identical to the original. Two projects, the same
name, no way to tell which was which.

The marker is now guaranteed to survive: when a name is long enough that adding the marker would push
it past the limit, the name is shortened just enough to make room, and the marker is kept. Short names
are completely unaffected and duplicate exactly as before.

There was a second, quieter half to this. The check that stops two copies sharing a name was comparing
the untrimmed new name against the already-trimmed stored ones, so it could never match, and every
duplicate of a long name came out with the same marker number. Shortening now happens before that
check rather than after it, so the check compares like with like and the numbering works.

The problem grew gradually rather than appearing all at once: names one character below the limit lost
the marker but stayed distinguishable, and only at the limit itself did the two names become identical.
Names comfortably under the limit were never affected.

## Version 0.28.19 (2026-09-03)

### Fixed: an internal design note that pointed at a document it was never in

Documentation only. No application code changed and nothing about how the app behaves is different.

Two comments in the import code sent readers to a &ldquo;full version&rdquo; of a design note, said to live in
the project&rsquo;s register of known departures from the import specification. It was never there. The note
itself did exist, as a block of comments at the top of one of the files doing the pointing &mdash; so anyone
who followed the pointer found the document they were sent to, and no note inside it.

The note now lives in the architecture document, where it is discoverable from the documentation
rather than only by reading the code, and both pointers aim at it. It records which places in the code
switch the import into its busy state, which places switch it back, and the risk that gives the note
its reason to exist: a new path that ends an import without switching the state back would leave the
screen stuck until the page is reloaded.

Two entries in that register were also corrected and closed.

The first recorded a possible accessibility gap during a replace-everything import. Measured against
what the page actually does, it describes nothing: the progress announcement it worried a screen
reader might miss was never built, so there is nothing to miss. The entry is kept rather than deleted,
because how it came to be written is the part worth recording &mdash; it reasoned forward from a design that
was intended and never built, rather than backward from what the page does.

The second warned that changes to the duplicate-a-project logic may need copying by hand into the
import code. That is right for shared behaviour and wrong for one specific thing: the two paths name
their copies differently on purpose, and each naming style is pinned by its own tests, so copying one
into the other breaks whichever side is changed. The entry now says which parts may be copied and
which must not.

Both entries now carry a status line saying they are accepted rather than scheduled, following the
register&rsquo;s own stated convention.

## Version 0.28.18 (2026-09-03)

### Fixed: the two release scripts are byte-identical across the suite again

Development tooling only. No application code changed and nothing about how the app behaves is different.

The post-merge check added in v0.28.17 went out to the nine projects in the suite in two slightly
different forms. Partway through that rollout one project's code-style tool objected to how a line in
it was written, so the line was rewritten. The projects that had already received the file kept the
first version.

The two behave identically &mdash; the difference is one function body, and the corrected form simply
computes a value before using it rather than nesting one expression inside another. But these scripts
are deliberately the same file everywhere, so that no project can quietly drift onto its own version of
the release rules, and two forms in circulation is exactly the drift that arrangement exists to
prevent. Every project now carries the corrected one.

The lesson kept rather than the fix: a file that must be identical everywhere should be corrected at
its source and re-sent, not corrected where the problem happened to surface. Fixing it in place is what
produced two forms in the first place.

## Version 0.28.17 (2026-09-03)

### Added: the release step that was enforced only by a written instruction is now enforced by code

Development tooling only &mdash; no application code changed and nothing about how the app behaves is
different.

Releasing this app includes bringing the local copy of the project back into line with the copy on the
server once a release has landed. Merging advances the server; it does not touch the local copy. If the
local one is left behind, every report still reads as though the release arrived everywhere, and the
next release is then built on top of the wrong starting point.

That step existed only as a line in a written checklist, and two mechanisms that look like they should
have covered it could not. The release gate runs *before* a release is merged, so the condition it
would be checking does not exist yet. The automated build cannot check it either, because it is a fact
about the machine doing the release rather than about the project &mdash; a fresh automated copy has no
view of anyone's working copy. That is why the gap was invisible rather than merely unaddressed.

Two checks now cover the two moments.

**Before the release, inside the gate.** The gate now refuses to proceed if the local copy is behind
the server. A release cut on a stale starting point silently leaves out whatever landed in the
meantime, and no other check in the gate can see it, because the files on disk look entirely correct.
Being *ahead* is normal and is not reported &mdash; that is what the release itself is.

**After the release, as its own command.** A new command compares the local copy, the local record of
the server, and the server's own answer, and reports which one disagrees. Three sources rather than
two, because the first two can be stale together and agree with each other while both are wrong.

### Note: what the gate deliberately does not check

The gate does not require a clean working copy, and must not start to. It runs partway through a
release, after the version and release-notes edits are made and before they are committed, so at that
exact moment uncommitted work is expected. Requiring cleanliness there would fail every release. The
clean-copy check belongs to the after-the-merge command, where it is correct.

### Note: why it compares fingerprints instead of reading a command's output

The step had once been reported as done on the strength of a command's closing message, where the
informative line had been cut off by the way the output was trimmed. The message that remained
&mdash; that everything was already current &mdash; cannot distinguish *checked, nothing to do* from
*never checked*. Both checks therefore read the resulting state and compare fingerprints, rather than
trusting what a command said about itself. Running a command is not the same as checking its effect.

### Note: the shared gate script now differs from its siblings until it is copied across

The gate script is deliberately identical in all nine projects in the suite, so that no project can
quietly drift onto its own version of the rules. This release changes that script here first, which
means it is briefly the odd one out. Anyone comparing the nine and finding this one different should
copy this version outward, not replace it with an older one: the older copies are the ones missing the
check. The new behaviour is switched on by a single setting, so a project that receives the script
without that setting keeps working exactly as before.

## Version 0.28.16 (2026-09-03)

### Fixed: typing into a chart date or label and clicking away threw the edit away

The Gantt chart lets you click a date under a bar, a release name, or a legend label and change it
where it sits. Typing a new value and then clicking anywhere else &mdash; another part of the chart,
a tab, a snapshot chip &mdash; discarded what you had typed. Only the small tick button, or the
Enter key on two of the three, saved anything. Clicking away now saves.

The code already knew. The tick button is wired to fire on mouse-down rather than on click, purely
so that it beats the handler that was throwing the edit away; without that trick, pressing the tick
would have discarded the edit too.

Dates are where this mattered. A lost release name or legend label is visible immediately &mdash; the
old text is still there on screen, in your own words. A lost date is not: dates render as a bar on a
chart that may span many months, so a change of a few days moves it by a few pixels. You could
retype it, but only if you noticed, and there is no undo anywhere in this app.

### Changed: an invalid date is now discarded when you click away, rather than trapping you

Nothing valid is lost, and the editor always closes.

If the date you typed cannot be accepted &mdash; a start date after its early finish, say &mdash; then
clicking away discards it and the original date stays. The alternative was worse: keeping the editor
open would have left it following your cursor around the page, unclosable except by fixing a value
you may have been trying to abandon. The tick button and the Enter key are unchanged, and still hold
the editor open on an invalid date so you can correct it.

The check runs against what is in the box at the moment you leave it. An earlier version of this fix
was going to read the "there is an error" flag instead, which records whether a *previous* attempt to
save had failed and is therefore silent about the value you are actually leaving behind.

### The cost, stated plainly

An edit you did not mean to make is now permanent. Clicking away commits, this app has no undo, and
in cloud mode the change reaches everyone the project is shared with. If you take a snapshot while an
edit has just been committed this way, the snapshot records it &mdash; and a snapshot is this app's
only historical record.

Escape still discards, on all three editors, and now does so on the legend labels through the
label's own keyboard handling rather than only through the app-wide one.

### Fixed: opening a legend label and leaving without typing quietly created a project override

Legend labels have two scopes: a global default set in Settings, and a per-project override. Clicking
a label to edit it, then leaving it exactly as you found it, wrote an override anyway. The label
looked identical, but it had silently detached from the global default, a reset arrow appeared beside
it, and a write went out to cloud storage. This was already reachable by pressing the tick on an
unchanged label; making click-away save would have made it reachable by accident. A label committed
unchanged &mdash; including one you typed into and then restored &mdash; now writes nothing.

### Fixed: a legend label editor stayed open on a read-only snapshot

Selecting a saved snapshot puts the chart into a read-only view. Clicking a legend label was already
blocked there, but an editor that was *already open* when you selected the snapshot kept rendering
over the frozen chart. All five legend labels now close, matching the release name and the four dates,
which have always closed. The architecture notes have claimed since v7.0 that read-only mode disables
all inline editing; that claim is true for the first time.

### Note: what this release did not change

Only clicking away commits. Programmatic reloads, a release deleted from another device mid-edit, and
Escape all still discard, deliberately.

Whether a click on a button blurs a text field is browser-dependent and was not measured here, so
nothing above names a specific gesture as guaranteed to save. In every browser the fix is at worst
what the app already did.

### Note: the tests this needed

The two shared editor components were well covered, but the file that renders five of the ten editors
&mdash; four dates and a release name for every release on the chart &mdash; had no interaction tests
at all. Coverage of its functions went from two of seven to seven of seven, and the legend editor
gained its first keyboard and click-away tests. 41 tests were added and two rewritten: both of the
rewritten pair had been asserting the defect.

### Note: a writing convention moved into the file it constrains

Three of the automated checks on the architecture notes work by requiring a retired phrase to be
absent from those notes. That makes correcting one of them delicate: a correction written into the
notes that quotes the wording it is retiring puts that wording straight back into the file and fails
the very check the correction was honouring, with a failure message that looks like a fresh
regression.

The convention that avoids this &mdash; describe a correction without restating what it replaced
&mdash; was set in v0.28.8, but until now it was written down only in a project file that is
excluded from version control, so it was absent from every fresh copy of the repository. That is
exactly the state someone is in the first time they meet the problem. It is now stated in full in
the check file itself, which is also the one place in the repository where naming those retired
phrases is safe, since the checks read the architecture notes and nothing else.

This records the convention; it does not enforce it. Nothing checks that a correction avoids
reprinting, and nothing can: the three checks can only notice a reprint after it has already landed
in the notes, and cannot tell one apart from the original error.

## Version 0.28.15 (2026-09-01)

### Fixed: a number in the mutation-testing configuration that never described the file it named

Development tooling only — no application code changed and nothing about how the app behaves is
different.

Mutation testing makes small deliberate changes to the code and asks whether any test notices. It is
expensive, so it runs against three files rather than all of them, and the configuration records why
each of the others was left out. Two files were listed as excluded for having too little test
coverage, each with a percentage beside it.

One of those percentages had never described the file it was attached to. It was the second of two
figures on a single line of a coverage report — the branch figure and the function figure for the
same file, sitting side by side — and the second had been read as belonging to the file on the next
line. The file it was attributed to has, and has always had, complete coverage of the thing being
measured; neither it nor its test has changed in more than a dozen releases.

The exclusion itself is still right, for a reason the configuration already gives elsewhere: the
file is small and fully covered, and mutating it would return almost nothing. Only the stated reason
was wrong.

### Fixed: a second figure in the same sentence, out of date since the previous release

The other excluded file's coverage rose from 58% to 79% in v0.28.14, when five unused functions were
deleted from it. That clears the threshold its exclusion cited.

Both exclusions still stand and the scope is unchanged. Whether that file should now come into scope
is a separate decision and this release does not make it — the note says so explicitly, so that a
later reader cannot mistake a corrected number for a decision.

### Fixed: a cross-reference that pointed at a document which does not contain what it promised

The same configuration told anyone reading it to see the mutation-testing report "for what was
excluded and why". That report has never contained the name of either excluded file and documents no
exclusion at all — it records the run itself: the score, every surviving change and how each was
classified, and what the run cost. The reference was false on the day it was written and survived
seven releases, because a pointer to a document is exactly the kind of claim nothing ever executes.

The pointer now says where the information actually is.

### Added: a check that the mutation scope and its written record cannot drift apart

Two things are now verified on every release. Every file the configuration puts in scope must exist
— a renamed or deleted entry would otherwise shrink the scope silently, since the tool treats those
entries as patterns and a pattern matching nothing raises no error while quietly lowering the amount
of code under test. And every file in scope must appear in the written record of the run, so the
record cannot describe a run that nobody could reproduce from it.

Stated plainly, because it is the same weakness as the checks added in the last two releases: this
reads names, not prose. A percentage going stale — which is what this release fixed twice — is
invisible to it.

### Changed: the project's own working notes described a source file by what it used to do

The notes listed a snapshot utility file as handling snapshot creation, validation and browser
storage. Only the validation half survived the previous release, and the entry now names the two
things the file actually still does. That file is excluded from version control, so this change
appears in no comparison of what changed and is covered by no automated check beyond the two version
numbers the release gate verifies; it was made by hand and is recorded here.

## Version 0.28.14 (2026-09-01)

### Removed: five unused functions that wrote snapshots straight to browser storage

Internal cleanup — no application code path changed and nothing about how the app behaves is
different.

A utility file for chart snapshots exported seven functions. Five of them had no callers anywhere in
the project. They read and wrote snapshots directly into browser storage, which is how the app
worked before it gained a storage layer that decides between your browser and the cloud depending on
which you have chosen. Once that layer arrived the five became unreachable, and they had sat there
since.

They did not look unused, which is why they lasted. The live storage layer declares operations with
exactly the same names, so searching for any one of them returns dozens of results across the
project — the interface, both implementations, and every place the app saves or deletes a snapshot.
Every one of those is the storage layer. None of them is this file.

Deleted with them: three settings the five functions needed and nothing else did — the name under
which snapshots were filed in browser storage, and two limits on how many snapshots may be kept. The
limits already exist in one other place that describes itself as the single source of truth, so the
copies were a second answer to a question that should only have one.

### Added: a check that the browser-storage key cannot come back

Removing a function that something still uses is caught immediately — the project stops building.
Removing a setting is caught by nothing. This project has no rule that reports an unused setting and
no build option that would fail on one, so the three deleted settings were invisible to every
automated check the release runs, in both directions: leaving them in and taking them out looked
identical.

One of the three is now pinned by name. If that storage key returns to that file, the release fails
and says why. The key is the whole point — anything writing snapshots under it is going around the
storage layer, and would quietly disagree with cloud storage.

What this does not do, stated plainly: it looks for one exact word in one file. The same code
written with a different key, or placed in another file, passes.

### Changed: one line of the architecture notes, and a check pointing the other way

The architecture notes described that file as handling snapshot creation, validation and browser
storage. Only the validation half is true now, and the line names the two things the file actually
still does.

A second check was added that points in the opposite direction from every other check on those
notes: it requires text to be present. The notes correctly list the storage layer's operations, and
those share their names with the five deleted functions. Anyone searching the notes for the deleted
names finds nine lines of accurate documentation and is invited to delete them while believing they
are correcting an error. One of those nine lines is now pinned, so deleting it fails the release.

Both checks look for exact wording, like the two added in the previous release, and have the same
weakness: reword a stale claim and it passes. They guard the specific sentences this release
touched, and nothing beyond them.

### Added: the first tests for the keyboard-shortcuts handler

The app has a keyboard-shortcuts handler wired into three screens. It listens for every key press
across the whole window, cancels the browser's own response when it recognises a combination, and
takes over Ctrl+S and Cmd+S so the browser's save dialog does not open. It had never once run in a
test. One of its twenty-one possible outcomes was covered, and that one was the default value of an
argument.

All twenty-one are covered now. Four of them are worth naming, because they are easy to get wrong
and invisible from the outside:

- Escape reaches you even while you are typing in a text field. It is deliberately checked before
  the rule that ignores shortcuts in text fields, so it is the one shortcut that still works there.
- Escape does not cancel the browser's own response, while every other recognised shortcut does.
- That is only true when an Escape shortcut has actually been registered. Without one, Escape is
  treated as an ordinary key — so a combination such as Ctrl+Escape does cancel the browser's
  response, contradicting both points above in the case nobody thinks to check.
- Combinations are matched in one fixed order: Ctrl, then Shift, then the key. Written the other way
  round, a shortcut can never match.

The handler itself was not changed.

### Note: what the coverage figures do and do not entitle

Measured coverage of the snapshot utility file rose because its untested half is gone, not because
anything new was tested there: statements from 41% to 84%, branches from 58% to 79%. That clears the
coverage threshold recorded as the reason for leaving the file out of the project's mutation-testing
scope.

It does not meet the higher standard the files actually in that scope were held to. This release
therefore makes no claim that the file is now a candidate; that decision is separate and unchanged.

## Version 0.28.13 (2026-08-31)

### Fixed: the architecture notes described files and behaviour that no longer exist

Documentation only — no application code changed and nothing about how the app behaves is
different.

The project's architecture notes are what every later piece of work reads to decide what to build.
They had drifted. They named a file deleted in an earlier release, a second deleted before that, and
a third that never existed at all. They described a pop-up error message this app has never had, in
any version. They listed the versions of six of the project's own tools, and all six were wrong —
one of them wrong about which major version the project is on. They described a saved-changes delay
as more than twice its actual length, and a delete confirmation as a browser pop-up that was
replaced with an in-app dialog many releases ago.

Each of those was true when it was written. None of them was true any more, and nothing anywhere
would have caught that.

### Added: a check that the architecture notes cannot name a file that does not exist

Every filename mentioned in the architecture notes is now checked against the files actually in the
project. A name that resolves nowhere fails the release. One exception is recorded on purpose — a
security-rules file that genuinely lives in a different repository — and the check refuses to let
that exception quietly grow: if the file ever moves into this project, or stops being mentioned, the
exception itself is flagged as stale.

Two retired claims are also pinned. The pop-up error message wording is refused if it reappears; it
had already been copied to a fourth place before anyone noticed. So is the name of the deleted
storage class, separately — because the filename check only sees filenames, and the class name
appears in prose and in a diagram, where a filename check is blind to it.

### Note: what this check does not do, stated plainly

It only checks that what is named exists. It cannot notice something the notes forgot to mention,
and 29 of the project's 100 source files are not mentioned. Rather than pretend otherwise, the
directory listing in those notes now says it is a guide to the important files rather than a
complete index — so an omission stops being a fault. Regenerating it automatically was considered
and rejected: three fifths of its lines carry hand-written explanations that a regenerated listing
would delete, and it would grow to more than twice the length while explaining less.

The check also cannot see a claim that names no file. Wrong version numbers, wrong timings, and
wrong descriptions of behaviour were all corrected by hand here, and nothing stops them going stale
again.

### Changed: two deferred items now say they are deferred

Two recorded deviations from the import specification named a version by which they would be fully
resolved. That version shipped without them and the project is now several releases past it, so the
notes were promising something already overdue. Both now say they are open and unscheduled, with the
date removed rather than moved to a new one that would rot the same way. A third is marked as
accepted rather than pending: it describes a problem that cannot occur in the current design, and
recording it as outstanding work overstated it.

### Note: the backlog is not now honest, and this release does not claim it is

Ten items were reviewed. Five of them live in historical release records, which are deliberately not
edited — a record that was accurate when written is not stale, and rewriting it would assert it had
been wrong. Those five are exactly as hard to find today as they were before this release. The five
that could be corrected were corrected. Naming that limit is the point; a release that closed half a
list and reported it as closed would be the same failure this one exists to fix.

### Note: some of this release is invisible to review

Part of the corrected documentation is a file excluded from version control, so those changes appear
in no comparison of what changed and are covered by no automated check beyond two version numbers
the release gate verifies. They were reviewed by hand and recorded in full in the release report.

## Version 0.28.12 (2026-08-22)

### Fixed: the mutation-testing safety check no longer passes the run it exists to catch

Development tooling only — no application code changed and nothing about how the app behaves is
different.

Mutation testing makes small deliberate changes to the code and asks whether any test notices. A
wrapper around it exists to refuse a run that produced no real results but reports a clean-looking
one, because that failure is silent and flattering — the worst combination.

The wrapper counted "no test reaches this code" as a real result. So a run in which every single
change went unchecked — a score of zero per cent, nothing actually tested — was reported as having
produced real verdicts. That is the precise failure it was written to prevent, surviving inside it.

The fix separates two questions that had been sharing one sum. Whether a change was left unchecked
is a real fact about the code, and still counts towards the score exactly as before. Whether the
suite ever ran at all is a different question, and an unchecked change is silence rather than
evidence. Only the second question changed. One line of running code differs.

### Changed: the note explaining it names no cause, deliberately

The suite's records attributed the all-unchecked state to one specific misconfiguration. Five
attempts were made to produce that state on purpose, across two sibling projects, including the one
where the misconfiguration should do the most damage. None of them produced it — the tool either
refuses to start when no test covers the changed code, or runs the whole suite and reports the
changes as surviving instead. The records were describing behaviour the tools no longer have.

So the replacement note describes the state being refused and names no trigger for it. A note that
explains a fault by pointing at one cause stops being true when the cause changes; a note describing
what is refused does not.

### Note: this project has no stored measurement, so it contributes no evidence here

Four hand-built cases were run through the real checking script, before and after the change, and
every stored measurement in the projects that keep one still passes with an identical score. This
project does not keep one on disk, so it is covered by the shared-file check and by its own build,
but not by that regression evidence. Saying so is the point: three projects checked is not four.

## Version 0.28.11 (2026-08-22)

### Fixed: the release-checking script no longer says there is no automated checking

Development and release tooling only — no application code changed and nothing about how the
app behaves is different.

The script that checks a release before it ships is deliberately the same file in all nine
SPERT® Suite projects. The note at the top of it said there was no automated checking anywhere
in the suite: that a green tick on a proposed change meant only that a preview copy had been
built, and that nothing ran the tests. That has not been true since the script existed.
Automated checking runs on every one of the nine projects, on every proposed change and on
every merge, and what it runs is this very script.

The statement did not go out of date. It was untrue on the day it was written — the same set of
edits that added the script also switched the automated checking on, so the file contradicted a
change sitting beside it. That distinction decides the remedy, which is why it is recorded here.
A statement that decays can be helped by writing down when it was made; a statement that was
never true cannot. What went wrong was that a claim about the projects was written into an
explanation without being checked against them, and an explanation is read as background rather
than as an assertion somebody has to verify.

### Added: two explanations that were missing from the same file

The first records that automated checking and a check run by hand are complementary rather than
ranked. The automated one works from a clean copy, so it catches anything that quietly depends
on a file existing only on the author's own machine; but it also has less of the project to look
at, so certain checks step aside there and only a hand-run finds what those cover.

The second explains how the code-style step is judged. That step compares the number of reported
issues against an agreed figure instead of reading pass or fail, and it does so for opposite
reasons in different projects: in most of them the step reports failure at the agreed figure, so
reading pass-or-fail would be too strict; in one it reports success at the agreed figure, so
reading pass-or-fail would be too lenient and would let new issues through unnoticed. One
mechanism, two reasons. The note also warns that the figure counts every kind of issue rather
than the one kind a project set it for, and that when it reaches zero the setting must be removed
rather than set to zero — at zero the tool prints no count at all, and the step then fails asking
for a number that was never printed.

### Changed: a note in this project stopped pointing at a line number

The accepted-issue-count note in `shipgate.config.json` cited two line numbers inside that shared
script. Adding lines to the top of it moved both. The note now names the part of the script it
means. A stale line number is worse than a missing one: it lands on real code, so a reader who
follows it finds something plausible and concludes the reference was sound.

## Version 0.28.10 (2026-08-20)

### Fixed: a snapshot that fails to save no longer fails silently

Saving a chart snapshot could fail and the app would not tell you. No error, no warning, nothing
on screen — the snapshot simply never appeared, and it was left to you to notice it was missing.
Deleting a snapshot could fail the same silent way, and so could the snapshot tidy-up that runs
when you delete or clone a project.

All four of those actions now tell you when they do not work, and say what it was they could not
do. Deleting a project whose snapshots could not be removed says exactly that, rather than
implying the whole thing failed.

Where the app already has something specific and useful to tell you, that is what you now see.
Running out of room in your browser says so and tells you to export your data and clear some
space, instead of being flattened into a vague "something went wrong".

This matters in both places your data can live. On the app's default local storage, the likely
cause is the browser running out of room. With cloud storage turned on, it is more likely a
permissions problem with your account. Either way, the app now says so.

The particular fault that prompted this was repaired separately: for seven days in August,
snapshots saved by cloud users who had set a status date were being rejected by the server. That
is fixed. What this release fixes is the reason nobody noticed for seven days.

Importing a file that replaces your snapshots already reported its own failures, and is
unchanged.

### Removed: an obsolete backup copy of the app's main page

A superseded copy of the main page had been sitting in the project since January — 2,616 lines
of code replaced long ago. It was never loaded and never run; it was only a confusing thing to
stumble across when reading the source. Its history is kept in version control.

## Version 0.28.9 (2026-08-19)

### Changed: Microsoft sign-in now requires a work or school account

Personal Microsoft accounts — outlook.com, hotmail.com, live.com — are no longer accepted. Microsoft
itself enforces this, so such an account is refused at the sign-in screen before any password is
entered. The change was made for institutions evaluating the Suite, who reasonably expect "sign in
with Microsoft" to mean an organisational account rather than any account at all.

Nothing changes for personal use: Google still accepts personal accounts. The cloud storage window
and the Settings page now say so, rather than letting you choose Microsoft and discover the
restriction from an error message.

## Version 0.28.8 (2026-08-18)
### Changed: the previous entry no longer repeats the wording it replaced

Documentation only &mdash; no code changed, and nothing about how the app behaves is different.

The v0.28.7 entry explained its own change by quoting the old heading it had just removed. That put the discarded wording back into the newest entry of this file and into the first item shown on the in-app Change Log &mdash; more prominently than it had ever appeared in the entry being corrected.

The explanation now describes the problem without restating it. The v11.0 entry itself is unchanged from v0.28.7 and remains correct.

## Version 0.28.7 (2026-08-18)
### Changed: a v11.0 changelog entry now says what it records, not why

Documentation only &mdash; no code changed, and nothing about how the app behaves is different.

An entry from v11.0 (February 2026) described a data-recording feature by its purpose rather than by what it records, which left the reader to work out what is actually stored about them.

It now says what is recorded: a project stored in the cloud carries the account that created it, and keeps a rolling audit trail of edits, capped at fifty entries with the oldest dropped. **The behaviour is unchanged and has been in place since v11.0** &mdash; only the description of it has. Exports have always been labelled plainly and are untouched.

The entry was reworded rather than annotated because it is not only a historical record: it is served from this site and rendered inside the app, so anyone reading it today was being told the less useful of the two things. Recording the correction here is the changelog doing the job it exists for.

## Version 0.28.6 (2026-08-18)
### Maintenance: a first mutation-testing baseline

Dev-tooling only &mdash; no shipped-bundle impact, and no application code was changed in this release.

Mutation testing checks a test suite by deliberately introducing small faults into the code &mdash; flipping a comparison, emptying a branch, altering a constant &mdash; and asking whether any test notices. A fault no test notices marks a place where the tests assert less than they appear to. Three files were measured: the data-validation, import/export and local-storage modules, chosen because a fault in them has no independent check anywhere else in the system.

The run produced 1,311 faults, of which 893 could be judged. 611 were caught. Of the 209 that survived, 33 were confirmed harmless &mdash; a guard duplicated a check already performed a line later, or the altered text was a log message nothing asserts on. The remaining 176 are recorded as genuine observations: mostly boundary comparisons tested from one side, whitelist entries where one member is exercised and the rest are not, and error-message mappings where individual cases are never reached.

**Nothing was fixed in response, and no target was set.** The result is a record, not a gate &mdash; it cannot fail a release, and the survivors are written down rather than worked off. A first measurement whose findings are immediately remediated tells you nothing about what the measurement is worth.

Full detail, including how each surviving fault was classified and why, is in `docs/mutation-baseline.md`.

## Version 0.28.5 (2026-08-18)
### Maintenance: a complexity ratchet on the release gate

Dev-tooling only &mdash; no shipped-bundle impact and no app behavior changes. No application code was modified in this release.

The release gate now measures **cognitive complexity** &mdash; roughly, how hard a function is to hold in your head while changing it safely &mdash; and holds the current number steady. Thirteen functions across the codebase sit above the threshold of 15. That count is now recorded as the accepted baseline, and the gate fails if it moves in either direction: upward, because new hard-to-follow code was introduced; downward, because something was simplified and the record should be updated to match. Both directions were deliberately provoked and confirmed before release.

**Nothing was refactored to satisfy it, and zero is explicitly not the goal.** These thirteen are accepted, not owed. Refactoring a function purely to move a number is the wrong trade; the ratchet exists to make the number visible and to stop it drifting quietly upward.

The measurement covers the whole repository rather than a chosen subset. The deciding evidence was that all thirteen functions are exercised by the test suite &mdash; none sits in untested code &mdash; so there was no case for narrowing to the better-tested parts. The two most complex functions also live in the chart-drawing code, which any narrower boundary would have excluded.

A companion command, `npm run cc`, reports the complexity of every function in a file, including those under the threshold, and can estimate what a block of code would measure if it were lifted into its own function. It is a measuring instrument, not a gate.

## Version 0.28.4 (2026-08-18)
### Maintenance: pinned dependency overrides and a deterministic lint

Dev-tooling only &mdash; no shipped-bundle impact and no app behavior changes. Both halves exist to make an upcoming code-quality measurement trustworthy, and both had to land before it.

The three remaining floating version ranges in `overrides` are now pinned exact: `postcss` `^8.5.18` &rarr; `8.5.23`, `sharp` `^0.35.0` &rarr; `0.35.3`, `protobufjs` `^7.6.5` &rarr; `7.6.5`. Each target equals the version already installed, so nothing moves &mdash; the lockfile is untouched by the change. The reason for pinning is that overridden packages are, by construction, indirect dependencies, and the tooling that watches for versions adopted too soon after publication only inspects direct ones. Nothing was watching these three. Both floors were confirmed still doing their job: `next` asks for `postcss` 8.4.31 and `sharp` 0.34.x, and neither appears anywhere in the installed tree.

`coverage/` is now excluded from linting. The coverage reporter writes generated JavaScript carrying suppression comments that the linter then reports as unnecessary &mdash; three warnings that appear only in a working copy where coverage has been run, and never in a clean checkout. Since an upcoming change reads the linter's problem count as a fixed baseline, a count that depends on whether someone happened to run coverage recently is not a baseline at all. The exclusion was verified in both directions with the coverage output present, so the check could not pass merely because there was nothing to find.

All 1323 tests pass, and lint, type-check and the production build are clean.

## Version 0.28.3 (2026-08-18)
### Maintenance: dependency security updates

Dev-tooling only &mdash; no shipped-bundle impact and no app behavior changes.

`brace-expansion` moves to its fix floor on all three release lines this project installs &mdash; 1.1.16 &rarr; 1.1.18, 2.1.2 &rarr; 2.1.4 (three copies), 5.0.8 &rarr; 5.0.9 &mdash; clearing GHSA-mh99-v99m-4gvg and GHSA-rgw5-rvv9-x895. Done with `npm update`, deliberately not an override: `brace-expansion` 5.x drops the `expand` export that `minimatch` below 5 still calls, so forcing a 5.x copy under an old `minimatch` installs cleanly, dedupes, lowers the audit count, and then throws at the first brace expansion. Every `minimatch` in the tree was checked afterwards by resolving what it actually loads, not what it declares; all five still load a compatible line.

`@vitejs/plugin-react` moves 5.1.4 &rarr; 5.2.0. No advisories at any version; it is taken now for sequencing, being the first release whose `vite` peer range spans both the current major and the next, which keeps that later upgrade a single-package edit rather than a coupled one. It pulls in no new dependencies.

The four packages held at fixed versions &mdash; `postcss`, `sharp`, `protobufjs` and `vite` &mdash; were verified byte-identical before and after. All 1323 tests pass, and lint, type-check and the production build are clean.

## Version 0.28.2 (2026-08-18)
### Maintenance: type errors in test files are now caught before release

Internal tooling only &mdash; nothing about the app changes. Three type errors had been sitting in the project&rsquo;s own test files since v0.27.15 with nothing reporting them. The test runner converts TypeScript without checking it, and the production build checks only the code that actually ships; test files fall between the two, so neither looked, and six releases went out green over the top of them.

The three are fixed, and &mdash; the substantive part &mdash; a type-checking step now runs as part of the release gate, so the next three cannot arrive the same way. Fixing the errors alone would have removed the instance and left the cause.

The gap was confirmed rather than assumed. A deliberate type error was planted in a test file: the production build passes it without comment, and the new step catches it and names the line. That is why the step exists, and the record of it now sits in the gate&rsquo;s own configuration, where a later reader might otherwise remove the step as duplicating the build.

All three errors were the same kind &mdash; iterating a pattern match or a lookup table in a form the project&rsquo;s TypeScript settings disallow &mdash; and are rewritten using the form the project already uses elsewhere for exactly this reason. Those settings are deliberately left alone: loosening them would have silenced this class of error across the whole codebase rather than fixing the three at hand.

## Version 0.28.1 (2026-08-17)
### Maintenance: the test-coverage instrument is now actually installed

Internal tooling only &mdash; nothing about the app changes. The tool that measures how much of the code the test suite exercises, `@vitest/coverage-v8`, was named in the lockfile only as an optional companion of the test runner and had no install entry of its own. A clean checkout therefore never installed it, and `npm` would remove it if it were installed by other means, so coverage could not be measured from a fresh clone &mdash; the run failed outright with a missing-dependency error. It is now declared as a development dependency in its own right.

The version is pinned exactly (4.1.5) rather than given a range, because the package requires an exact match with the installed test runner; a range would describe something that cannot in fact be installed. Nothing else was added: no new script and no new configuration, matching how the other apps in the suite invoke coverage on demand. All 1323 tests pass, and lint, type-check and the production build are clean.

## Version 0.28.0 (2026-08-12)
### Added: you can choose the date the &ldquo;today&rdquo; line is drawn at

The vertical line marking today has always been drawn at whatever date it actually is. That works when a chart is presented the day it is made. It does not work for the common case: a chart prepared several days before the sprint review it will be shown at, where the line ought to sit on the review date rather than on the day the work was done.

Chart Settings now has a date box beside the **Show Today&rsquo;s Date** toggle. Leave it empty and nothing changes &mdash; the line is drawn at today, exactly as before. Put a date in it and the line moves there, correctly positioned against the timeline, with that date printed above it. The idea is a standard one; other planning tools call it the status date, and project-management practice calls it the data date.

**Date Prepared is deliberately untouched.** It continues to report the real date the chart was made. The two are separate on purpose: one says when the chart was drawn, the other says what point in the plan it is describing.

**The legend stops calling it today when it isn&rsquo;t.** With a date chosen, the legend entry reads &ldquo;Status Date&rdquo; instead of &ldquo;Today&rsquo;s Date&rdquo;. Without that, a chart handed to someone else would show a date a week in the future labelled as today, sitting next to a Date Prepared showing the real date &mdash; a chart that contradicts itself in front of the people it is meant to convince. With no date chosen the legend reads &ldquo;Today&rsquo;s Date&rdquo; as it always has.

**A date the chart cannot show now says so.** The line is only drawn if the date falls inside the span the chart covers, which has always been true of today as well. A date the user typed on purpose vanishing without explanation reads as a broken feature, so a note now appears under the setting explaining that the date sits outside the chart&rsquo;s range and no line will be drawn. A date outside the years the app accepts is refused the same way rather than being silently ignored.

**Snapshots freeze the date they were taken with.** A saved snapshot keeps its own status date and goes on drawing the line where it was when the plan was captured, no matter what date is chosen later. Snapshots saved before this release, and any saved without a status date, continue to draw at the real current date &mdash; they do not inherit a date chosen afterwards. A historical record that quietly rewrote itself every time the setting changed would be worth nothing.

The setting is per user, not per project, and is saved in both local and cloud storage as well as through export and import. In cloud mode it syncs like every other chart setting.

### Fixed: clearing every custom legend label now actually clears them

Separate, older bug found while building the above. The five legend labels under Settings &rarr; Default Legend Labels can be renamed, and emptying a box is meant to restore that label&rsquo;s default. Emptying **all five** did not work: the old names were written straight back over the top and reappeared on the next reload. Clearing some but not all was unaffected, so the failure only showed up for anyone trying to reset the lot.

The cause was a saving rule that could add a setting but never remove one &mdash; when nothing was left to save, the previous values were kept instead of being dropped. The status-date setting added in this release would have had exactly the same flaw, which is how the older one came to light. Both now clear properly.

This dates from v16.2 (April 2026). The two other settings saved the same way &mdash; the work week and the export attribution &mdash; were checked and cannot be emptied through the app, so neither was affected.

## Version 0.27.21 (2026-08-04)
### Fixed: the page carries its name before the app finishes loading

The site hands the browser a nearly empty page first and fills it in once the app starts. That first page had no title on it. Until the app finished loading, the browser tab showed the web address rather than a name &mdash; and anything that reads a page without running it found nothing to go on at all: search engines, link previews, a screen reader announcing the page, and the monitoring that checks whether the site is still up.

A title had in fact been written &mdash; along with the page description and the tab icon &mdash; but in a place that never got the chance to run. The app hides itself until it knows whether to draw in light or dark mode, so the page does not flash white on a dark screen. Everything behind that curtain was skipped when the first page was built, the title included. It appeared only once the app was already running, which is precisely when it was no longer needed.

The title, description and tab icon now sit outside that curtain and ship with the first page. The tab reads &ldquo;GanttApp&trade; &mdash; Split-bar Gantt charts for visualizing release uncertainty&rdquo; straight away, matching how the other SPERT® Suite apps name themselves. The version number that used to sit in the tab is gone; it remains in the footer and on the Change Log tab, and keeping it out means the tab name no longer changes on every release &mdash; so uptime monitoring can watch for a name that stays put.

A check now guards this. It was deliberately broken twice before being trusted: the title was moved back behind the curtain, and separately its wording was altered, and the check was confirmed to fail in both cases.

## Version 0.27.20 (2026-08-02)
### Changed: the licence gains two conditions, and one that asked too much was rewritten

Licensing only &mdash; no functional, data, or interface changes. The app behaves identically to v0.27.19.

`LICENSE` remains a byte-for-byte copy of the canonical file in the SPERT® Suite landing-page repository, differing only in the project repository URL on line 4. It goes from 726 lines to 756. What the licence permits is unchanged: anyone may still use, study, modify and share this software freely. What changed is the set of conditions attached to it, which now number six rather than four, and each now follows the wording of the standard licence itself rather than paraphrasing it. That matters more than it sounds &mdash; the standard licence lets whoever receives the software delete any added condition that strays outside the short list it allows, so a condition worded too ambitiously protects nothing at all.

Two conditions are new. The first says the author's name may not be used to endorse or promote a product built from this software without permission. Nothing else in the licence covered this: the project's trademarks are protected whether the licence mentions them or not, but a personal name has no such protection, and another condition requires that name to stay in the source code. The second applies to anyone who resells this software with a warranty or support contract of their own &mdash; if those promises create a liability that lands on the original author, the reseller has to cover it.

One condition was rewritten. The one covering on-screen credit used to require any modified version with a user interface to display a notice. The standard licence permits requiring that existing notices be preserved, not that new ones be created, and it says elsewhere in as many words that a modified work need not add such notices where the original had none. The condition now requires that where a modified version already shows legal notices, the original author's name is kept among them.

Two smaller changes: a modified version may no longer misrepresent where this software came from, and the trademark condition now says plainly that naming this project in order to describe honestly what a fork was derived from is not itself prohibited, provided it does not suggest this project endorses the result.

## Version 0.27.19 (2026-07-31)
### Changed: the release checks now cover all three copies of this changelog

Tooling only &mdash; no functional, data, or interface changes. The app behaves identically to v0.27.18.

The release checks could only ever be told about **one** changelog file, so the other copies this project keeps were invisible to them. There are three: this file, the served copy under `public/`, and the version history built into the app itself. A release could pass every check while two of the three were left behind &mdash; which is exactly how seventeen versions went missing from this file before v0.27.16 and v0.27.17 transcribed them back.

All three are now checked on every release. The served copy must match this file byte for byte, and the in-app history must carry an entry for the version being shipped.

Each new check was deliberately broken before being trusted: a copy was altered, an entry was removed, and a file was deleted, and the checks were confirmed to fail in each case.

## Version 0.27.18 (2026-07-31)
### Changed: the release checks now read this repository's own Node version

Tooling only &mdash; no functional, data, or interface changes. The app behaves identically to v0.27.17.

The automated release checks were told to run on &ldquo;Node 24&rdquo;, written directly into the workflow file. That is not the same thing as the version this repository pins: it resolves to whichever 24.x release the build service happens to have on hand, and the pin recorded alongside the source was never consulted. The workflow now reads that file instead, so the version is stated in exactly one place.

The version actually selected is unchanged today, because the pin here names a major line rather than an exact release &mdash; that is deliberate, so each build picks up the newest secure patch in the line. What changes is that a companion repository which holds back from the newest Node release on purpose &mdash; avoiding a fault that breaks server-rendered pages &mdash; will have that instruction honoured once it gains the same checks, instead of silently overridden.

## Version 0.27.17 (2026-07-31)
### Changed: changelog backfill complete &mdash; the suite-wide backlog is closed

Record-keeping only &mdash; no functional, data, or interface changes. The app behaves identically to v0.27.16.

**This file and the in-app changelog now hold the same 104 versions, in the same order, which has never been true before.** v0.27.16 took the four plain-text entries; this release closes the remaining thirteen &mdash; v11.1, v11.2, v11.3, v12.0 through v12.6, v13.8, v13.9 and v0.22.0 &mdash; whose items are JSX rather than strings, so they had to be converted rather than copied. 55 bullets in total.

The conversion was not done by pattern-matching the source text. The `.tsx` was transpiled with a custom JSX factory and the resulting element tree walked, turning `<strong>` into `**`, `<code>` into backticks and `<em>` into `*`, with any other tag raising an error rather than being silently dropped &mdash; only those three occur. HTML entities needed no table of their own: the JSX transform decodes them, so `&mdash;`, `&hellip;`, `&rarr;`, `&ldquo;`/`&rdquo;` and the numeric forms such as `&#123;` arrive as real characters. The result was then cross-checked against React's own renderer &mdash; every item rendered to static markup, tags stripped, and compared to the markdown with its formatting removed. All 59 items matched exactly.

Two conversions applied throughout, as in v0.27.16: dates from `Month D, YYYY` to ISO, and placement taken from the data file's array order rather than from sorting, because this project's version numbers are **not** monotonic &mdash; the history runs 1.0 → 18.0.0 and then renumbers down to the 0.20.x era.

One deliberate omission. Entries in v0.22.0's era carry a `### Category: title` line that summarises the release, and the in-app data has no such title. Rather than invent one, v0.22.0 is transcribed as a bare bullet list. It does get the `---` rule its era uses, since that is a formatting convention rather than content. The result is honest about what the source actually contains.

`KNOWN_MISSING_FROM_MARKDOWN` goes to zero. **It is kept at zero length rather than deleted, along with the two tests that read it**, because emptied they assert strictly more than they did while it held names: "opens no NEW gap" becomes an every-version-is-in-both check with no exemptions available, and the ratchet beside it becomes a guard against anyone reintroducing one. Deleting the list would mean deleting both, and the next release that forgot an entry would land unnoticed. Both directions were re-verified by mutation after emptying, along with the `public/CHANGELOG.md` byte-identity guard.

**That closes the backlog across the whole suite.** SPERT AHP had one missing version and closed it in v0.18.16; MyScrumBudget had 21 and reached zero in v0.34.6; SPERT Scheduler had 33 and reached zero in v0.59.6; GanttApp had 17 and was the last. 71 versions in total, none of them ever lost &mdash; users had always seen them in-app &mdash; but none of them written down where the repository keeps its own record.

### Changed
- Backfilled v0.22.0, v13.9, v13.8, v12.6 – v12.0 and v11.3 – v11.1 into `CHANGELOG.md`, converted from the in-app JSX, and re-synced `public/CHANGELOG.md`.
- Emptied `KNOWN_MISSING_FROM_MARKDOWN` in `src/lib/__tests__/changelog-surfaces.test.ts`, keeping the list and both ratchet tests in place, and typed it `string[]` so the empty literal does not infer `never[]`.

## Version 0.27.16 (2026-07-31)
### Changed: backfilled the four plain-text versions missing from this file

Record-keeping only &mdash; no functional, data, or interface changes. The app behaves identically to v0.27.15.

**v3.1 through v3.4 have always rendered in the app and were never written into this file.** They are the four entries in the backlog whose items are plain strings rather than JSX, so they transcribe directly. All four are now in place above v3.0, matching the bare-bullet shape that every other entry of that era uses &mdash; no `###` heading, no `---` rule, one blank line between entries.

Two conversions were needed even for these. This file's headings are ISO dates (`## Version X.Y (YYYY-MM-DD)`) while `changelog-data.tsx` stores `Month D, YYYY`, so the dates are converted rather than copied. And GanttApp's version numbers are **not** monotonic &mdash; the history runs 1.0 → 18.0.0 and then renumbers *down* to the 0.20.x era &mdash; so placement is taken from the data file's array order and asserted against it before writing, never from sorting.

The recorded gap falls from 17 versions to 13. What remains is the harder half: every one of them stores its items as JSX, so backfilling means converting `<strong>`, `<code>` and `<em>` plus a range of HTML entities into markdown. That is a different kind of work and is left to the next release.

**GanttApp is the last repository in the suite still carrying this.** SPERT AHP closed its single missing version in v0.18.16, MyScrumBudget 21 of them in v0.34.6, and SPERT Scheduler 33 in v0.59.6.

### Changed
- Backfilled v3.1, v3.2, v3.3 and v3.4 into `CHANGELOG.md`, transcribed verbatim from the in-app changelog data, and re-synced `public/CHANGELOG.md`.
- Lowered `KNOWN_MISSING_FROM_MARKDOWN` in `src/lib/__tests__/changelog-surfaces.test.ts` from 17 entries to 13, as the ratchet requires, and recorded there that a malformed backfilled heading fails **silently** while a version remains on that list &mdash; the entry sits in the file uncounted and every assertion still passes.
- Corrected that guard's header comment, which claimed 101 in-app and 84 markdown entries; both were off by one, having been written before the release that shipped them.

## Version 0.27.15 (2026-07-30)
### Changed: a release gate, and a changelog test that no longer needs hand-maintenance

Release-process hardening &mdash; no functional, data, or interface changes. The app behaves identically to v0.27.14.

**A test that had to be edited on every release no longer does.** `ChangelogTab.test.tsx` asserted `versionTexts[0]` through `versionTexts[27]` against hardcoded version strings, and its own comment said the list "must be shifted by one on every release". Adding a changelog entry failed the suite until someone renumbered 28 assertions by hand. It is now expressed as the property those assertions were approximating: the component renders exactly one heading per entry, in the data's order. That needs no maintenance and is strictly stronger &mdash; it covers all 101 entries rather than the first 28 and the last one. Verified by making the component silently truncate its list and confirming the new assertion catches it.

This repository was the only one in the suite that proved its newest changelog entry actually renders. That property is preserved &mdash; it just no longer costs a manual edit per release.

**`CHANGELOG.md` is missing 17 versions the app has always rendered.** The in-app changelog carries 101 entries; this file carries 84. The gap is old and predates the gate; backfilling it means transcribing JSX into markdown, which is separate work. Rather than leave it unmeasured, the missing versions are now recorded explicitly and guarded in both directions: no **new** gap can open, and once a version is backfilled it must be removed from the recorded list, so the debt can only shrink. Both directions were verified before being trusted.

**The gate also caught this file's own staleness risk.** `CLAUDE.md` previously sat at version 0.21.1 and "May 5, 2026" while the repository was at 0.27.13 &mdash; thirteen releases stale. It is gitignored, which is exactly why it drifted: the release checklist's consistency `grep` filters gitignored files out, making version drift inside it structurally invisible. The gate reads the file directly and fails if the `Current Version` lines disagree with `package.json`.

### Added
- **`npm run shipgate` &mdash; the release gate.** Verifies that `package.json`, both version fields in `package-lock.json`, `APP_VERSION` and the newest `CHANGELOG.md` entry agree, checks `CLAUDE.md` for a stale version declaration, then runs lint, the tests and a production build. It reports every disagreement in one run rather than stopping at the first.
- **Continuous integration** (`.github/workflows/shipgate.yml`), running the same `npm run shipgate` on every pull request and push to `main`, so the local gate and the automated one cannot drift apart. This is the first CI this repository has ever had &mdash; until now a green check meant Vercel had built a preview, not that the 1,250 tests had run, because nothing ran them.
- **A guard that the three changelog surfaces agree** &mdash; `changelog-data.tsx` (what the app renders), `CHANGELOG.md` (the repository record), and `public/CHANGELOG.md` (served on the deployed site, and read by nothing, so it can rot unnoticed).
- **A guard that `LICENSE` matches the canonical suite licence** &mdash; one SHA-256 of the licence body, normalised for the repository URL on line 4. This repository had the worst drift of the nine before v0.27.14, shipping 48 lines with none of the operative licence.
- **A guard that every static asset linked from source exists in `public/`** &mdash; the Quick Reference Guide PDF, the favicons, and the served changelog.

## Version 0.27.14 (2026-07-29)
### Changed: the license now ships the full GPL and reserves the SPERT&reg; brand

Licensing only &mdash; no functional, data, or interface changes. The app behaves identically to v0.27.13.

**This repository was not shipping the GNU GPL v3.** `LICENSE` was 48 lines: the standard "this program is free software" notice, then `Full license text: https://www.gnu.org/licenses/gpl-3.0.en.html`, then a contact line. The operative licence &mdash; all of Sections 0 through 17, including the conditions on conveying modified source, the patent grant and the warranty disclaimer, together with the entire preamble &mdash; was not in the file at all. GPL v3 Section 4 requires that you "give all recipients a copy of this License along with the Program", and a hyperlink is a weak substitute for that. The file is now the complete 726-line licence: 707 insertions against 29 deletions, the largest of the nine repairs in this suite-wide pass.

**The license also now reserves the brand.** It has always required that the original author attribution be preserved, but it said nothing at all about the brand, which left room to read the GPL's redistribute-and-modify freedom as carrying the *name* along with the code. That was never the intent. A new **Trademark Reservation** clause under GPL v3 &sect;7(e) names "SPERT", "Statistical PERT" and "Estimation Made Easy" as trademarks registered with the USPTO, and "GanttApp" and "MyScrumBudget" as unregistered common-law marks, and grants no right to use any of them &mdash; whether alone, in combination with other words such as "SPERT Suite", or as a logo. A companion **Marking of Modified Versions** clause under GPL v3 &sect;7(c) requires any fork to adopt a name that cannot reasonably be confused with those marks. Between them the two clauses draw the line the licence always meant to draw: the code is free to take, change and redistribute, the author attribution has to travel with it, and the brand stays behind.

Both clauses fall inside the categories GPL v3 Section 7 permits, which matters &mdash; Section 7's closing paragraph lets a recipient strip any additional term falling *outside* that list, as a "further restriction". The section header and its opening sentence now cite Section 7 rather than Section 7(b), because the terms draw on 7(b) for attribution, 7(c) for renaming modified versions and 7(e) for the trademark reservation.

**The additional terms were also an older, weaker wording.** This repository still carried the original numbered `1.`/`2.` form of the attribution and UI-notice terms, predating the lettered `a)`/`b)` rewrite. The older wording omitted two things of substance: the prohibition on removing, obscuring or *replacing* the author attribution with another name, and the requirement that the user-interface notice appear in a visible and accessible location with a link to the original repository where feasible. Both are now present.

Line 1 already read "SPERT&reg; Suite" correctly here, so no brand-name correction was needed &mdash; unlike five of the sibling repositories, which still carried the retired "Statistical PERT&reg; Software Suite" name.

`LICENSE` is now a byte-for-byte copy of the canonical file in the SPERT&reg; Suite landing-page repository, which is its single source of truth, differing only in the project repository URL on line 4. Of the nine suite repositories audited, only MyScrumBudget was an exact copy beforehand.

## Version 0.27.13 (2026-07-29)
### Fixed: member list showed a raw Auth UID

`getProjectMembers` resolved member profiles against `ganttapp_profiles` only. That document is written by `writeUserProfile` in `AuthContext` on **this** app's sign-in, whereas the cross-app invitation Cloud Function resolves an invitee **by** their `spertsuite_profiles` document and then writes only `members.{uid}` &mdash; it never seeds a per-app profile. Anyone who had used another SPERT&reg; app but never signed into GanttApp therefore had no per-app profile, and `ShareDialog` rendered `member.email || member.uid`: a raw 28-character Firebase Auth UID.

The lookup now falls back to `spertsuite_profiles/{uid}` when the per-app document is absent. Both are written with the same payload, and `firestore.rules` already permits `get` on the suite mirror for any authenticated user, so no rules change and no data backfill were needed &mdash; affected members render correctly on next load. Strictly a fallback: the per-app document still wins, and the mirror is not read when it is present.

Guarded by three new cases in `src/shared/storage/__tests__/firestore-sharing.test.ts`; two fail with the fix reverted. Suite-wide defect rather than a GanttApp quirk &mdash; first found in SPERT Story Map v0.49.3.

## Version 0.27.12 (2026-07-25)
### Dependency security: postcss override floor → ^8.5.18

Shipped-side security fix. The `postcss` override floor moves `^8.5.10` → `^8.5.18` (resolving to 8.5.23), clearing GHSA-r28c-9q8g-f849 — PostCSS path traversal in previous-source-map auto-loading (`sourceMappingURL`) leading to arbitrary `.map` file disclosure, high severity, affecting `postcss <=8.5.17`. This was the only advisory reaching the production bundle; `next` was flagged solely for depending on the vulnerable `postcss`, so the single floor bump clears both entries. The caret range already admitted the fixed version — the floor bump documents the security boundary and prevents regression, matching the `protobufjs ^7.6.5` and `sharp ^0.35.0` overrides added in v0.27.9. Note: npm's suggested `audit fix --force` for this advisory proposes `next@9.3.3`, a seven-major downgrade, which is rejected. Shipped-side audit (`npm audit --omit=dev`) returns to 0 vulnerabilities. All 1247 tests pass; production build, lint, and type-check are clean.

## Version 0.27.11 (2026-07-23)
### Maintenance: jsdom 29.0.2 → 29.1.1

Routine dependency update, past the 60-day soak window (jsdom 29.1.1 published 2026-04-30, ~84 days ago). jsdom is the test environment only (vitest `environment: 'jsdom'`) — not in the production bundle. All 1247 tests pass under jsdom 29.1.1; production build, lint, and type-check are clean. No app behavior changes.

## Version 0.27.10 (2026-07-23)
### Dependency security: firebase-tools 15.24.0 + transitive audit-fix sweep

Dev-tooling security cleanup — no shipped-bundle impact. `firebase-tools` bumps 15.22.1 → 15.24.0 (dev-only CLI). A non-force `npm audit fix` sweep then clears the transitive advisories that resolve in range: the critical `tar` and the high-severity `brace-expansion`, `js-yaml`, and `fast-uri`, plus the low `body-parser` — total advisories drop 13 → 8. The 8 that remain are all dev-only with no forward fix: the `firebase-tools` OpenTelemetry / @google-cloud/pubsub / gaxios / uuid / @hono / MCP-SDK cluster (7 moderate; npm's only "fix" is a breaking downgrade to firebase-tools 14.23.0, which we reject) and `esbuild` (1 low; a Windows-only dev-server file read, not applicable on macOS/CI). None are in the production bundle (`npm audit --omit=dev`: 0 vulnerabilities). All 1247 tests pass; production build, lint, and type-check are clean.

## Version 0.27.9 (2026-07-23)
### Dependency security: next 16.2.11 + sharp/protobufjs overrides

Shipped-side security update clearing the production-tree CVE cluster flagged by the SPERT devops dashboard. `next` bumps 16.2.9 → 16.2.11 (high-severity advisory cluster led by GHSA-6gpp-xcg3-4w24; 16.2.11 is the latest fixed patch), with `eslint-config-next` co-bumped to 16.2.11 to stay lockstep. The `protobufjs` override floor moves `^7.6.3` → `^7.6.5`, clearing GHSA-j3f2-48v5-ccww (protobufjs DoS via infinite loop in `.proto` option parsing) on the copy carried by the Firebase SDK. A new `sharp` override pins `^0.35.0` (resolving to 0.35.3), clearing the inherited libvips CVE cluster (GHSA-f88m-g3jw-g9cj) — `next@16.2.11` still declares `sharp: ^0.34.5`, so the framework bump alone does not lift it; sharp is an unused optional dependency here (no `next/image`; Vercel performs image optimization at the platform layer). The flagged `next` advisories are not structurally reachable in this app (Pages Router, no `next/image`, no middleware, no Server Actions); the bump is taken for currency and a clean scan. All 1247 tests pass. Production build, lint, and type-check are clean.

## Version 0.27.8 (2026-07-04)
### Releases tab: chronological date order (Start, Early, Most Likely, Late)

The Most Likely date input moved between Early Finish and Late Finish in the Add/Edit release form, so the fields read chronologically left-to-right and match the chart, where the Most Likely line renders between the early and late boundaries. The form label now spells out *(Optional)* instead of *(Opt.)*. Saved release rows show the same order — Start, Early, Most Likely, Late — with the former "ML:" abbreviation spelled out as "Most Likely:". Position now encodes chronology while the asterisk/label markers continue to encode required vs. optional. No data-model, validation, or chart changes.

## Version 0.27.7 (2026-06-28)
### Standardize the postcss override to a caret range (^8.5.10)

Aligns the `postcss` override with the rest of the SPERT suite: `8.5.10` → `^8.5.10`. This floats the single hoisted copy from `postcss@8.5.10` to `8.5.16`, keeping GHSA-qx2v-qp2m-jg93 (PostCSS XSS via unescaped `</style>`, moderate / CVSS 6.1, `postcss <8.5.10`) closed while allowing future 8.5.x patch uptake. Build, lint, and all tests pass. No app behavior, data-model, or runtime changes.

## Version 0.27.6 (2026-06-25)
### Adopt Node 24 LTS: @types/node 22→24, engines.node 24.x, .nvmrc 24

Moves the project to Node 24 LTS. `@types/node` bumps from 22.19.15 to 24.12.2 (Node 24 LTS type definitions, 83 days soaked); `engines.node` advances from `22.x` to `24.x` and `.nvmrc` from `22` to `24`, matching the Vercel project's Node 24 build/runtime setting. All dependencies support Node 24 (firebase-tools, vitest, and jsdom declare `>=24` explicitly). The type definitions now match the runtime rather than running ahead of it. Build, lint, type-check, and all 1245 tests pass. Next `@types/node` bump: 26.x once Node 26 LTS clears the 60-day soak (~December 2026).

## Version 0.27.5 (2026-06-25)
### jsdom 27.4.0 → 29.0.2

jsdom two-major upgrade (29.0.2, 79 days soaked). Test environment only (vitest `environment: 'jsdom'`) — not in the production bundle. jsdom 29 introduces undici 6.27.0 as a new transitive dependency. All 1245 tests pass under jsdom 29; build, lint, and type-check clean.

## Version 0.27.4 (2026-06-25)
### TypeScript 5.9.3 → 6.0.3

TypeScript major upgrade (6.0.3, 69 days soaked). Dev-time type checker only — SWC compiles the production bundle, so there is no runtime impact. TypeScript 6.0 deprecates the `target: "es5"` compiler option (fully removed in 7.0); the project's intentional es5 target is retained via a new `"ignoreDeprecations": "6.0"` opt-in in tsconfig.json. @typescript-eslint resolves to 8.62.0 (peer `>=4.8.4 <6.1.0`), which admits 6.0.3 — no override needed. Build, lint, type-check, and all 1245 tests pass.

## Version 0.27.3 (2026-06-25)
### react/react-dom 19.2.4 → 19.2.5

React patch update (19.2.5, 77 days past publish — well past the 60-day soak window). react and react-dom move together as an atomic pair; @types/react and @types/react-dom are held at their current versions. No source changes. Production build, lint, type-check, and all 1245 tests pass.

## Version 0.27.2 (2026-06-25)
### Dependency security: next 16.2.9 + vite 7.3.5 + firebase 12.12.1 + firebase-tools 15.22.1

Security-focused dependency update clearing the CVE cluster flagged by the SPERT devops dashboard. next bumps from 16.1.6 to 16.2.9 (high-severity cluster; real fix floor 16.2.6 from GHSA-26hh-7cqf-hhc6; 16.2.9 is latest fixed). The vite override moves from 7.3.2 to 7.3.5, clearing GHSA-v6wh-96g9-6wx3 and GHSA-fx2h-pf6j-xcff (both Windows-only dev-server issues). A postcss override forces deduplication of next's exact-pinned 8.4.31 to the patched 8.5.10. firebase advances to 12.12.1 (65d old, past soak window), clearing the protobufjs critical advisory via transitive float; @grpc/grpc-js high advisories expected to clear via float. firebase-tools advances to 15.22.1 (CVE: GHSA-h67p-54hq-rp68). A protobufjs ^7.6.3 override adds a defensive floor. eslint-config-next co-bumps to 16.2.9. vitest advances to 4.1.5. All 1245 tests pass. Production build, lint, and type-check are clean.

## Version 0.27.1 (2026-06-19)
### Dependency security: vitest 4.1.4 + vite 7.3.2 (transitively pinned via overrides)

Targeted dev-dependency security update closing four CVEs flagged by the SPERT Story Map v0.46.2 audit. vitest and vite are test tooling only — they never ship to production — so there is zero runtime, app-behavior, or user-facing change. All 1245 tests pass on vitest 4.1.4; production build and lint are clean. Node.js stays pinned at v22 LTS.

#### CVEs closed

- **vitest 4.0.18 → 4.1.4** closes GHSA-5xrq-8626-4rwp (Critical) — Vitest UI server arbitrary file read and execute.
- **vite 7.3.1 → 7.3.2** closes GHSA-p9ff-h696-f583 (High) arbitrary file read via the dev-server WebSocket, GHSA-v2wj-q39q-566r (High) `server.fs.deny` bypass via queries, and GHSA-4w7w-66w2-5vf9 (Moderate) path traversal in optimized-deps `.map` handling.

#### Mechanism

- vite is transitive (pulled by vitest and `@vitejs/plugin-react`), not a direct dependency. Bumping vitest to 4.1.4 did not move vite on its own: vitest@4.1.4 declares a wide `^6.0.0 || ^7.0.0 || ^8.0.0` vite range that the locked 7.3.1 already satisfied, and the current vite `latest` dist-tag is 8.x, so normal resolution would never select 7.3.2. vite is therefore pinned to exactly 7.3.2 through a package.json `overrides` entry, which forces the patched build across the whole tree while keeping vite out of `dependencies` and `devDependencies`.

#### Deferred (intentional)

- vite GHSA-fx2h-pf6j-xcff and GHSA-v6wh-96g9-6wx3 remain open. Both are Windows-only and are first fixed in vite 7.3.5, which has not yet cleared the 60-day stability window; the bump is scheduled as a follow-up around 2026-07-31. At that point the `overrides` pin moves from 7.3.2 to 7.3.5 and the remaining vite advisory node clears entirely. The pre-existing `protobufjs` advisories (via firebase, production tree) are unrelated to this update and out of scope.

## Version 0.27.0 (2026-05-25)
### Cloud storage hardening: sign-out cleanup, sentinel guard, I2/I1a eviction, buffered inputs

Nine cloud storage correctness gaps closed across the sign-out chain, the real-time subscription path, and the eight global settings inputs that previously wrote on every keystroke.

#### Critical / High

- **E1/F1/F3:** Externally-revoked sessions (`onAuthStateChanged(null)`) now run the full sign-out cleanup chain instead of leaving the cloud service alive and the previous user's data in memory. The `!firebaseUser` and `!db` branches are split: only true revocation runs cleanup. On cloud sign-out, `ganttAppData` and `ganttAppSnapshots` are cleared from `localStorage`, closing the shared-browser path where a next user's cloud-mode switch could have uploaded the previous user's data into their Firestore account.
- **I1:** Real-time releases data-loss guard now fires only on the first snapshot per project per cloud session. A `Set<string>` sentinel at `AppDataProvider` scope tracks seen projects; mutation outside the `setData` updater for React StrictMode correctness. Legitimate collaborator deletions now propagate.
- **I2:** `permission-denied` on a real-time subscription prunes driver `lastSavedState` and `pendingData` (preventing an infinite save-fail loop), evicts project + releases from `AppDataContext`, and evicts snapshots from `useSnapshots`.
- **A3:** Eight text inputs (Prepared By, five Default Legend Labels, Export Attribution name + identifier) commit on blur, Enter, Escape (reverts), or unmount via the new `useBufferedField` shared hook. Inline chart label editors deferred (per-project collaboration semantics).
- **I1a:** User-switch race guard added to `subscribeToProject`, `loadAppData`, `loadSnapshots`, and `executeSave` (closes the save-side infinite-loop scenario).
- **D1:** Save debounce reduced from 500ms to 200ms.
- **D2:** `pagehide` listener added alongside `beforeunload` for bfcache-aware flushing.

#### Medium

- **J1/J2:** `loading` resets to `true` at the start of each storage load cycle, closing a race where the import fast-path gate (`!appDataLoading`) was sticky-false during invitation-claim reloads.

#### Low

- **K2:** `schemaVersion: 1` included in every Firestore user-settings write; read-side migration hook added.

Tests: 1220 → 1245.

## Version 0.26.1 (2026-05-24)
### About page polish — QRG button label standardized across the SPERT® Suite

Renames the About tab QRG download button from `Download Quick Reference Guide (PDF)` to `Open Quick Reference Guide (PDF)` so the label matches the canonical convention used across the SPERT® Suite (Forecaster, MyScrumBudget, AHP, Story Map, Scheduler). The PDF target is unchanged — `/GanttApp_Quick_Reference_Guide.pdf`, still opens in a new tab.

## Version 0.26.0 (2026-05-21)
### Import hardening + refactor: `useImportState` hook, cloud guard, collision-safe copy, ARIA

A full retrograde pass on Smart Import (v0.24.0). The cloud-mode hydration race that could silently create duplicate projects is closed, the ID-conflict default reverts from contextual "Replace" back to the safer "Skip" per spec pitfall #22, both apply functions become permanently lock-resistant, the state machine is extracted to a dedicated `useImportState()` hook, the copy path becomes collision-safe up to 99 iterations, and the preview UI gains real screen-reader support.

#### Bug fixes

**Cloud mode (CRITICAL) — fast-paths now gated on local storage mode.** Both import fast paths (`ganttapp-project-export` with zero conflicts; full-workspace replace into an empty workspace) now check `storage.mode === 'local'` before firing. Without this gate, the post-sign-in hydration window — where `listAppData()` may briefly return an empty snapshot before Firestore data arrives — let a fast path apply against an apparently-empty workspace, then silently duplicate every project once hydration completed. Cloud mode now always shows the preview, even for conflict-free imports. One extra click; zero data risk. (Spec pitfall #69.)

**Default decisions — ID conflicts default to Skip.** v0.24.0 used a smarter default: ID-conflict + matching names → 'Replace' (round-trip backup case); ID-conflict + different names → 'Skip'. The "matching names" rationale doesn't hold for the user who exported a backup, did three weeks of work, then accidentally imported the old backup — defaulting to 'Replace' would silently lose three weeks of work. All ID conflicts now default to 'Skip' unconditionally per spec pitfall #22. Users who actually want to replace must click 'Replace' explicitly.

**Copy collision (pitfall #84).** Importing the same file twice via 'copy' previously produced two projects both named "Foo (2)" — indistinguishable in the project list. The new copy path iterates suffix `(2)`, `(3)`, `(4)`, …, `(99)` against a `usedNames: Set<string>` of in-batch and existing project names, so the second copy of "Foo" produces "Foo (3)", the third produces "Foo (4)", and so on. Each chosen name is reserved before the next iteration. The suffix length is capped at 5 chars (" (99)") and truncation respects `MAX_NAME_LENGTH`.

#### Reliability

**Apply functions are now lock-resistant.** Both `applyMergeDecisions` and `applyReplaceAll` use `try/finally { applyingRef.current = false; setApplying(false); }`. The `applyingRef` (`useRef(false)`) is a same-tick reentrancy guard: refs are read synchronously at call time, so rapid double-clicks before React commits the `applying` state can't slip a second apply through. A belt-and-suspenders `if (applying) return` UI guard is added to `handleConfirmMerge` and `handleConfirmReplaceAll`. Net effect: the UI cannot be permanently locked by an unexpected throw, and a double-click on Confirm produces at most one import. (Spec pitfalls #27, #53.)

**File-read re-entrancy guard.** A `readerPendingRef` blocks a second `handleImport` invocation while the first reader is still in flight. The `<input type="file">` is also disabled immediately on first pick (`disabled={applying}`), so the visual + ref guards align. Closes a race where rapid picks could start two parsers and apply twice. (Spec pitfall #48.)

#### UX

**Stale banner + stale preview cleared at file-pick entry.** When a new file is picked, `setImportBanner(null)` and `setImportPreview(null)` run before any processing. Previously, an AlertDialog from a prior failed pick (or a preview from an abandoned pick) could render over the new flow until parsing completed. (Spec pitfall #79.)

#### Refactor

**`useImportState()` hook (pitfall #59).** Created at `src/features/projects/hooks/useImportState.ts`. The hook owns all import state (`importPreview`, `importBanner`, `replaceAllPending`, `applying`, `fileInputRef`, `readerPendingRef`, `applyingRef`) and all handlers (`handleImport`, `handleConfirmMerge`, `handleConfirmReplaceAll`, `handleImportCancel`, `onModeChange`, `onDecisionChange`, `openReplaceAllConfirm`, `cancelReplaceAllConfirm`). ProjectsTab becomes a thin shell that consumes the hook and renders the JSX. The import state machine is now isolated, testable via `renderHook`, and ProjectsTab's import-related logic drops from ~270 LOC to ~25 LOC of hook composition + JSX wiring.

**`applyImportDecisions` signature (pitfall #28).** Added `conflicts: ImportConflict[]` as the 5th positional parameter. Callers now compute conflicts once at preview-build time and pass the result through; the function no longer re-runs `detectImportConflicts` internally. Internal naming: `resolvedAction` renamed to `resolvedOutcome` to clarify that the return includes the synthetic `'added'` classification (pitfall #26).

**`normalizeProjectName(name)` shared helper.** Trim, lowercase, NFC normalization extracted from inline call sites in `detectImportConflicts`. Used internally; exported for future consumers.

#### Accessibility — `ImportPreviewSection.tsx`

- Outer container: `role="region"` with `aria-labelledby={headingId}` pointing at the "Review import" heading.
- Heading: programmatic focus on mount via `useEffect` + `useRef`, `tabIndex={-1}` to keep it out of the Tab cycle.
- Escape key dismisses the preview, suppressed while `applying === true` so an in-flight apply isn't cancelled.
- Per-conflict containers: `role="radiogroup"` with `aria-labelledby` pointing at the conflict description (existing→incoming for ID conflicts, just-incoming for name conflicts).
- Action buttons (Confirm Merge / Replace All Data / Cancel): `aria-busy={applying}` so assistive tech announces the apply state.

#### Tests

New `useImportState.test.ts` with 21 `renderHook` cases covering: parse errors, fast paths + cloud guard, preview/decision flow, drift abort, applying-state lifecycle (success + failure paths), same-tick reentrancy guards (split into ref-based + state-based), `readerPendingRef`, decision-state management (Map clone, mode toggle preserves decisions), `handleConfirmReplaceAll` flow + double-click guard, Cancel returns to preview state intact. Plus 4 new collision tests in `export.test.ts` (collision-safe copy iteration). Test count: 1197 → 1220 (+23).

#### SPEC_DEVIATIONS.md — Level 4 deferred items documented

A new `docs/SPEC_DEVIATIONS.md` tracks the gaps between GanttApp's import implementation and the canonical Level 4 spec:
- **SD-1** — React Context closure boundary; concurrent-add not caught (target v0.27.0).
- **SD-2** — `selectedProjectId` non-atomic remap (target: Zustand migration).
- **SD-3** — Copy collision-safe naming. **Resolved in v0.26.0.**
- **SD-4** — Default 'Replace' for ID-same-name conflicts. **Reverted in v0.26.0** per pitfall #22.
- **SD-5** — Coarse-grain abort vs per-decision graceful fallback (target v0.27.0).
- **SD-6** — `cloneProject` not reused in copy path due to owner semantics (future helper extraction).
- **SD-7** — `aria-busy` observability gap on Replace-All path; needs `flushSync` (deferred).

**Note (cloud mode):** The import success banner reflects the in-memory merge result. Firestore commit completes within ~500 ms via the debounced auto-save. Banner counts are optimistic in cloud mode — if a Firestore write later fails, the in-memory result has already been shown. Acceptable trade-off; matches pre-v0.24.0 behavior. (Spec pitfall #51.)

**Modified Files:**
- New: `src/features/projects/hooks/useImportState.ts` (~330 LOC)
- New: `src/features/projects/__tests__/useImportState.test.ts` (21 tests)
- New: `docs/SPEC_DEVIATIONS.md`
- `src/shared/utils/export.ts` — `normalizeProjectName` exported; `applyImportDecisions` signature change (conflicts param); `resolvedAction` → `resolvedOutcome`; collision-safe copy via `usedNames` Set; `COPY_SUFFIX` constant deleted
- `src/shared/utils/__tests__/export.test.ts` — 17 call sites updated; 2 tests migrated; 4 new tests added
- `src/features/projects/ProjectsTab.tsx` — 9 functions + state declarations replaced with single `useImportState()` hook call; JSX prop wiring updated
- `src/features/projects/ImportPreviewSection.tsx` — heading ref + focus-on-mount; Escape key handler; role="region"+aria-labelledby; role="radiogroup" per conflict; aria-busy on action buttons
- `src/features/projects/__tests__/ProjectsTab.test.tsx` — "Smart ID-conflict defaults" test migrated to v0.26.0 contract (all ID conflicts default to 'skip')
- Version + docs: `src/lib/version.ts`, `package.json`, `src/features/changelog/changelog-data.tsx`, `src/features/changelog/__tests__/ChangelogTab.test.tsx`, `CHANGELOG.md`, `public/CHANGELOG.md`

**Verification:**
- TypeScript type-check clean (0 errors)
- Lint clean
- All 1220 tests pass
- Production build succeeds with Turbopack

---

## Version 0.25.0 (2026-05-10)
### UX: Releases tab right-side controls upgraded to the shared icon family

The per-release **Edit** and **Duplicate** text buttons on the Releases tab are replaced with the same icon button components used on the Projects tab — `PencilIconButton` (blue) and `CloneIconButton` (violet) — and the order is now **Edit, Duplicate (Clone), Delete**, matching the Projects tab. The existing `TrashIconButton` for Delete (already an icon since v17.1) stays put. A thin vertical divider sits to the left of the trio, separating the **Show** checkbox + **Status** dropdown (settings) from the icon actions.

**Why:** Visual consistency with the Projects tab. Once a user has seen the icons on Projects they immediately know what they do on Releases — the text buttons were redundant explanations after the first encounter. Tighter row, less visual noise, more horizontal space for the release name + dates.

**`PencilIconButton.active` prop (new).** The old Edit text button had a strong "this row is being edited" cue (solid blue background, white text, blue border) that stayed visible while the inline edit form was open. To preserve this affordance under the new icon, `PencilIconButton` gains an optional `active?: boolean` prop. When `true`, the button renders its hover state permanently (blue icon + blue tint background + blue ring) — the cue holds even when the cursor moves away. `disabled` overrides `active` (no visual on disabled buttons). Added by extending `isHoverActive` from `hover && !disabled` to `(hover || active) && !disabled`. Backwards-compatible: prop defaults to `false`, so all existing call sites (Projects tab edit pencil) are unchanged.

**Divider scope (Option A, agreed before coding).** On Projects, the divider separates a fixed-width share slot from the icons. On Releases there is no equivalent owner-only slot, so the divider sits directly to the left of the Edit icon and reads as **"settings | actions"** — separating Show + Status from the icon trio. No empty slot, no dead space. The divider markup matches Projects exactly: `1px × 20px`, `colors.border`, `margin: 0 4px`, `flexShrink: 0`, inside an inner flex container with `gap: '2px'` for tight icon spacing.

**Modified Files:**
- `src/shared/components/PencilIconButton.tsx` — new optional `active` prop; header bump to v0.25.0
- `src/shared/components/__tests__/PencilIconButton.test.tsx` — +2 tests for `active` (renders hover state at rest; disabled overrides active)
- `src/features/releases/ReleasesTab.tsx` — import `PencilIconButton` + `CloneIconButton`; replace Duplicate/Edit text buttons with icon buttons in Edit / Clone / Delete order; insert divider; wrap divider + 3 icons in inner flex `gap: '2px'`
- `src/features/releases/__tests__/ReleasesTab.test.tsx` — `getByText('Edit')` → `getByLabelText('Edit release')` (2 occurrences)
- Version + docs: `src/lib/version.ts`, `package.json`, `src/features/changelog/changelog-data.tsx`, `src/features/changelog/__tests__/ChangelogTab.test.tsx`, `CHANGELOG.md`, `public/CHANGELOG.md`, `ARCHITECTURE.md`

**Verification:**
- TypeScript type-check clean
- Lint clean
- All existing tests pass + 2 new (1195 → 1197 expected)
- Manual: hover any release row icon — Edit/Clone/Delete now render the same colored-tint background + matching colored ring as on Projects; click Edit → inline edit form opens AND the pencil stays blue (active state holds); click Cancel → pencil returns to gray

---

## Version 0.24.0 (2026-05-10)
### Smart Import with Per-Project Conflict Resolution

Replaces the prior binary import UX (replace-all confirmation OR additive merge-with-skip) with a per-project conflict resolution preview. The user picks a file, sees a full inline preview between the toolbar and the project list, makes per-project `skip` / `copy` / `replace` decisions on any conflicts, then confirms or cancels. The previous flow silently skipped any project whose ID matched an existing one — a surprise when round-tripping a backup with renames or hitting coincidental name collisions. The new flow surfaces every conflict and gives the user control.

**New utility surface in `src/shared/utils/export.ts`:**
- `ImportConflict` — `{ type: 'id' | 'name', incomingProject, existingProject }`. Emitted per conflicting incoming project.
- `ConflictAction` — `'skip' | 'copy' | 'replace'`.
- `ImportDecisionResult` — `{ added, skipped, copied, replaced, replacedIdMap }`.
- `detectImportConflicts(incoming, existing)` — first-insert-wins on name-map collisions preserves first-match semantics when two existing projects share a lowercased-trimmed name.
- `conflictsEqual(a, b)` — multiset equality on `(incomingId, type, existingId)` tuples; used by both stale-data guards.
- `applyImportDecisions(existing, incoming, existingSnapshots, decisions, idGenerator?)` — the replacement for `mergeImportedProjects`. Self-contained: recomputes conflicts internally so the caller does not pass them. Supports an optional deterministic `idGenerator` (defaults to `generateId`) for testability.

**Three-pass slot-preserving algorithm in `applyImportDecisions`:**
1. Pre-computation — iterate `incoming.appData.projects` in array order; build a `Map<existingSlotId, winningIncomingProject>`. **First-wins is determined by array order, not `decisions` Map insertion order.** Later replaces targeting a claimed slot are downgraded to `'skip'` and counted.
2. Slot substitution — iterate `existing.projects` in order; substitute incoming projects in place, copying `existingProject.owner` (or leaving undefined; never fabricated). Existing index is preserved, which avoids `executeFirestoreSave`'s `prevIndex !== index` reorder detection triggering spurious cloud writes.
3. Append — `'copy'` results, then `'added'` non-conflicting, both in incoming array order. New projects always land at the bottom of the workspace.

**Per-decision behavior:**
- `'skip'` (and the missing-key fallback for any conflict not in `decisions`) — omits the project, all its releases, and all its snapshots.
- `'copy'` — generates a new project ID via `idGenerator()`; truncates the name to `MAX_NAME_LENGTH - COPY_SUFFIX.length` and appends `COPY_SUFFIX = ' (2)'`. Releases get fresh IDs and the new `projectId`. Snapshots get a fresh `snapshot.id` and a new top-level `snapshot.projectId`; the embedded `snapshot.releases[]` array is left **entirely untouched** — it is a frozen historical record, and its embedded `projectId` values stay at the original (pre-copy) project ID. Confirmed safe: only `useEffectiveChartProps.ts` consumes `snapshot.releases` and only as a frozen render input — never joined against live `Project.id`. Owner is never set on copies.
- `'replace'` — slot-preserving; copies `existingProject.owner` onto the incoming record. ID conflicts produce no `replacedIdMap` entry (existing.id === incoming.id, no remap needed). Name conflicts produce `replacedIdMap.set(existingId, incomingId)` so the call site can rebind selection.

**Naming and cap divergences from `cloneProject` (intentional, documented inline):**
- `cloneProject` uses `" - Copy (1)"`, `" - Copy (2)"`, ..., `" - Copy (99)"`. Import-copy is unconditional `" (2)"` — accepts duplicate `"Foo (2)"` names silently.
- `cloneProject` enforces `MAX_SNAPSHOTS_TOTAL` and drops snapshots with an alert. `applyImportDecisions` bypasses the cap, consistent with the existing replace-all import path. Import is a bulk restore operation; the cap is intentionally bypassed.
- Snapshot dedup by ID applies only on the `'added'` path. `'replace'` does full slot substitution; no dedup needed.

**Workflow state machine in `ProjectsTab.tsx`:**
Three permitted state transitions, the only ways to move the import UI between states:
- `showPreview(state)` — clears banner, replaceAllPending, applying; sets preview.
- `showBanner(banner)` — clears preview, replaceAllPending, applying, file-input ref; shows banner.
- `clearImportFlow()` — clears preview and replaceAllPending; resets applying defensively (Cancel is disabled during apply, but the reset guarantees correctness if that disable is ever bypassed). Does NOT touch banner — preview and banner are mutually exclusive.

Banner dismiss is the only path that uses the raw setter directly, since dismissing a banner is not a flow transition.

**Two fast paths in `handleImport`:**
1. `ganttapp-project-export` with **zero conflicts** → applies immediately via `applyMergeDecisions`, no preview, success banner.
2. **Empty workspace** + replace-all-shape file (`ganttapp-all-projects` or `legacy`) AND `!appDataLoading` → applies via `applyReplaceAll`, no preview, no modal, success banner. The `!appDataLoading` gate prevents silent Replace-All against a workspace that is still loading.

All other imports show the inline preview between toolbar and project list (matching the v0.22.1 `InvitationSection` placement convention).

**Initial mode rationale per `_exportType`:**
- `ganttapp-project-export` → `'merge'` (single-project export has never had a replace-all path).
- `ganttapp-all-projects` → `'merge'` — intentionally new format introduced in v19.0; no established user habit to preserve; safe default; user can switch to Replace-All in one click.
- `legacy` → `'replace-all'` — every legacy file hits Replace-All today; defaulting to Merge would silently drop data for round-trip backup users who expect replacement.

**Smarter ID-conflict defaults** (populated synchronously inside `showPreview`, not via `useEffect`):
- `type: 'id'` AND lowercased-trimmed names match → `'replace'`. The dominant round-trip backup case: re-importing your own export. Eliminates the prior footgun where every round-tripped project was silently skipped.
- `type: 'id'` AND names differ → `'skip'`. Records have diverged (renamed locally or in the file); preserve the existing version.
- `type: 'name'` → `'copy'`. Coincidental name collision; keep both.

A `// TODO(v0.25.x)` flags adding a "select all → replace" affordance for the diverged-names case so round-trip users with renamed projects can replace in bulk.

**Dual stale-data guards:**
1. **Pre-async early-exit** in `handleConfirmMerge` — recomputes `detectImportConflicts(imported, data)` and compares against `importPreview.conflicts` via `conflictsEqual`. Catches the common non-cloud case cheaply, before any `await`.
2. **Authoritative post-`loadSnapshots` check** inside `applyMergeDecisions` — re-runs `detectImportConflicts` after the `await`, since that's where a real-time `onSnapshot` from cloud mode can fire and mutate `data`. `originalConflicts` is captured **before** `setApplying(true)` so the closure does not depend on stale `importPreview` state.

Both guards abort with the same banner text: `'The workspace changed while the preview was open. Please review your import again.'`. Fast Path 1 (no preview) gets a genericized variant: `'The workspace changed during import. Please try again.'`.

**Apply-state safety:**
- Confirm, Replace-All, Cancel, AND the mode selector are all `disabled` when `applying === true` inside `ImportPreviewSection`.
- Toolbar Import `<input type="file">` has `disabled={applying}`. Toolbar Import `<label>` has `aria-disabled={applying}` plus visual dimming. Both are required — `pointer-events: none` on the label is insufficient because keyboard activation can still fire the input.
- The Replace-All `ConfirmDialog` is gated on `replaceAllPending && importPreview !== null`, so it can never render without an active preview. On confirm, `imported` is captured before state mutation; `setReplaceAllPending(false)` runs synchronously so the modal disappears before the `await applyReplaceAll(imported)` begins.

**Preview UI per file type:**
- Green-tinted block lists non-conflicting projects with release counts and the line: *"New projects will be added at the bottom of your project list."*
- Amber-tinted block per conflict:
  - `type: 'id'` shows `Existing: "{name}" → Incoming: "{name}"` side-by-side, allowing the user to spot renames since export.
  - `type: 'name'` shows the incoming project name and the label `"Already exists — same name, different origin"`.
  - Three radio buttons with the labels: *"Keep existing, ignore imported"*, *"Add as a copy"*, *"Replace existing with imported"*.
- For `ganttapp-all-projects` and `legacy` files, a mode selector toggles between Merge and Replace All. Merge mode includes the hint: *"Workspace settings (colors, attribution) are not imported in Merge mode. Switch to Replace All to restore them."* Replace mode hides (not disables) the per-project conflict UI. Mode toggle does not reset per-project decisions.

**Banners:**
- Success banner uses `role="status"`, green tint, explicit Dismiss button, no auto-fade.
- Error banner uses `role="alert"`, red tint, explicit Dismiss button, no auto-fade.
- Error text is sanitized via `sanitizeFirebaseError` in catch paths. Specific strings: `'Invalid file format'` (parse failure), `'Error importing file'` (read failure).

**Radio id namespacing:** group `name="${idPrefix}-conflict-${incomingProject.id}"`; each radio `id="${idPrefix}-conflict-${incomingProject.id}-${action}"`; each `<label>` has matching `htmlFor`. `idPrefix` is derived from the parent `useId()` (`${baseFieldId}-import`). Tests verify pairing (shared `name` within group; `htmlFor`/`id` match) rather than exact `useId()` values, since `useId()` returns opaque strings like `:r5:`.

**Removed:**
- `mergeImportedProjects` from `export.ts` and its 9-test describe block.
- `applyImport`, `applyMergeImport`, `importConfirm`, `importMergeConfirm` from `ProjectsTab.tsx`.
- All `alert()` calls in the import flow (replaced by banners).

**Exports:**
- `MAX_NAME_LENGTH = 100` is now exported from `validation.ts` (was private). It is the generic max-name length used by `sanitizeString` as a default — applies to project names, release names, attribution, etc., not just projects. Consumed in `applyImportDecisions` to compute the truncation length.

**Modified Files:**
- `src/shared/utils/validation.ts` — export `MAX_NAME_LENGTH`
- `src/shared/utils/export.ts` — new types + `detectImportConflicts` + `conflictsEqual` + `applyImportDecisions`; `mergeImportedProjects` retired
- `src/features/projects/ImportPreviewSection.tsx` — new file (~270 LOC)
- `src/features/projects/ProjectsTab.tsx` — full import-flow rewrite as state machine; toolbar Import button gains apply-state disable
- `src/shared/utils/__tests__/export.test.ts` — `mergeImportedProjects` block removed; new tests for `detectImportConflicts` (6), `conflictsEqual` (6), `applyImportDecisions` (15)
- `src/features/projects/__tests__/ImportPreviewSection.test.tsx` — new file (14 tests)
- `src/features/projects/__tests__/ProjectsTab.test.tsx` — old `import warning dialog` and `import routing by _exportType` blocks replaced with new Smart Import flow tests (10 tests across Fast Paths, preview rendering, modal gate, confirm/cancel, smart defaults, Replace-All reset, invalid file)
- Version + docs: `src/lib/version.ts`, `package.json`, `src/features/changelog/changelog-data.tsx`, `CHANGELOG.md`, `ARCHITECTURE.md`

**Verification:**
- TypeScript type-check clean
- Lint clean
- All tests pass: 1195 total (was 1161 before v0.24.0; net +34)
- Manual: empty workspace + ganttapp-all-projects → applies immediately with banner; non-empty + project-export with no conflicts → applies immediately; mixed conflicts → preview between toolbar and list, defaults populated correctly, decisions togglable; Merge mode shows settings hint; Replace mode hides conflict list; Replace All Data → ConfirmDialog modal → confirm applies; pick new file mid-modal → modal dismissed; Cancel clears preview and file input; during apply, Import button + label dim and disabled

---

## Version 0.23.1 (2026-05-10)
### UX: matching colored hover ring on Trash / Pencil / Export / Clone icon buttons

Visual-consistency patch on top of v0.23.0. The new `ShareIconButton` introduced the soft colored ring pattern (cyan `box-shadow: 0 0 0 1.5px rgba(6,182,212,0.5)` on hover/focus) and the four pre-existing per-tile icon buttons looked subdued by comparison — only their tinted background appeared on hover, no ring. This release adds the matching ring to each of them, in their own brand color:

- **TrashIconButton** — red ring `rgba(239, 68, 68, 0.5)`
- **PencilIconButton** — blue ring `rgba(0, 112, 243, 0.5)`
- **ExportIconButton** — green ring `rgba(16, 185, 129, 0.5)`
- **CloneIconButton** — violet ring `rgba(139, 92, 246, 0.5)`

Each transition string was extended from `'background 0.12s ease'` to `'background 0.12s ease, box-shadow 0.12s ease'` so the ring fades in alongside the background tint rather than snapping in. The icon stroke color, hover background, and disabled handling are unchanged from v0.23.0. Header version annotations bumped to `v0.23.1`.

**Modified Files:**
- `src/shared/components/TrashIconButton.tsx` — `boxShadow` + transition addition; header bump
- `src/shared/components/PencilIconButton.tsx` — same
- `src/shared/components/ExportIconButton.tsx` — same
- `src/shared/components/CloneIconButton.tsx` — same
- Version + docs: `src/lib/version.ts`, `package.json`, `src/features/changelog/changelog-data.tsx`, `src/features/changelog/__tests__/ChangelogTab.test.tsx`, `CHANGELOG.md`, `public/CHANGELOG.md`

**Verification:**
- TypeScript type-check clean
- Lint clean
- All existing tests pass (1161 baseline preserved)
- Manual: hover any per-tile icon — Share/Export/Edit/Clone/Delete now all render the same colored-tint background + matching colored ring, transitions in sync

---

## Version 0.23.0 (2026-05-10)
### UX: ShareIconButton + clickable project tile + 6-dot drag handle + 18×18 icon resize

This release introduces a borderless `ShareIconButton`, makes the project tile's middle region a clickable button (replacing the "View Releases" text button), upgrades the drag handle from 3 dots to a 6-dot 2×3 grid (matching the SPERT Suite convention), restructures the per-tile icon row to keep right-side icons pixel-aligned across owner/non-owner tiles, and shrinks every per-tile icon button from 20×20 to 18×18.

**ShareIconButton (new).** Models exactly on the v17.1 / v19.0 grayscale-at-rest icon-button pattern (`PencilIconButton`, `TrashIconButton`, `ExportIconButton`, `CloneIconButton`). Borderless, transparent background at rest, gray icon (`#9ca3af`); on hover/focus the icon turns cyan (`#06b6d4`), the background tints cyan (`#ecfeff` light / `rgba(6,182,212,0.15)` dark), and a soft cyan ring (`0 0 0 1.5px rgba(6,182,212,0.5)`) appears via `box-shadow`. Transition `background 0.12s ease, box-shadow 0.12s ease`. Glyph is a user-plus (person silhouette + crosshair plus sign).

**Clickable project tile.** The middle region of every project tile (project name + release-count + finish-date metadata) is now its own `<button>` that navigates to the Releases tab on click. While the cursor is over the clickable middle region, the **entire tile** tints faint teal (`#f0fdfa` light / `rgba(20,184,166,0.10)` dark — matched to the SPERT brand teal `#14b8a6`) — drag handle, share slot, divider, and icon buttons all included — so the affordance reads at a glance even though the icons themselves are not part of the click target. Move off the middle region (onto an icon, the handle, or the surrounding padding) and the tile returns to grayscale. Focus mirrors the same state for keyboard users. The button sits as a flex-1 sibling between the drag handle and the icon group, so click events on the icons cannot bubble into the tile click — no `stopPropagation` plumbing required. `aria-label="Open releases for {project.name}"` gives screen readers a clear action name. The "View Releases" text button has been deleted; the action lives entirely in the tile gesture now. Outer-tile `draggable={true}` + drag handlers preserved verbatim.

**6-dot drag handle.** `DragHandle` is now a 2×3 grid of 6 dots instead of a 3-dot vertical column. Matches the SPERT Suite (Story Map, Forecaster, CFD, AHP) convention. Component is a CSS grid with `gridTemplateColumns: 'repeat(2, 4px)'` and `gridTemplateRows: 'repeat(3, 4px)'`; `cursor: grab` retained.

**Drag source restricted to handle.** `draggable={true}` and the `onDragStart` / `onDragEnd` handlers moved off the outer tile and onto a wrapper around the 6-dot handle. The outer tile keeps `onDragOver` so it remains a valid drop target — you can still drop anywhere on a tile to reorder, but you can only *initiate* a drag from the handle. `setDragImage(tile, 12, height/2)` is called in `onDragStart` so the drag ghost shows the whole tile rather than just the tiny handle. Cursor map across the tile is now: `grab` only on the 6 dots → `default` on the surrounding padding → `pointer` on the clickable middle → `default` between divider and icons → `pointer` on each icon button. The wrapper carries `aria-label="Drag to reorder project"` for screen readers.

**ProjectsTab icon-row restructure.** The icon area on each project tile is now two sub-groups separated by a thin vertical divider (`1px × 20px`, `colors.border`). The left slot is a fixed-footprint container (`width: calc(18px + 0.7rem)`, `height: calc(18px + 0.7rem)`, `flexShrink: 0`) that renders `<ShareIconButton>` only when `isCloudMode && user && project.owner === user.uid`. When the gate is false the slot stays the same width but is empty, so the right group (Export, Edit, Clone, Delete) keeps the same x-position on every tile regardless of ownership or storage mode.

**18×18 icon resize.** All five icon buttons (`ShareIconButton`, `ExportIconButton`, `PencilIconButton`, `CloneIconButton`, `TrashIconButton`) now ship with `width="18" height="18"` on the `<svg>` element. `viewBox="0 0 24 24"` is unchanged in every case — stroke widths scale, not crop. Header version annotations bumped to `v0.23.0` on the four pre-existing files.

**Modified Files:**
- `src/shared/components/ShareIconButton.tsx` — NEW
- `src/shared/components/DragHandle.tsx` — 3 dots → 6 dots (2×3 grid); header bump
- `src/shared/components/__tests__/DragHandle.test.tsx` — assertion 3 → 6 dots
- `src/shared/components/TrashIconButton.tsx` — 20→18 + header bump
- `src/shared/components/PencilIconButton.tsx` — 20→18 + header bump
- `src/shared/components/ExportIconButton.tsx` — 20→18 + header bump
- `src/shared/components/CloneIconButton.tsx` — 20→18 + header bump
- `src/features/projects/ProjectsTab.tsx` — import `ShareIconButton`, replace text Share button with fixed-width share slot + divider + icon group; replace "View Releases" text button with clickable middle-region `<button>` (teal hover); `tileHoverId` state added
- `src/features/projects/__tests__/ProjectsTab.test.tsx` — navigation test retargeted to `aria-label="Open releases for Alpha"` (was: text "View Releases")
- Version + docs: `src/lib/version.ts`, `package.json`, `src/features/changelog/changelog-data.tsx`, `src/features/changelog/__tests__/ChangelogTab.test.tsx`, `CHANGELOG.md`, `public/CHANGELOG.md`

**Verification:**
- TypeScript type-check clean
- Lint clean
- All existing tests pass (1161 baseline preserved)
- Production build succeeds with Turbopack
- Manual: per-tile right-side icons stay pixel-aligned across local and cloud modes; ShareIconButton hover renders cyan icon + cyan tint + cyan ring together; project tile middle hovers teal and opens Releases tab on click; 6-dot handle visible to the left of the project name; ShareDialog opens unchanged on share-icon click

---

## Version 0.22.2 (2026-05-09)
### Security: app-side companion to the v0.22.2 Firestore rules audit (S1, S2, S3, S4, S5, S6, S7, S9)

This is the GanttApp client-side companion to the suite-wide `firestore.rules` deploy. No user-visible behavior changes; the entire release is defense-in-depth and identity-leak cleanup. Findings ID prefix `S` is from the v0.22.2 GanttApp security audit; rules-side changes (S1 rule layer, S2, S4) ship in `spert-landing-page` and deploy via Firebase Console / `firebase deploy --only firestore:rules`.

**S1 / S8 (HIGH) — legacy `shareProject()` deleted.** The pre-flag-on single-email Share path performed an unbounded `getDocs(collection('ganttapp_profiles'))` scan to resolve email→uid client-side. Combined with the prior `allow read: if isAuth()` rule on `ganttapp_profiles`, this permitted bulk profile enumeration by any authenticated SPERT user. Bulk invitations via the `sendInvitationEmail` Cloud Function are now the only email→share path. Companion rules tighten `ganttapp_profiles` to `get` + `limit(1)`-constrained `list`. Removals: `shareProject()` in `firestore-sharing.ts`, the corresponding method on `CloudGanttStorageService`, the `INVITATIONS_ENABLED === false` legacy panel in `ShareDialog`, the parent's `email`/`role`/`handleShare` legacy state, the `shareProject` describe blocks in `firestore-sharing.test.ts` and `firestore-gantt-storage-service.test.ts`, and the dead `FirestoreDriver` class + its test (V11).

**S2 (M5) — `ganttapp_projects` create rule binds `owner`.** Companion rules-only change. App code already wrote `owner: uid` on create; the rule layer now requires it (`request.resource.data.owner == request.auth.uid`), matching Story Map v0.29.2 / Forecaster / CFD / AHP.

**S3 Option A — `confirmKeepLocalCopy` strips cloud `owner` UID.** When a user retains their cloud projects locally on cloud→local switch, each project's `Project.owner` Firebase UID was previously persisted to `localStorage`. Subsequent browser users could read it after sign-out, cross-referencing identity across SPERT apps. Now stripped before `localService.saveAppData(...)` via destructure-and-spread. Round-trip preserved: re-upload via `projectToFirestoreMeta` re-binds `owner` from the current authenticated user.

**S4 (M4) — `ganttapp_projects` + releases + snapshots field allowlists.** Companion rules-only change. Three helper functions (`ganttAppProjectFields`, `ganttAppReleaseFields`, `ganttAppSnapshotFields`) match the converters in `firestore-converters.ts`. `keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update. Closes the gap where any owner/editor could write arbitrary unknown fields.

**S5 — `Project.owner` UID stripped from JSON exports.** New `stripCloudIdentity()` helper in `export.ts` applied at all four export entry points (`exportData`, `exportAllProjects`, `exportSingleProject`, `exportSelectedProjects`). The cloud user's Firebase UID is no longer present in exported JSON files, where it could be cross-referenced if files are shared. The deliberate `_exportedBy` user attribution and `_storageRef` provenance metadata remain — only the per-project `Project.owner` field is stripped.

**S6 — `claimPendingInvitations` failure log no longer includes UID.** `console.error` in `AuthContext.tsx` previously logged `firebaseUser.uid` alongside the error code. Devtools / screenshares would otherwise expose the user's Firebase identity. Server-side Cloud Function logs include the authenticated UID via the request context, so triage doesn't lose anything.

**S7 — bare `AuthContext.signOut` deleted.** The exposed-but-unused `signOut` callback on the auth context value called `firebaseSignOut(auth)` directly, bypassing `performSignOutWithCleanup` (no cancelPendingSaves, no runAppDataReset, no storage swap, no localStorage cleanup). Verified zero live consumers via grep before deletion. All sign-out paths must now route through `StorageContext.performSignOutWithCleanup` — there is no longer an alternative.

**S9 — `subscribeToProject` permission-denied unsubscribe.** When a project owner removes a user mid-session, the user's `onSnapshot` listener fires a permission-denied error. Previously the listener kept retrying and remained in `this.unsubscribers`, occupying a slot. Now the error callback explicitly calls `unsubscribe()` and removes the entry on `permission-denied` only. Other error codes (`unavailable`, `deadline-exceeded`) remain transient and are left to the SDK's retry loop.

**Modified Files:**
- `src/shared/storage/firestore-sharing.ts` — deleted `shareProject()`; removed `setDoc` import
- `src/shared/storage/firestore-gantt-storage-service.ts` — removed `shareProject` from interface + class; hardened `subscribeToProject` error handler (S9)
- `src/shared/storage/index.ts` — removed `FirestoreDriver` and `shareProject` exports
- `src/shared/storage/firestore-driver.ts` — DELETED (dead code, V11)
- `src/shared/storage/__tests__/firestore-driver.test.ts` — DELETED
- `src/shared/storage/__tests__/firestore-sharing.test.ts` — removed `shareProject` describe block
- `src/shared/storage/__tests__/firestore-gantt-storage-service.test.ts` — removed `shareProject` describe block
- `src/features/projects/ShareDialog.tsx` — removed legacy single-email panel and the `INVITATIONS_ENABLED === false` branch; cleaned up parent state and unused imports
- `src/features/projects/__tests__/ShareDialog.test.tsx` — removed `shareProject` from mock factory
- `src/context/AuthContext.tsx` — deleted bare `signOut` from context (S7); removed UID from claim-failure log (S6)
- `src/context/__tests__/AuthContext.test.tsx` — removed `signOut` test
- `src/context/StorageContext.tsx` — strip `owner` UID in `confirmKeepLocalCopy` (S3 Option A)
- `src/shared/utils/export.ts` — added `stripCloudIdentity()` helper applied at four export entry points (S5)
- Version + docs: `src/lib/version.ts`, `package.json`, `src/features/changelog/changelog-data.tsx`, `src/features/changelog/__tests__/ChangelogTab.test.tsx`, `CHANGELOG.md`, `public/CHANGELOG.md`

**Verification:**
- TypeScript type-check clean
- Lint clean
- All existing tests pass (1175 baseline → reduced by deleted shareProject + FirestoreDriver tests; final count established at PR merge)
- Production build succeeds with Turbopack

---

## Version 0.22.1 (2026-05-09)
### Refactor: in-file InvitationSection extraction + small dedupe sweep + sanitization hardening

This is a focused patch release: one in-file decomposition, two small DRY extractions, five small bug/safety fixes, and two type-declaration version bumps. No behavioral changes for end users.

**ShareDialog.tsx — InvitationSection extracted in-file (Story Map v0.29.1 pattern).** The bulk-invitation flow (textarea + role select + send button + invalid-tokens chip + send-result chip + pending-invitations list + revoke confirm modal) is now defined as `InvitationSection` in the same file beneath the existing member-management code. Parent (`ShareDialog`) retains: `OwnerStatus` enum, `members` state, the members-loading `useEffect`, the legacy single-email panel JSX, the remove-member `ConfirmDialog`, and the shared error path for legacy share + remove-member operations. `InvitationSection` owns its own bulk-flow state — `bulkEmail`, `role`, `bulkSending`, `sendResult`, `bulkInvalidEmails`, `pendingInvites`, `pendingLoading`, `actionBusy`, `revokeConfirmToken`, plus a localized `inviteError` so a stale bulk-send error can't leak into the member-removal UX. Members refresh after a successful send is handled via the new `onMembersUpdate` prop, and the existing `Promise.allSettled` post-send refresh + per-resource console.warn (LESSONS-LEARNED §64) is preserved verbatim. The legacy single-email panel is deliberately NOT extracted — it is marked for deletion when `INVITATIONS_ENABLED` becomes permanent, and creating a file destined for deletion would be churn for no benefit.

**`triggerJsonDownload(payload, filename)` extracted in `export.ts`.** The four export entry points (`exportData`, `exportAllProjects`, `exportSingleProject`, `exportSelectedProjects`) each contained an identical 9-line `Blob` → `URL.createObjectURL` → `<a download>` → `URL.revokeObjectURL` block. Centralized in a single private helper at the top of the file. Single point of change for download UX (e.g., a future progress toast). No behavioral change.

**`listMemberProjects()` extracted in `FirestoreGanttStorageServiceImpl`.** The "constrained `where('members.${uid}', 'in', [...])` query + client-side defense-in-depth membership filter" preamble was duplicated across `loadAppData`, `loadSnapshots`, and `saveSnapshots` (all three carrying the v0.21.0 docstring rationale). Now a single private method; the docstring lives there. No behavioral change.

**Fix — `useInvitationLanding` cloud auto-flip rejection.** Previously `void switchMode('cloud').catch(() => {})` silently swallowed any flip failure, leaving the banner stuck in `pre_auth` indefinitely with no console signal. Now logs a `[useInvitationLanding] cloud auto-flip failed:` warning, consumes `SESSION_KEY` (symmetric with `dismiss()` and Effect 4's grace-timer path), then transitions the banner back to `idle`. Recovery is automatic on transient Firestore errors.

**Fix — `shareProject` `meta.members` null guard.** `meta.members[uid]` was accessed without first verifying `meta.members` exists. A malformed project document (missing the `members` field) would throw an unhandled `TypeError` instead of the friendly "Only the project owner can share projects." error. Now guards with `if (!meta.members || meta.members[uid] !== 'owner')`. Same friendly error message; no behavioral change for healthy documents.

**Fix — Firestore-input sanitization in `firestore-converters.ts`.** `userSettingsToAppData` (settings load path) and `firestoreSnapshotToFlat` (snapshot read path) previously cast `chartColors` and `chartDisplaySettings` from Firestore directly to their typed interfaces without sanitization. Now route both through the existing `sanitizeChartColors` / `sanitizeDisplaySettings` helpers from `validation.ts` — defense-in-depth against future Firestore schema drift, manually edited documents, or third-party tools writing to the same collections. Both helpers already returned defaults on malformed input; no new utility code.

**Refactor — `migrateReleaseStatus` signature.** Accepts `{ status?: unknown; completed?: unknown }` directly instead of `Record<string, unknown>`. Eliminates the two `data as unknown as Record<string, unknown>` double casts at the call sites in `firestore-converters.ts` (`firestoreReleasesToFlat` and `firestoreSnapshotToFlat`). Pure type-signature change; runtime behavior unchanged.

**Deps — type-only bumps.** `@types/react` `^19` → `^19.2.14` (released 2026-02-11); `@types/react-dom` `^19` → `^19.2.3` (released 2025-11-12). Both pre-60-day window. All other dependency updates (firebase, next, react, vitest, eslint-config-next, etc.) released within the 60-day window per repo policy and are intentionally held for v0.22.2+.

**Modified Files:**
- `src/features/projects/ShareDialog.tsx` — defined `InvitationSection` in-file; moved bulk-flow state, listPendingInvites useEffect, bulk handlers, and revoke ConfirmDialog into it; replaced flag-on render branch
- `src/shared/utils/export.ts` — added `triggerJsonDownload` helper; deduped 4 download blocks
- `src/shared/utils/validation.ts` — `migrateReleaseStatus` signature change
- `src/shared/utils/firestore-converters.ts` — applied sanitizers at 3 cast sites; dropped 2 double casts
- `src/shared/storage/firestore-gantt-storage-service.ts` — added `listMemberProjects()` private helper; deduped 3 preambles; added `QueryDocumentSnapshot` to firestore-type imports
- `src/shared/storage/firestore-sharing.ts` — added `meta.members` null guard in `shareProject`
- `src/shared/hooks/useInvitationLanding.ts` — replaced silent catch with logged-rejection + idle reset path (consumes `SESSION_KEY` first)
- `src/shared/storage/__tests__/firestore-sharing.test.ts` — +1 test for `members === undefined` guard
- `src/shared/hooks/__tests__/useInvitationLanding.test.ts` — new test file, +1 test for cloud auto-flip rejection branch
- Version + docs: `src/lib/version.ts`, `package.json` (with type-decl bumps), `src/features/changelog/changelog-data.tsx`, `src/features/changelog/__tests__/ChangelogTab.test.tsx`, `CHANGELOG.md`, `public/CHANGELOG.md`

**Verification:**
- TypeScript type-check clean
- Lint clean
- All 1173 existing tests pass; +2 targeted tests added (1175 total)
- Production build succeeds with Turbopack

---

## Version 0.22.0 (2026-05-08)
- **Fix** — **Bulk-sharing retrograde-audit remediation** (May 2026 audit). Nine confirmed gaps fixed across two PRs, hardening the invitation-banner state machine, the bulk-send pipeline, and the member-removal transaction
- **Fix** — `removeCollaborator` now runs all four guards inside `runTransaction` so the project-exists check, both ownership guards, and the membership write + `_changeLog` append cannot interleave with concurrent owner activity. New pre-transaction guard 1 surfaces a user-friendly “Cannot remove yourself from a project.” when an owner clicks Remove on themselves (LESSONS-LEARNED §50)
- **Fix** — `claimPendingInvitationsAndNotify` short-circuits on `firebaseUser.emailVerified === false`. Microsoft personal accounts and unverified Google accounts no longer trigger noisy `failed-precondition` console errors on every auth resolution (LESSONS-LEARNED §26)
- **Fix** — `useInvitationLanding` rewrite. Cloud auto-flip on invite-link arrival is now gated on `localProjectCount === 0` so users with local content keep their projects (LESSONS-LEARNED §28). The `spert:models-changed` listener checks `sessionStorage[SESSION_KEY]` as its first line so spurious “you've been added to” banners no longer appear on normal sign-in (LESSONS-LEARNED §27). A 30 s grace timer transitions stuck `pre_auth` back to `idle` and consumes `SESSION_KEY` before `setState` so a reload mid-timer cannot rehydrate the stale state (LESSONS-LEARNED §59)
- **Fix** — `parseBulkEmails` now returns `{ valid, invalid }` and runs every token through `EMAIL_RE`. Share dialog renders rejected tokens in a red “Skipped N: …” chip below the textarea instead of silently dropping them. When zero addresses are valid, no CF call fires and the textarea content is preserved so typos can be corrected in place (LESSONS-LEARNED §42)
- **Fix** — Share dialog gains a four-state `OwnerStatus` enum (`loading` / `owner` / `not-owner` / `error`). When `getProjectMembers` rejects, the bulk UI is replaced by “Couldn't load sharing details. Refresh the page to try again.” rather than leaving the user with a half-loaded dialog (LESSONS-LEARNED §60)
- **Fix** — Post-send refresh now uses `Promise.allSettled`. A transient error on `listPendingInvites` can no longer discard a fulfilled `getProjectMembers` value, and the members list updates independently (LESSONS-LEARNED §64)
- **Refactor** — `useInvitationLanding` initial state now derived in a `useState` lazy initializer. Pages Router has no SSR justification for `setState`-in-effect, so the `react-hooks/set-state-in-effect` rule holds without an `eslint-disable`. Eliminates the visible “idle → pre_auth” flicker on invite-link arrivals (LESSONS-LEARNED §66)
- **UX** — `InvitationBanner` renders as a 512 px max-width centered card so the sign-in CTA sits at the visual focus of the page. `FirstRunBanner` stays full-width as a passive info strip — the deliberate divergence is documented inline (LESSONS-LEARNED §56)
- **Tests** — +6 EMAIL_RE coverage tests on `parseBulkEmails`, +3 transaction-guard tests on `removeCollaborator`, +1 service-wrapper test for owner self-removal. Suite total: 1167 → 1173 (no regressions)

---

## Version 0.21.1 (2026-05-05)
### UX: De-emphasize Export All / Import toolbar buttons

The Export All and Import buttons in the Projects toolbar were filled, high-contrast buttons with emoji + bold label. They are infrequently used (most users export at end of session, import only when restoring or transferring a workspace) and were the last toolbar elements still using the pre-v17.1 button style.

This release rebuilds them as grayscale icon+text buttons that adopt color only on hover/focus, matching the v17.1 trashcan and v19.0.0 per-tile icon button pattern:

- **At rest:** icon stroke + text in `#9ca3af`, transparent background, transparent 1px border (reserves space, no layout shift on hover), `0.4rem 0.75rem` padding, `0.4rem` icon-text gap, font-weight `500`
- **Export All hover/focus:** icon + text `#10b981`, 1px green border, soft green background fill (`#ecfdf5` light / `rgba(16, 185, 129, 0.15)` dark)
- **Import hover/focus:** icon + text `#0070f3` (GanttApp primary blue, same as `PencilIconButton`), 1px blue border, soft blue background fill (`#eff6ff` light / `rgba(0, 112, 243, 0.15)` dark)
- `transition: all 0.12s ease` on both, matching existing icon buttons

**Icons.** Export All reuses the exact SVG path from `ExportIconButton` (down-arrow-into-tray) at 18×18 instead of 20×20, since the icon is now paired with a text label. Import uses an inline up-arrow-into-tray glyph (`d="M21 15v4...M17 8l-5-5-5 5M12 3v12"`) — same tray, chevron points up, vertical bar terminates at the top — so the two read as a matched pair.

**Implementation.** Inline in `ProjectsTab.tsx`, not a new shared component. Two reasons: only two call sites ever; the Import button must remain a `<label>` wrapping a hidden file `<input>` so the native file picker opens without a click handler — awkward to model in a generic icon-button component. Hover state is two local `useState<boolean>` hooks (`exportAllHover`, `importHover`) with `onMouseEnter` / `onMouseLeave` / `onFocus` / `onBlur`, matching the inline hover pattern already used elsewhere in this file. Added `resolvedTheme` to the existing `useTheme()` destructure for the dark-mode hover-bg variant.

**A11y.** Both buttons gain `aria-label`s ("Export all projects as JSON", "Import projects from JSON") so screen reader users still get a clear action name as the visible styling becomes more subtle. Visible text labels ("Export All", "Import") preserved — existing test queries by visible text continue to work.

**No behavior changes.** Click handlers, file-picker behavior, the v19.0.0 toolbar position (between form card and tile list), and zero-projects centering (`justifyContent: data.projects.length === 0 ? 'center' : 'flex-end'`) all preserved.

**Modified Files:**
- `src/features/projects/ProjectsTab.tsx` — added `resolvedTheme` to `useTheme()` destructure, two `useState` hover hooks, replaced the two filled `<button>` / `<label>` JSX blocks with grayscale-on-rest / colored-on-hover icon+text variants
- Version + docs: `src/lib/version.ts`, `package.json`, `src/features/changelog/changelog-data.tsx`, `src/features/changelog/__tests__/ChangelogTab.test.tsx`, `CHANGELOG.md`, `public/CHANGELOG.md`, `CLAUDE.md`

**Verification:**
- TypeScript type-check clean
- Lint clean
- All tests pass (cosmetic restyling — visible text labels unchanged, no new tests required)
- Production build succeeds with Turbopack

---

## Version 0.21.0 (2026-05-05)
### Fix: Cloud projects load again in multi-tenant Firestore

User reported all cloud project loads failing with `Permission denied` errors after multiple uids accumulated in the `ganttapp_projects` collection (Microsoft + Google profile sessions during v0.20.1 testing). Root cause: the Firestore `list` rule referenced `resource.data.members[request.auth.uid]`, which Firestore cannot evaluate for `list` operations (rules apply to query shape, not per-document). The unconstrained `getDocs(collection(...))` call worked when the user owned every project in the collection, broke as soon as any foreign-owned doc was present.

**App fix:** Three unconstrained collection queries in `firestore-gantt-storage-service.ts` (`loadAppData` line 116, `loadSnapshots` line 191, `saveSnapshots` line 223) now use a constrained `where('members.${uid}', 'in', ['owner', 'editor', 'viewer'])` clause. Server-side filter returns only the user's projects. Client-side membership check kept as defense-in-depth.

**Rules fix:** `ganttapp_projects/list` rule relaxed to `if isAuth()` only. Rules cannot validate dynamic field paths in `where()` clauses, so the suite-wide canonical pattern is to authenticate the list, then trust the constrained `where()` clause to filter results server-side. Matches the pattern adopted by SPERT-Story-Map in v0.14.3 and documented in `cloud-storage-guide/ARCHITECTURE.md` §6.5 + §7.

**Security tradeoff:** authenticated SPERT users could in principle issue an unconstrained `list` to see project metadata (name, owner, members map, finishDate, workDays, legendLabels). No release content or snapshot content is exposed (subcollection rules unchanged — still use `isMemberGet(projectId)`). This is the same security posture every other SPERT app's projects collection already operates under.

**Modified Files:**
- `src/shared/storage/firestore-gantt-storage-service.ts` — added `where` import; constrained queries in `loadAppData`, `loadSnapshots`, `saveSnapshots`
- `src/shared/storage/__tests__/firestore-gantt-storage-service.test.ts` — +1 regression test
- Version + docs: `src/lib/version.ts`, `package.json`, `src/features/changelog/changelog-data.tsx`, `src/features/changelog/__tests__/ChangelogTab.test.tsx`, `CHANGELOG.md`, `public/CHANGELOG.md`, `CLAUDE.md`
- (Separate) `spert-landing-page/firestore.rules` — mirror PR after Console deploy

**Verification:**
- All 1166 tests pass (+1 net new)
- TypeScript type-check clean
- Production build succeeds with Turbopack
- Lint clean
- Manual post-deploy: Microsoft sign-in loads projects without console errors; Share button (v0.20.1 fix) appears on owned tiles

---

## Version 0.20.1 (2026-05-05)
### Fix: Share button on owned project tiles in cloud mode

Three related fixes for in-memory `Project.owner` handling, after a user reported the Share button missing on tiles for projects they verifiably owned in Firestore.

**Bug A — `addProject` doesn't seed `owner` (primary cause).** When a project is created in cloud mode, the in-memory `Project` had no `owner` field. Firestore wrote the owner correctly via `projectToFirestoreMeta`, but in-memory state stayed owner-less until the next full reload re-fetched the project. Between creation and reload, the Share button render condition `project.owner === user.uid` evaluated false. Fix: seed `owner` inline in the `newProject` literal when in cloud mode and signed in.

**Gap C — `cloneProject` propagates source's `owner` blindly.** `useProjects.cloneProject` used `...source` spread, so cloning a project shared *to* you carried the original owner's uid into the clone's in-memory state. Firestore overwrote it on save (via `existingMeta?.owner ?? uid`), but in-memory was wrong until reload. Fix: replace bare spread with explicit field copy that excludes `owner`, then conditionally re-add it bound to the current user.

**Bug B — `validateLoadedData` strips `owner` on localStorage round-trip (defense-in-depth).** The localStorage sanitizer dropped the `owner` field. Any path where cloud-mode data round-tripped through the local validator would lose ownership. Fix: preserve `owner` through `sanitizeId()` when present.

**Modified Files:**
- `src/features/projects/useProjects.ts` — added `useAuth()`, seed `owner` in `addProject` and `cloneProject`
- `src/shared/utils/storage.ts` — preserve `owner` field in `validateLoadedData`
- `src/lib/version.ts` — `APP_VERSION` → `0.20.1`
- `package.json` — version field
- `src/features/changelog/changelog-data.tsx` — new entry prepended
- `CHANGELOG.md`, `public/CHANGELOG.md` — new entry prepended
- `CLAUDE.md` — Current Version + this subsection
- `src/features/changelog/__tests__/ChangelogTab.test.tsx` — version-order assertion updated
- `src/features/projects/__tests__/useProjects.test.tsx` — +2 regression tests
- `src/shared/utils/__tests__/storage.test.ts` — +4 regression tests

**Verification:**
- All 1171 tests pass (up from 1165, +6 net new)
- TypeScript type-check clean (0 errors)
- Production build succeeds with Turbopack
- Lint clean

---

## Version 0.20.0 (2026-05-04)
### Versioning realignment with SPERT® Suite

GanttApp's versioning is being reset from `19.0.0` to `0.20.0` to align with the rest of the SPERT® Suite, which uses standard `0.x.x` semver because none of those apps have reached a true 1.0 yet (planned for 2027). GanttApp was the first app in the suite and predated the convention. This is a one-time deliberate jump with zero functional impact — no code or behavior changes ship in this release. The "20" preserves the "20th release" intuition (v19 was last).

All historical changelog entries below remain labeled under their original version numbers (v3.0 through v19.0.0) — we don't rewrite history.

**Going forward**, GanttApp follows standard pre-1.0 semver:
- **Patch** bumps (`0.20.1`) — bug fixes, security patches, copy/style tweaks, doc-only changes.
- **Minor** bumps (`0.21.0`) — new features, behavior changes, refactors that touch user-visible state.
- No MAJOR bump until the eventual 1.0 launch (planned 2027).

This is a behavior change from the prior habit of treating MAJOR as feature-level (e.g. v18.0.0, v19.0.0 were feature releases under the old convention).

**Modified Files:**
- `src/lib/version.ts` — `APP_VERSION` constant
- `package.json` — version field (and `package-lock.json` regenerated by `npm install`)
- `src/features/changelog/changelog-data.tsx` — new entry prepended
- `CHANGELOG.md`, `public/CHANGELOG.md` — new entry prepended
- `CLAUDE.md` — Current Version + new history subsection
- `src/features/changelog/__tests__/ChangelogTab.test.tsx` — assertion updated

**Verification:**
- All tests pass
- TypeScript type-check clean (0 errors)
- Production build succeeds with Turbopack
- Lint clean

---

## Version 19.0.0 (2026-05-04)
### Per-project export, clone, and merge import

User-facing release. Project tiles get three new icon buttons next to Delete: download (export single project), pencil (edit), and duplicate (clone). The clone copies the project, all releases, and all snapshots; if cloning snapshots would exceed the 100-snapshot workspace cap, the project + releases still clone and the user is told via `alert()` that snapshots were skipped.

Importing a single-project file (anything tagged `_exportType: 'ganttapp-project-export'`) now performs an additive merge instead of a full replace. Projects whose `id` collides with an existing one are skipped with a count reported to the user. Importing an Export-All file (`_exportType: 'ganttapp-all-projects'`) or a legacy file with no `_exportType` still triggers the existing replace-all confirmation dialog — behavior is unchanged for those.

A new **Export Projects** section in Settings lets the user pick one, several, or all projects via checkboxes, with an optional all-or-nothing "Include snapshots" toggle.

The Export All / Import buttons moved out of the page header row into a toolbar row between the project form and the project tile list. Import remains visible at zero projects (must be reachable for first-import); Export All is hidden at zero projects.

The local-storage warning banner's text and "Got it" button are now vertically centered.

**New shared icon-button components (3):**
- `src/shared/components/PencilIconButton.tsx` — blue (`#0070f3`) hover.
- `src/shared/components/ExportIconButton.tsx` — green (`#10b981`) hover.
- `src/shared/components/CloneIconButton.tsx` — violet (`#8b5cf6`) hover.

All three follow the v17.1 `TrashIconButton` pattern: grayscale `#9ca3af` at rest, theme-aware tinted hover background, hover via `useState` + `onMouseEnter`/`onMouseLeave`/`onFocus`/`onBlur`, `disabled` prop suppresses hover.

**New export utility functions (`src/shared/utils/export.ts`):**
- `exportSingleProject(projectId, data, storage, options)` — downloads project + releases (+ optional snapshots) tagged `_exportType: 'ganttapp-project-export'`. Filename `ganttapp-{slug}-{YYYY-MM-DD}.json`.
- `exportSelectedProjects(projectIds, data, storage, options)` — same shape, batch variant. Filename `ganttapp-projects-export-{YYYY-MM-DD}.json`.
- `mergeImportedProjects(existing, incoming, existingSnapshots)` — partitions incoming projects by ID-collision, returns `{ mergedData, mergedSnapshots, skipped }`. Releases and snapshots filtered to accepted project IDs; snapshot dedup by ID.

**`ImportResult` type extended** with discriminator field `exportType: 'ganttapp-all-projects' | 'ganttapp-project-export' | 'legacy'` (set by `parseImportedData()` from `imported._exportType`). The `applyImport` (replace-all) call site uses it to route between the existing replace-all confirm dialog and the new merge confirm dialog.

**`cloneProject` added to `useProjects`:**
- Builds a unique name with `- Copy (N)` suffix (collision-checked against existing names).
- Inserts the clone immediately after the source in the project list.
- Selection stays on the original project — user does not lose their place.
- Snapshot block uses `storage.saveSnapshots([...existing, ...cloned])` (single batch write, not `Promise.all` of `addSnapshot` — would race on the cloud implementation).
- Pre-checks the 100-snapshot cap; if cloning snapshots would exceed it, project + releases still clone and the user gets an `alert()` saying snapshots were skipped.

**Settings → Export Projects section (new):**
- New file `src/features/settings/ExportProjectsSection.tsx`. Inline-styled (matches Settings convention).
- Per-project checkbox + release count. "Select all" / "Deselect all" toggle in the header row. "Include snapshots" toggle below the list.
- Disabled when no projects selected; disabled during in-flight export.
- Wired into `SettingsTab` after `ExportAttributionSection` and before `WorkWeekSection`.

**Refactor — snapshot-limits constants extracted:**
- `MAX_SNAPSHOTS_TOTAL = 100` and `MAX_SNAPSHOTS_PER_PROJECT = 50` were duplicated as private `const`s in both `local-gantt-storage-service.ts` and `firestore-gantt-storage-service.ts`. Extracted to `src/shared/storage/snapshot-limits.ts` and imported by all three call sites (the two storage services and `useProjects.cloneProject`). Single source of truth.

**Refactor — `ConfirmDialog` modal-mode `'primary'` variant:**
- Modal-mode rendering only handled `'danger'` vs default outline. Added a `'primary'` branch (`#0070f3` background, white text, no border) used by the new merge-import "Add Projects" CTA.
- Inline-mode rendering already handled `'primary'` (transparent bg, blue outline) since v12.1. Unchanged.

**Per-tile action group (final left-to-right order):**
```
[View Releases]  [Share — cloud only]  [⬇ Export]  [✏ Edit]  [⧉ Clone]  [🗑 Delete]
```

**Edit-pencil UX:**
- Click scrolls to top via `window.scrollTo({ top: 0, behavior: 'smooth' })`.
- 600 ms blue-glow highlight pulse on the form card via local `editHighlight` state + setTimeout.
- Keyboard (`tabIndex` is the wrapping `<button>`) and screen reader (`aria-label="Edit project"`) parity with the prior text button.

**Modified Files:**
- `pages/index.tsx` — version footer.
- `package.json`, `src/lib/version.ts` — version bump.
- `src/shared/components/LocalStorageWarningBanner.tsx` — `alignItems: 'flex-start'` → `'center'`.
- `src/shared/components/ConfirmDialog.tsx` — modal-mode `'primary'` branch.
- `src/shared/utils/export.ts` — extended `ImportResult`, three new export functions, slug helper.
- `src/shared/utils/index.ts` — re-export the three new functions.
- `src/shared/storage/local-gantt-storage-service.ts`, `src/shared/storage/firestore-gantt-storage-service.ts` — import snapshot caps from `snapshot-limits.ts`.
- `src/features/projects/useProjects.ts` — `cloneProject`.
- `src/features/projects/ProjectsTab.tsx` — toolbar repositioning, three new icon buttons per tile, `editHighlight`, `applyMergeImport`, merge confirm dialog.
- `src/features/settings/SettingsTab.tsx` — wire `<ExportProjectsSection>`.
- Version + docs: `src/features/changelog/changelog-data.tsx`, `CHANGELOG.md`, `public/CHANGELOG.md`, `CLAUDE.md`, `ARCHITECTURE.md`.

**New Files (10):**
- `src/shared/components/PencilIconButton.tsx`, `ExportIconButton.tsx`, `CloneIconButton.tsx`.
- `src/shared/storage/snapshot-limits.ts`.
- `src/features/settings/ExportProjectsSection.tsx`.
- Tests: `__tests__/PencilIconButton.test.tsx`, `__tests__/ExportIconButton.test.tsx`, `__tests__/CloneIconButton.test.tsx`, `src/features/settings/__tests__/ExportProjectsSection.test.tsx`, `src/shared/storage/__tests__/snapshot-limits.test.ts`.

**Verification:**
- All tests pass.
- TypeScript type-check clean (0 errors).
- Production build succeeds with Turbopack.
- Lint clean.

---

## Version 18.0.0 (2026-05-04)
### Bulk Invitations

Major feature release: bulk-invitation flow on the Share Project dialog. Project owners paste multiple email addresses, pick a role, and send invitations in one round-trip via the SPERT&reg; Suite Cloud Functions. Existing suite members are auto-added immediately; new users receive a branded invitation email and are auto-claimed on next sign-in.

**New on the Share Project dialog (cloud mode only):**
- Bulk email textarea — splits on commas, semicolons, and whitespace; lowercases and dedupes.
- Role selector — Editor or Viewer (the same two roles supported by single-email sharing).
- Result chip after sending — `Added N: ...`, `Invited N: ...`, `Skipped N: <email> (reason)`.
- Pending invitations list — shows recipient email, role, and `sent N/5` send-count. Per-row Resend (text button) and Revoke (trashcan icon with `ConfirmDialog`).
- Server-side caps enforced by Cloud Functions: 25 invitations / user / day; 5 resends per pending invitation.

**New `InvitationBanner` (mounted above `FirstRunBanner`):**
- Three states: `idle` (hidden), `pre_auth` (URL contains `?invite=<token>` or sessionStorage token survives reload), `claimed` (`spert:models-changed` event fired with one or more claimed models).
- Pre-auth state shows Google and Microsoft sign-in buttons. Sign-in routes through the existing `useSignInWithTosGate` hook (v17.0); Terms-of-Service consent flow cannot be bypassed.
- Claimed state shows "You've been added to: &lt;project list&gt;" and the projects appear in the project list automatically.

**Backend prerequisite (already deployed):**
- `spert-landing` Cloud Functions register `ganttapp` as a supported `appId`. Allowed origins: `https://ganttapp.spertsuite.com` (prod) and `http://localhost:3000` through `http://localhost:3010` (dev). From-line branded as "via GanttApp".

**Architecture changes:**
- `writeUserProfile` in `AuthContext` dual-writes `ganttapp_profiles/{uid}` + `spertsuite_profiles/{uid}` on every auth resolution. The cross-app `spertsuite_profiles` write enables `sendInvitationEmail`'s email→uid lookup. Microsoft AD "Last, First Middle" displayName format is denormalized to "First Middle Last" via the new `denormalizeLastFirst` helper (mirrors the server-side normalization in `mailHeaders.ts`).
- `setUserAndClaim` is the single exit point for every authenticated `onAuthStateChanged` callback path. It calls `writeUserProfile` (fire-and-forget), `setUser`, then `claimPendingInvitationsAndNotify`. The latter calls the `claimPendingInvitations` Cloud Function and dispatches a `spert:models-changed` window event with the array of newly-claimed models.
- `createUserProfile` deleted from `firestore-sharing.ts` and `FirestoreGanttStorageServiceImpl`. Two prior call sites (`StorageContext.tsx` mount-restore branch and `storage-mode-switch.ts` cloud upload) removed. Profile writes are no longer gated on cloud-mode switching.
- `removeProjectMember` renamed → `removeCollaborator`. Refactored to use `deleteField()` on the specific `members.{uid}` key with `merge: true`, rather than overwriting the full document. Race-safe under concurrent membership changes. Rename applies in both flag states; the flag-off Share input panel JSX is preserved byte-identical.
- `listPendingInvites(projectId)` query reuses the existing composite index `(inviterUid ASC, modelId ASC, createdAt DESC)` on `spertsuite_invitations`. Status filter (`status === 'pending'`) is applied in code, not in the query, to stay within the deployed index.

**Save-back guard for cross-app claim events:**
- `AppDataContext` listens for `spert:models-changed` events. When dispatched in cloud mode, the listener bumps a `reloadCounter` state, which is in the load effect's dependency array — triggering `loadAppData()` to refresh the project list with the newly-claimed project.
- A new `loadedDataRef` mechanism in the save effect short-circuits when `data === loadedDataRef.current`, ensuring the post-load save effect run does NOT write the just-loaded cloud data back to Firestore. Without this, every claim event would trigger a full Firestore write and risk clobbering concurrent collaborator edits on the just-claimed project. Covered by a CI-gated regression test (`src/context/__tests__/AppDataContext.spertModelsChanged.test.tsx`).

**Cloud Functions integration (`src/lib/firebase.ts`):**
- New `firebase/functions` import. Module-scoped `functionsInstance` initialized when `isFirebaseAvailable === true`. Region `us-central1`.
- Four typed callable getters: `getSendInvitationEmail`, `getClaimPendingInvitations`, `getRevokeInvite`, `getResendInvite`. Each returns `null` when Firebase is unavailable. The callable `appId` is hardcoded as the string literal `'ganttapp'`, distinct from `APP_ID` in `version.ts` (LESSONS-LEARNED §15).

**New utilities:**
- `src/lib/auth-name.ts` — `denormalizeLastFirst()` (mirrors `mailHeaders.ts`).
- `src/lib/invitation-errors.ts` — `mapInvitationError(err, context)` with `'send' | 'resend' | 'revoke'` discriminator. Required because Firebase HttpsError codes are a small enum (`resource-exhausted` means different things in send vs resend; LESSONS-LEARNED §13).
- `src/shared/utils/parseBulkEmails.ts` — splits on commas/semicolons/whitespace, lowercases, dedupes. Uses `Array.from(new Set(...))` rather than spread (`tsconfig` target is `es5`).
- `src/lib/feature-flags.ts` — `INVITATIONS_ENABLED` constant.

**New shared components:**
- `src/shared/components/AuthProviderLogos.tsx` — `GoogleLogo` and `MicrosoftLogo` SVGs extracted verbatim from `CloudStorageModal.tsx` so `InvitationBanner` can reuse them.
- `src/shared/components/InvitationBanner.tsx` — three-state banner driven by `useInvitationLanding`.
- `src/shared/hooks/useInvitationLanding.ts` — Pages Router-compatible hook (uses `window.location` / `history.replaceState`; no `<Suspense>` boundary needed because GanttApp does not use the App Router).

**Modified Files (16):**
- `pages/index.tsx` — mount `InvitationBanner` above `FirstRunBanner`.
- `src/context/AppDataContext.tsx` — `reloadCounter`, `loadedDataRef`, `spert:models-changed` listener.
- `src/context/AuthContext.tsx` — `firebaseAvailable` field, `writeUserProfile`, `claimPendingInvitationsAndNotify`, `setUserAndClaim` single-exit-point.
- `src/context/StorageContext.tsx` — removed `createUserProfile` mount-restore call.
- `src/context/storage-mode-switch.ts` — removed `createUserProfile` cloud-upload call.
- `src/features/projects/ShareDialog.tsx` — bulk send, pending list, Resend/Revoke handlers, two-boolean busy-state split (`bulkSending` vs per-invite `actionBusy`).
- `src/lib/firebase.ts` — `firebase/functions` integration + 4 callable getters.
- `src/shared/components/CloudStorageModal.tsx` — extracted logos imported from new `AuthProviderLogos.tsx`.
- `src/shared/storage/firestore-gantt-storage-service.ts` — interface + 4 cloud methods.
- `src/shared/storage/firestore-sharing.ts` — `removeCollaborator` (renamed + refactored), `listPendingInvites` (new), `createUserProfile` (deleted).
- `src/shared/storage/index.ts` — barrel export updated.
- `src/shared/types/firestore.ts` — `PendingInvite` type, `InvitationStatus` union.
- Tests: 4 new files + 4 updated files; 1076 → 1108 tests across 65+ files.
- Version + docs: `src/lib/version.ts`, `package.json`, `src/features/changelog/changelog-data.tsx`, `src/features/changelog/__tests__/ChangelogTab.test.tsx`, `CHANGELOG.md`, `public/CHANGELOG.md`.

**Verification:**
- All tests pass.
- TypeScript type-check clean (0 errors).
- Production build succeeds with Turbopack.
- Lint clean.
- CORS smoke-test from `https://ganttapp.spertsuite.com` and `http://localhost:3000` against all three new callables — all returned `HTTP/2 204` with correctly-echoed `access-control-allow-origin`.
- Composite index `(inviterUid ASC, modelId ASC, createdAt DESC)` on `spertsuite_invitations` already deployed.

**Manual verification (post-deploy, ongoing):**
- Resend dashboard delivery rate over the first 48 hours.
- `spertsuite_rate_limits` for unexpected 25/day cap hits.
- ToS consent flow with a brand-new Google account.

---

## Version 17.3.3 (2026-05-03)
### Form-Field Hygiene Residual Sweep

Closes the form-hygiene gaps not covered by v17.3.2. Goal: zero form-field-related entries in Chrome DevTools Issues panel.

**Rule 2 — `id` or `name` on every form control.** Every `<input>`, `<textarea>`, and `<select>` in the codebase now carries a `name` attribute. Stable, semantic camelCase names (e.g. `projectName`, `releaseTargetDate`, `showTodayLine`). 31 inputs and 3 selects touched.

**Rule 3 — Label association.** Every sibling-style `<label>` is now associated with its input via `htmlFor` + matching `id`. `id` values come from `useId()` (per-component instance, suffix-per-field) — collision-free across re-renders and concurrent instances. Pattern adopted in 5 files: `ProjectsTab.tsx` (project name + finish date), `ReleaseFormFields.tsx` (5 release-form fields), `DefaultLegendLabelsSection.tsx` (5 rows in `.map()` with per-row stable key), `ExportAttributionSection.tsx` (Name + Identifier), `ColorSwatchPicker.tsx` (Custom Color).

**Rule 4 — Orphan `<label>` cleanup.** `ProjectsTab.tsx` had a `<label>` for the Work Week section pointing at `WorkWeekSelector` (a custom button-group with no single form input). Converted to a styled `<span>` and added an inline comment explaining why.

**Rule 1 — `autoComplete` (one residual).** Added `autoComplete="name"` to the Export Attribution Name input (placeholder "e.g., Jane Smith" matches the personal-name pattern; user's own name; preemptive hygiene). The Identifier sibling stays free of `autoComplete` because its placeholder "e.g., student ID, email, or team name" is intentionally generic.

**Adjacent accessibility fixes (in passing).** Inputs that lack a surrounding `<label>` got `aria-label` so screen readers don't announce them as nameless edit fields:
- ChartSettings "Prepared By" text input.
- ShareDialog email input + role select.
- ReleasesTab project picker select + GanttChart project picker select.
- InlineDateEditor, InlineTextEditor, ChartLegend inline-edit input.

**Skipped (intentional, per the playbook's app-domain rule):**
- Project name, release name, default legend label rows, ChartLegend inline-edit, InlineTextEditor — text inputs collecting app-domain content (titles, labels), not categories the browser knows how to autofill.
- Export Attribution Identifier — intentionally generic format hint.
- All `type="date" | "checkbox" | "radio" | "color" | "file"` inputs — excluded from `autoComplete` by rule.

**No shared form wrapper exists.** Verified zero `Field`/`FormField`/`LabeledInput` components in `src/`. All forms compose `<label>` and `<input>` inline. Touching individual call sites was the right move; no refactor opportunity to propagate.

**Reuse callouts:**
- StorageSection's two radios share `name="storageMode"` (correct radio-group pattern). CloudStorageModal's two radios share `name="cloud-modal-storage-mode"` (same).
- ProjectsTab and ReleasesTab + GanttChart project pickers got distinct names (`releasesTabSelectedProject`, `chartTabSelectedProject`) — they live on different tabs and never coexist in a real `<form>`, so reuse would have been safe, but distinct names make a future `<form>`-wrapping refactor easier.

**Modified Files (15):**
- `src/features/projects/ProjectsTab.tsx` — `useId`, two label/input pairs, file-input `name`, orphan label → `<span>`.
- `src/features/releases/ReleaseFormFields.tsx` — `useId`, five label/input pairs.
- `src/features/releases/ReleasesTab.tsx` — project select `name` + `aria-label`, visibility-checkbox `name`.
- `src/features/settings/DefaultLegendLabelsSection.tsx` — `useId` + per-row `key` field on rows array, label/input pairs in `.map()`.
- `src/features/settings/ExportAttributionSection.tsx` — `useId`, two label/input pairs, `autoComplete="name"` on Name.
- `src/features/settings/TosConsentModal.tsx` — checkbox `name`.
- `src/features/chart/ChartSettings.tsx` — `name` on 5 checkboxes + `name`/`aria-label` on Prepared By text input.
- `src/features/chart/ChartLegend.tsx` — inline-edit input `name` + `aria-label`.
- `src/features/chart/GanttChart.tsx` — project select `name` + `aria-label`.
- `src/features/projects/ShareDialog.tsx` — email input `name` + `aria-label`, role select `name` + `aria-label`.
- `src/shared/components/ColorPickers/ColorSwatchPicker.tsx` — `useId`, label/color-input pair.
- `src/shared/components/InlineDateEditor.tsx` — `name` + `aria-label`.
- `src/shared/components/InlineTextEditor.tsx` — `name` + `aria-label`.
- `src/shared/components/LocalStorageWarningToggle.tsx` — checkbox `name`.
- Version + docs: `src/lib/version.ts`, `package.json`, `src/features/changelog/changelog-data.tsx`, `src/features/changelog/__tests__/ChangelogTab.test.tsx`, `public/CHANGELOG.md`.

**DevTools Issues panel verification checklist (post-deploy, manual):**
1. Visit `/` (Projects tab default). Open DevTools → Issues panel.
2. Click "Gantt Chart" tab — expand Chart Settings (click the heading).
3. Click "Releases" tab — pick a project; toggle the Show checkbox; click Edit on a release.
4. Click "Settings" tab — interact with Storage, Export Attribution, Default Legend Labels, Notifications.
5. Open ShareDialog (cloud mode only).
6. Open Cloud Storage modal from the header chip.
7. Confirm zero entries under "Form field element should have an id or name attribute", "No label associated with a form field", "Incorrect use of `<label for=FORM_ELEMENT>`", "Duplicate id on a page", and "autocomplete attribute valid value".

**Verification:**
- All 1043 tests pass.
- TypeScript type-check clean (0 errors).
- Production build succeeds with Turbopack.
- Lint clean.

---

## Version 17.3.2 (2026-05-03)
### Surface Cloud Errors + autoComplete Hygiene

Three-category bug-fix wave from a multi-app Statistical PERT® sweep.

**Cloud auto-save errors no longer silent.** `FirestoreGanttStorageServiceImpl.executeSave` previously logged failures with `console.error` and re-queued the data, but the user never saw that their last edit had failed to reach Firestore. The service now accepts an optional `onSaveResult(error: string | null)` callback. `StorageContext` wires it to a new `saveError` state, which renders in **Settings → Storage** using the same red-text pattern as `switchError` and `authError`. The error clears automatically after the next successful save (the same callback fires with `null` on success).

**`onSnapshot` listeners now have error callbacks.** Both call sites — `FirestoreGanttStorageServiceImpl.subscribeToProject` and `FirestoreDriver.onRemoteChange` — previously passed only a success callback. Permission revocations and network drops failed silently. Both now pass an error handler that logs via `sanitizeFirebaseError`; the project-level subscription additionally surfaces the message through the same `onSaveResult` channel as auto-save. GanttApp does not maintain a doc-keyed listener tracking map, so no entry needs to be removed for re-subscription; a full reconnect mechanism is deferred.

**Two `autoComplete` attributes added.**
- `ShareDialog.tsx` email input → `autoComplete="off"` (collects another user's email, not the signed-in user's — autofilling would be wrong; active browser-warning fix).
- `ChartSettings.tsx` "Prepared By" text input → `autoComplete="name"` (placeholder "Enter your name" matches the personal-name pattern; preemptive hygiene).

**Note on `FirestoreDriver`.** `FirestoreDriver` has no production caller — it is referenced only by its barrel export and test file. The error-handler addition is symmetric maintenance to keep the storage interface implementation consistent for any future use; the runtime risk reduction comes from the `subscribeToProject` site, which is the listener actually used by `AppDataContext`.

**Modified Files:**
- `src/shared/storage/firestore-gantt-storage-service.ts` — `onSaveResult` constructor parameter, `executeSave` calls callback on both success (`null`) and failure (sanitized message), `subscribeToProject` now passes an error callback.
- `src/shared/storage/firestore-driver.ts` — `onRemoteChange` now passes an error callback that logs via `sanitizeFirebaseError`.
- `src/context/storage-mode-switch.ts` — `switchToCloudMode` accepts and forwards `onSaveResult`.
- `src/context/StorageContext.tsx` — new `saveError`/`clearSaveError` exposed in context; stable `handleSaveResult` callback passed to both constructor sites; cleared in `performSignOutWithCleanup`.
- `src/features/settings/StorageSection.tsx` — new `saveError` prop; renders a red `<p>` "Cloud sync error: …" beneath the existing error rows.
- `src/features/settings/SettingsTab.tsx` — pulls `saveError` from `useStorage()` and forwards it.
- `src/features/projects/ShareDialog.tsx` — `autoComplete="off"` on email input.
- `src/features/chart/ChartSettings.tsx` — `autoComplete="name"` on Prepared By input.
- Version + docs: `src/lib/version.ts`, `package.json`, `src/features/changelog/changelog-data.tsx`, `src/features/changelog/__tests__/ChangelogTab.test.tsx`.

**Verification:**
- All tests pass.
- TypeScript type-check clean (0 errors).
- Production build succeeds with Turbopack.
- Lint clean.

---

## Version 17.3 (2026-05-01)
### Branded Favicon and Header Icon

New `spert-favicon-ganttapp.png` (192×192 PNG, teal `#0891b2` panels with rounded corners) replaces the legacy `favicon.ico` as the browser tab icon and now appears immediately to the left of the "GanttApp™" title in the header. A charcoal dark-mode variant (`spert-favicon-ganttapp-dark.png`) auto-swaps when the active theme is dark, driven by the existing `useTheme()` hook (`resolvedTheme === 'dark'`).

**Modified Files:**
- `public/spert-favicon-ganttapp.png` — new branded favicon (moved from repo root).
- `public/spert-favicon-ganttapp-dark.png` — new charcoal dark-mode variant (generated by replacing near-black pixels with `#2a2a2a` so the center mark stays legible against dark backgrounds).
- `pages/index.tsx` — replaced `<link rel="icon" href="/favicon.ico" />` with `<link rel="icon" type="image/png" href="/spert-favicon-ganttapp.png" />`; wrapped `<h1>` in a flex row containing the new `<img>` icon, sized 28×28 with `borderRadius: '11%'` to match the baked-in corner radius.
- Version + docs: `src/lib/version.ts`, `package.json`, `src/features/changelog/changelog-data.tsx`, `src/features/changelog/__tests__/ChangelogTab.test.tsx`, `CHANGELOG.md`, `public/CHANGELOG.md`.

**Verification:**
- All tests pass.
- TypeScript type-check clean (0 errors).
- Production build succeeds with Turbopack.
- Lint clean.

---

## Version 17.2 (2026-04-28)
### Lighter Default Trashcan Color

Lightened the default `TrashIconButton` color from theme-aware `colors.textSecondary` (`#666` in light mode, `#a0aec0` in dark) to a hardcoded soft gray `#9ca3af` across both themes. The previous shade read too dark in the project / release row next to the blue **Edit** and **View Releases** buttons; the lighter gray matches the standardized SPERT® Suite trashcan look. Hover/focus state (red `#ef4444` icon + soft red background tile) is unchanged.

**Modified Files:**
- `src/shared/components/TrashIconButton.tsx` — `iconColor` now uses a hardcoded `#9ca3af` instead of `colors.textSecondary`. Removed the now-unused `colors` destructure from `useTheme()`.
- `src/shared/components/__tests__/TrashIconButton.test.tsx` — updated default-stroke assertion from theme-derived to hardcoded `#9ca3af`.
- `src/features/changelog/__tests__/ChangelogTab.test.tsx` — version-order expectation updated.
- Version + docs: `src/lib/version.ts`, `package.json`, `src/features/changelog/changelog-data.tsx`.

**Verification:**
- All tests pass
- TypeScript type-check clean (0 errors)
- Production build succeeds with Turbopack
- Lint clean

---

## Version 17.1 (2026-04-28)
### Trashcan Icon for Destructive List Actions

Replaced the text **Delete** button on the Projects and Releases tabs, the **Remove** button in the project sharing dialog, and the snapshot delete button in the SnapshotBar with a single shared icon button. The trashcan is grayscale by default and turns red — with a soft red background tile — on hover or keyboard focus. Destructive actions now have a lower visual weight, matching the standardized SPERT® Suite look.

**New shared component:**
- `src/shared/components/TrashIconButton.tsx` — borderless icon button. Inline 20px SVG trashcan (Heroicons-style outline). Default color is theme-aware (`colors.textSecondary`); hover/focus color is `#ef4444` with a soft red background tile (`#fef2f2` light, `rgba(239,68,68,0.15)` dark). Hover state uses `useState` + `onMouseEnter`/`onMouseLeave`/`onFocus`/`onBlur`, matching the codebase's existing inline-style hover pattern (no new CSS). Props: `onClick`, `ariaLabel?`, `title?`, `disabled?`. Disabled state: 50% opacity, no hover transition.

**Call sites migrated (4):**
- `src/features/projects/ProjectsTab.tsx` — project Delete button (`aria-label="Delete project"`)
- `src/features/releases/ReleasesTab.tsx` — release Delete button (`aria-label="Delete release"`)
- `src/features/projects/ShareDialog.tsx` — member Remove button (`aria-label="Remove member"`)
- `src/features/chart/SnapshotBar.tsx` — Delete Snapshot button, replacing the previous emoji 🗑️ in a chip pill (`aria-label="Delete snapshot"`)

`ConfirmDialog` flows are unchanged at all four call sites — the second-tier safety net stays in place.

**Test updates:**
- New: `src/shared/components/__tests__/TrashIconButton.test.tsx` — 7 tests (renders SVG, default + custom aria-label/title, fires onClick, hover changes icon color, hover shows red background tile, disabled state)
- `src/features/projects/__tests__/ProjectsTab.test.tsx` — `getByText('Delete')` → `getByRole('button', { name: 'Delete project' })` for the row button. ConfirmDialog's "Delete" button still queried by text (now unambiguous)
- `src/features/releases/__tests__/ReleasesTab.test.tsx` — same migration with `name: 'Delete release'`
- `src/features/projects/__tests__/ShareDialog.test.tsx` — `getByText('Remove')` → `getByRole('button', { name: 'Remove member' })`
- `src/features/chart/__tests__/SnapshotBar.test.tsx` — unchanged (uses `getByTitle('Delete this snapshot')`, which the new component preserves)

**Verification:**
- All tests pass
- TypeScript type-check clean (0 errors)
- Lint clean
- Production build succeeds with Turbopack
- Manual preview confirmed: grayscale → red-on-hover with pink tile background; ConfirmDialog still gates every action; light + dark mode both render correctly

---

## Version 17.0 (2026-04-26)
### Cloud Storage Modal

Standardized SPERT&reg; Suite Cloud Storage modal triggered by the header auth chip. Replaces the prior in-chip `ConfirmDialog` popover and the Settings-tab detour for sign-in. One dialog handles all three valid auth × storage states with sign-in, mode switching, Export Attribution, and the local-storage notification toggle. Settings tab retains its full cloud-storage section as a secondary entry point.

**New shared components and hook:**
- `src/shared/components/CloudStorageModal.tsx` — three-state modal (signed-out + local, signed-in + local, signed-in + cloud). Hand-rolled shell mirroring `TosConsentModal` (position fixed, backdrop, role=dialog, Escape, backdrop click, × button). Renders a `UploadConfirmFlow`, `<ExportAttributionSection>`, and `<LocalStorageWarningToggle alwaysVisible>` inside one card
- `src/shared/components/UploadConfirmFlow.tsx` — extracts the radio-click upload-confirm + post-upload cleanup-confirm pair from `StorageSection`. Imperative `requestCloudSwitch()` handle on a forwarded ref so both `StorageSection` and `CloudStorageModal` get identical behavior
- `src/shared/components/LocalStorageWarningToggle.tsx` — extracts the Notifications checkbox + `ganttapp-suppress-local-warning` write from `SettingsTab`. Optional `alwaysVisible` prop so the modal renders it regardless of storage mode while Settings retains the local-only behavior
- `src/shared/hooks/useSignInWithTosGate.ts` — encapsulates the load-bearing localStorage flag sequencing for ToS consent (`spert_tos_accepted_version` then `spert_tos_write_pending` then `signInWithPopup`). Optional `normalizeError` callback so the modal can silence `auth/popup-closed-by-user` and customize `auth/popup-blocked`. Placed in `src/shared/hooks/` rather than `src/features/settings/` because it's consumed by both a feature and a shared component — keeps the modal from importing from a feature folder

**Display-name normalization:**
- `normalizeDisplayName(displayName)` added to `src/shared/utils/displayName.ts`. Microsoft Entra ID returns "Last, First MI"; the helper returns "First MI Last". Used by the modal's identity card. Existing `getFirstName` / `getInitial` are unchanged.

**Sign-in error normalization in the modal:**
- `auth/popup-closed-by-user` — silent (no message)
- `auth/cancelled-popup-request` — silent
- `auth/popup-blocked` — "Allow pop-ups in your browser to sign in."
- All others fall through to `sanitizeFirebaseError`

**Auth chip rewire:**
- `StorageStatusChip` prop renamed `onSettingsClick` → `onOpenModal`. All three visual variants now route to the modal — single click target. Removed: `popoverOpen`, `signingOut`, `error` state, the Escape `useEffect`, both `ConfirmDialog` popover blocks, and the chip's direct call to `performSignOutWithCleanup`. Sign-out now lives inside the modal's identity card

**Settings refactor (single source of truth):**
- `SettingsTab` consumes `useSignInWithTosGate` instead of owning the gate inline. Notifications block replaced with `<LocalStorageWarningToggle colors={colors} />` (still local-mode-only by default)
- `StorageSection` consumes the new `<UploadConfirmFlow>` via a ref. Removed: inline `showUploadConfirm` / `showCleanupConfirm` / `statusMessage` state and matching `ConfirmDialog` blocks. Re-sign-in upload prompt and cloud→local keep/discard prompt remain as-is — those are global-context flows

**Layout integration:**
- `pages/index.tsx` hoists `cloudModalOpen` state at the `AppContent` level, passes `onOpenModal` to the chip, and renders `<CloudStorageModal>` after `<LocalStorageWarningBanner>`. The modal is rendered unconditionally and bails on `open=false` to avoid mount/unmount churn

**UX polish:**
- Export Attribution placeholders updated: name field shows "e.g., Jane Smith"; identifier placeholder typo fixed ("e.g," → "e.g.,"). Both Settings and modal pick up the change automatically (single component reuse)
- Modal's "Keep using local storage" secondary button (State 2 only) closes the modal without any storage-mode mutation — gives just-signed-in users a clear "leave me on local" affordance

**Modified files:**
- Auth chip: `src/shared/components/StorageStatusChip.tsx`
- Settings: `src/features/settings/SettingsTab.tsx`, `src/features/settings/StorageSection.tsx`, `src/features/settings/ExportAttributionSection.tsx`
- Entry: `pages/index.tsx`
- Utils: `src/shared/utils/displayName.ts`
- Version and docs: `src/lib/version.ts`, `package.json`, `src/features/changelog/changelog-data.tsx`, `src/features/changelog/__tests__/ChangelogTab.test.tsx`

**Protected files:** `GanttChart.tsx`, `firestore-save-executor.ts`, `validation.ts`, `styles/globals.css` — zero edits.

---

## Version 16.8 (2026-04-21)
### Snapshot Freezes Project-Override Labels

Small fix. When a user customized legend labels while a project was selected, v16.1 wrote the edit to that project's `legendLabels` override instead of to global state. The live chart rendered the override correctly (via `resolveLabel` in `useEffectiveChartProps`), but the snapshot-save path in `pages/index.tsx` `handleSaveSnapshot` pulled from the raw global label state and ignored project overrides. Result: snapshots froze the global baseline instead of what was displayed on screen.

**Fix:**
- `handleSaveSnapshot` now threads `selectedProject?.legendLabels` through `resolveLabel(key, projectLabels, globalOrDefault)` for all 5 keys. This is the same precedence the live chart uses, so snapshots now freeze exactly what the user sees
- Preserves v16.2 Risk 1 behavior: if both the project override and the global raw state are empty, the hardcoded `DEFAULT_LEGEND_LABELS` value still wins
- Dependency array updated to include `selectedProject?.legendLabels`

**Modified files:**
- Entry: `pages/index.tsx` — `handleSaveSnapshot` uses `resolveLabel`
- Tests: `src/features/chart/__tests__/useSnapshots.test.tsx` — new regression test alongside the existing v16.2 Risk 1 test, exercising the exact `resolveLabel(key, projectLabels, globalRaw || DEFAULT)` computation
- Version and docs: `src/lib/version.ts`, `package.json`, `src/features/changelog/changelog-data.tsx`, `src/features/changelog/__tests__/ChangelogTab.test.tsx`

**Protected files:** `GanttChart.tsx`, `firestore-save-executor.ts`, `validation.ts`, `globals.css` — zero edits.

**Tests:** 975 pass (974 + 1). All gates green (tsc, test, lint, build). Manually verified in preview: project with `legendLabels: { solidBar: "Custom Build Phase", mostLikelyLine: "Custom Target Date" }` produces a snapshot that freezes those custom labels, and viewing the snapshot renders `Custom Build Phase` in the legend.

---

## Version 16.7 (2026-04-20)
### SnapshotBar Mouse-Wheel Scroll + Snapshot Import Stale State

Two independent snapshot-bar fixes shipped together.

**Issue A — SnapshotBar horizontal mouse-wheel scroll:**
- On Windows with a standard vertical-wheel mouse, Chromium-family browsers did not reliably translate `deltaY` into horizontal scroll on containers whose only overflow axis is X. Users with many snapshots had no way to scroll back to newer chips without Shift-Wheel, a horizontal trackpad gesture, or clicking a partially-visible chip
- Fix: scoped native `wheel` listener on the `.snapshot-bar-scroll` viewport in `SnapshotBar.tsx`. When the container has horizontal overflow (`scrollWidth > clientWidth`) and the event has no horizontal component (`deltaX === 0`), redirects `deltaY` into `scrollLeft` and calls `preventDefault()` to stop the page from scrolling vertically
- Touchpad two-finger horizontal swipes (which emit real `deltaX`) are not intercepted — native horizontal scroll continues to handle them
- Uses a native `addEventListener('wheel', ..., { passive: false })` (not React's synthetic `onWheel`, which is passive by default and where `preventDefault()` is a no-op). Cleanup registered via `removeEventListener` in the effect return

**Issue B — Snapshot import stale state:**
- The import path in `applyImport` was calling `storage.saveSnapshots` directly, bypassing the `useSnapshots` hook entirely. Snapshots were persisted correctly but the in-memory `allSnapshots` state stayed stale, so the SnapshotBar UI did not reflect the imported snapshots until a page reload
- Fix: `ProjectsTab` now accepts an `onReplaceSnapshots` prop; `pages/index.tsx` passes `snapshotState.replaceAllSnapshots` (which was already built for exactly this purpose but had zero call sites). Storage and in-memory state now update atomically
- Orphan-snapshot fix: when the imported file has no `snapshots` key or an empty array, the code now explicitly clears existing snapshots (`replaceAllSnapshots([])`) rather than skipping the save. The import confirmation modal already authorizes replacement of all data including snapshots, so this aligns behavior with the modal text. Pre-v7.0 exports and legacy backups behave consistently

**Modified files:**
- Chart: `src/features/chart/SnapshotBar.tsx` (ref + wheel effect), `src/features/chart/__tests__/SnapshotBar.test.tsx` (+4 tests)
- Projects: `src/features/projects/ProjectsTab.tsx` (new `onReplaceSnapshots` prop, updated `applyImport`), `src/features/projects/__tests__/ProjectsTab.test.tsx` (+3 tests, updated `renderProjectsTab` default)
- Entry: `pages/index.tsx` (thread `snapshotState.replaceAllSnapshots` to `<ProjectsTab>`)
- Version and docs: `src/lib/version.ts`, `package.json`, `src/features/changelog/changelog-data.tsx`, `src/features/changelog/__tests__/ChangelogTab.test.tsx`

**Protected-file discipline:** `GanttChart.tsx`, `firestore-save-executor.ts`, `validation.ts`, `styles/globals.css` all have zero edits — verified via `git diff`.

**Tests:** 974 tests passing (up from 967 in v16.6), +7 net new. All gates green (tsc, test, lint, build).

---

## Version 16.6 (2026-04-19)
### Auth/Storage Security Audit Wave

**Security:**
- Centralized sign-out flow clears all in-memory AppData state (projects, releases, Export Attribution, legend labels, Prepared By, chart settings) on every sign-out path, including ToS-version-mismatch auto-signout. Closes the multi-account data-leak vector on shared browsers (findings A1-a, D4)
- Pending cloud writes are now cancelled (not flushed) at sign-out via new `cancelPendingSaves()` method, instead of committing stale edits with about-to-be-revoked credentials (A3)
- The switch-to-Cloud upload prompt now reads project count from AppDataContext in-memory state instead of directly from localStorage. Stale on-disk data from a previous user can no longer get silently uploaded to the current user's Firestore account (C3)
- ToS-version-mismatch auto-signout in AuthContext routes through the same centralized cleanup as user-initiated sign-out via a module-level callback registry (A6)
- Data-loss guard in AppDataContext now safely interacts with the centralized clear — previously it could preserve user A's data across a sign-out boundary (A1-b, C2)

**UX:**
- Header account pill gains a fourth state: **signed-in + local**. Avatar + first name + lock icon when the user is signed in but hasn't switched to Cloud. Clicking opens an account popover with "Switch to Cloud Storage" (navigates to Settings), "Sign Out", and "Cancel" (F2-d)
- Cloud→Local mode switch (while signed in with in-memory projects) now prompts: "Keep a local copy of your N cloud project(s)?" with **Keep Local Copy** and **Discard** buttons. Previously the switch silently persisted cloud data to localStorage (C4)
- Microsoft accounts whose display name comes back as "Last, First" now render their first name correctly in both signed-in pill states. Name-extraction logic extracted to `src/shared/utils/displayName.ts` as a shared single source of truth

**Fixes:**
- Concurrent sign-in popup collisions (`auth/cancelled-popup-request`) now show a clear message: "Another sign-in is already in progress. Please complete or cancel it first." (D1). Single-case surgical addition to `sanitizeFirebaseError` — 2 lines added, 0 deleted, no other edits to `validation.ts`
- Dead `ganttapp-has-uploaded-to-cloud` localStorage key removed. It was written but never read. A one-time migration `removeItem` runs during sign-out so existing v16.5 users get their browser cleaned up (E4)
- Terms of Service acceptance Firestore write now retries on next sign-in if the initial write fails. Previously a transient network error orphaned the user's local "accepted" state from a missing Firestore record, causing re-consent prompts in other SPERT Suite apps (TOS-WRITE-ORPHAN)

**Internal:**
- Two new module-level registries (`signOutCleanupRegistry`, `appDataResetRegistry`) bridge the AuthContext/StorageContext/AppDataContext provider layers without violating React's provider ordering. `AuthContext` can invoke `runSignOutCleanup()` from the ToS-failure path without importing `useStorage()`, and StorageContext's `performSignOutWithCleanup` can invoke `runAppDataReset()` without importing `useAppData()`
- New `cancelPendingSaves()` method on `GanttStorageService` interface. Local is a no-op; cloud clears the debounce timer and nulls pending data
- New `performSignOutWithCleanup()` on StorageContext. 8-step coordinated sequence: cancel pending cloud writes → clear in-memory state → dispose cloud service → reset storage mode key → swap to fresh local service → clear transition state → remove dead v16.5 key → firebase sign-out
- `clearAllData()` action on AppDataContext resets every state field; `isResettingRef` flag suppresses the save effect during the reset tick so cleared defaults are NOT written back to localStorage
- Save-executor error handler tightened: disposed service no longer re-queues `pendingData` on save error (A3-adjacent)

**Tests:** 967 tests passing (up from 931 in v16.5), +36 net new across 4 new test files and 3 modified. All gates green (tsc, test, lint, build). Protected files verified: `GanttChart.tsx` and `firestore-save-executor.ts` untouched; `validation.ts` shows exactly 2 added lines.

## Version 16.5 (2026-04-17)
### Hide SnapshotBar Scrollbar Chrome
- Fix: The horizontal scrollbar on the Gantt Chart's snapshot chip bar no longer renders as a gray bar overlaying the bottom of the chip buttons when a project has many snapshots. Scrolling by drag/wheel/keyboard still works unchanged; partially-visible chips at the right edge signal overflow
- Implementation: New `.snapshot-bar-scroll` CSS class in `styles/globals.css` applies `scrollbar-width: none` (Firefox) and `::-webkit-scrollbar { display: none }` (Chrome/Safari/Edge). Applied to the inner scroll viewport in `SnapshotBar.tsx`. Dropped the obsolete outer `height: 3rem` / `paddingBottom: 0.5rem` that v15.1 used to try to reserve space for the scrollbar
- Pattern: Matches the SPERT Scheduler v0.37.1 fix for the same class of issue on its scenario tab bar
- Tests: 914 tests pass (no new tests — visual CSS change only; existing `SnapshotBar.test.tsx` covers behavior)

## Version 16.4 (2026-04-17)
### Project Form Reflects Live Global Work Week + QRG Update
- Fix: The project form's Work Week selector now reflects the live global setting instead of a hardcoded Mon–Fri baseline when no project override exists. Changing Settings → Work Week (e.g. adding Saturday) now immediately shows as Mon–Sat on the Add Project form, not stale Mon–Fri
- API: New optional `fallbackDays` prop on `WorkWeekSelector`. Display priority is now `value ?? fallbackDays ?? [1,2,3,4,5]` — project override wins, else the caller-supplied live fallback, else the hardcoded default
- Wiring: `ProjectsTab` passes `fallbackDays={globalWorkDays}` so the project form's "no override" state always matches current global
- Docs: Updated `GanttApp_Quick_Reference_Guide.pdf` (repo root + `public/`) to the latest revision. The About tab links to the GitHub raw copy
- Tests: 4 new `WorkWeekSelector` fallback tests (fallback displayed, fallback preferred over Mon–Fri, value takes precedence, hardcoded fallback when both absent); 914 tests total, all passing

## Version 16.3 (2026-04-16)
### Work-Week Warnings Everywhere + Mon–Fri Default
- Default: `globalWorkDays` now initializes to `[1,2,3,4,5]` (Mon–Fri). First-time users and existing users whose stored data omits `globalWorkDays` receive the default automatically on first save. An explicitly-configured work week is preserved untouched
- Feature: Non-workday warnings now appear on **release list rows** (⚠ icon next to Start, Early, Late, Most Likely) with a hover tooltip
- Feature: Non-workday warnings now appear on **project list rows** (⚠ next to Finish Date) with a hover tooltip
- Feature: The **Project Finish Date** form input now shows an amber warning beneath it when the selected date falls outside the effective work week — parity with the release form
- Feature: **Chart date labels** (Start, Early, Late, Most Likely) render in amber bold when they fall on non-workdays, with an SVG `<title>` tooltip
- Feature: The **inline chart date editor** shows a non-workday warning beneath the input as you type, so you see the impact of an edit before saving
- Utility: New `DEFAULT_WORK_DAYS` constant exported from `validation.ts` — single source of truth for the Mon–Fri baseline, used as the initial state in `AppDataContext` and as the "Reset to default" target in Settings
- UX: Settings → Work Week description mentions the Mon–Fri default for new accounts; removed stale "(not persisted until you change it)" placeholder
- Threading: `workDays` prop added to `GanttChart` → `ChartReleaseBar`; `warning` prop added to `InlineDateEditor`
- Tests: 910 tests across 52 test files, all passing (2 test expectations updated for the new default behavior); TypeScript type-check clean (0 errors)

## Version 16.2 (2026-04-16)
### Default Legend Labels Editor + State-Model Refactor
- Feature: New "Default Legend Labels" section in Settings lets you customize the 5 global chart legend defaults (Solid Bar, Hatched Bar, Project Finish Date, Most Likely Finish, In Progress). Closes the v16.1 UX gap where globals were unreachable once any project existed
- UX: Settings inputs start empty with hardcoded defaults shown as HTML placeholders. Clearing an input reverts to the placeholder default — no explicit reset button
- UX: Chart legend scope hint updated to reference "Settings → Default Legend Labels" for global edits
- UX: Italic styling removed on overridden legend labels. The ↺ reset button is the sole visual indicator of an active project override — mixed-italic rows looked inconsistent
- UX: Per-project reset buttons and the scope hint are now excluded from the "Copy Chart as Image" capture via the existing `copy-image-button` pattern
- Data: State model refactor — uncustomized global labels are no longer stored literally. First-time users have no `legendLabels` entries in local/cloud storage until they customize. Existing customizations load and render identically to v16.1
- Types: `sanitizeLegendLabels` return type relaxed (all 5 fields optional); `AppData.legendLabels`, `FirestoreSnapshot.legendLabels`, `FirestoreUserSettings.legendLabels`, and `Snapshot.legendLabels` sub-fields now optional
- New constant: `DEFAULT_LEGEND_LABELS` exported from `validation.ts` — single source of truth for placeholders + rendering fallback
- Risk-1 mitigation: `handleSaveSnapshot` now builds `legendLabels` from `raw || DEFAULT_LEGEND_LABELS.key` so snapshots freeze the effective displayed label, never empty strings. Dedicated regression test in `useSnapshots.test.tsx`
- Wave 1 gate: `npx tsc --noEmit` enforced before the state-model refactor. Caught a third `legendLabels` type occurrence (Snapshot.legendLabels) the plan missed, and a latent test-wrapper typing issue in v16.1
- 908 tests across 52 test files, all passing (15 net new tests); TypeScript type-check clean (0 errors)

## Version 16.1 (2026-04-16)
### Per-Project Legend Label Overrides
- Feature: Each project can now override any of the five chart legend labels (Solid Bar, Hatched Bar, Project Finish Date, Most Likely Finish, In Progress). Global labels remain the baseline
- UX: Labels with project overrides render in italic with a ↺ reset button. One-line hint above the legend clarifies edit scope when a project is selected
- UX: Edits save to the current project when a project is selected; save globally when no project is selected. Edit boxes open with the effective value — project override if present, otherwise global
- Data: Per-project overrides persist in local and cloud storage; round-trip through JSON export/import; projects without overrides behave identically to v16.0
- Resolver: New `resolveLabel` utility — single source of truth for precedence (snapshot → project override → global). Used by both render path and edit UI so the two can never disagree
- Risk mitigation: `contentChanged` in `firestore-save-executor.ts` updated to compare `legendLabels` — prevents silent write-skip in cloud mode (same class as v12.5 reorder and v15.0 workDays bugs). 6 dedicated regression tests added
- 893 tests across 51 test files, all passing (49 net new tests); TypeScript type-check clean (0 errors)

## Version 16.0 (2026-04-16)
### Release Status (three-state) + Today's Date Label
- Feature: Replaced two-state completed toggle with three-state release status — Not Started, In Progress, and Complete — exposed via a segmented control in the release list
- Feature: Added a customizable In Progress bar color to Chart Settings and all 10 color presets (default: amber #f59e0b)
- Feature: Added today's date label above the Today vertical line on the Gantt chart, using the line's color and short-format date (e.g. "Apr 15")
- UX: In Progress legend entry appears on the chart when any release has in-progress status
- UX: The "In Progress" legend label is now editable in place, consistent with Solid Bar, Hatched Bar, Project Finish Date, and Most Likely Finish
- UX: Legend entries reorder left-to-right to match status progression: Completed → In Progress → Not Started (solid + hatched) → vertical lines
- UX: Chart legend wraps gracefully when many entries are visible (gap reduced, flex-wrap added)
- UX: Chart Settings color picker grid narrowed to fit the new In Progress swatch without adding a row
- Migration: Existing releases with `completed: true` automatically migrate to `status: 'complete'` on load at all four ingestion points (localStorage, Firestore, JSON import, snapshots). Snapshots migrate at read time — stored data is untouched until rewritten
- Risk mitigation: `releaseChanged` diff check updated to compare `status` instead of `completed` — without this, a status change in cloud mode wouldn't trigger a Firestore write (same class as v12.5 reorder / v15.0 workDays bugs); dedicated regression test added
- 844 tests across 51 test files, all passing (31 net new tests); TypeScript type-check clean (0 errors)

## Version 15.3 (2026-04-15)
### Security Audit Fixes
- Security: Sanitized Firestore-loaded snapshot names and release names in firestoreSnapshotToFlat() via sanitizeString(), matching existing project/release converter pattern
- Security: Replaced full error object logging with sanitized messages across 14 console.error() call sites (7 files); prevents Firestore paths and SDK internals from leaking to browser console
- Security: Added email format validation (@ check) in ShareDialog before Firestore lookup for immediate feedback on invalid input
- Audit scope: v15.0 work-week sanitization paths (6 ingestion points verified), v15.1 snapshot optimistic updates (sanitization chain verified), Firestore rules (document-level auth confirmed for new fields), general XSS/injection/secrets scan (no issues)

## Version 15.2 (2026-04-15)
### Refactoring & Label Fix
- Refactor: Extracted ReleaseFormFields component from ReleasesTab (506 → 360 LOC) for independent testability and reduced token cost
- UX: Unbolded parenthetical text in "Finish Date (Optional)" and "Work Week (Optional Override)" labels
- Code quality: Reviewed all post-v13.0 modules; audited all dependencies against 60-day stability window (no upgrades — all within window)
- 813 tests across 50 test files, all passing; TypeScript type-check clean (0 errors)

## Version 15.1 (2026-04-15)
### Snapshot Bar Fixes
- UX: Moved Save Snapshot and Delete Snapshot buttons to the left side of the snapshot bar so they are always visible without scrolling
- UX: Snapshots now sort newest-first so the most recent snapshot always appears immediately after "Current"
- Fix: Fixed horizontal scrollbar overlapping snapshot bar chips by adding padding for the scrollbar track
- Fix: Fixed cloud storage mode overwriting snapshots instead of accumulating them by using optimistic state updates (state-level bug — Firestore documents were always unique)
- Fix: Resolved all pre-existing TypeScript type-check errors in test files (missing ChartColors properties, spread argument types, type casts)
- 808 tests across 49 test files, all passing; TypeScript type-check clean (0 errors)

## Version 15.0 (2026-04-15)
### Work Week Configuration
- Feature: Added a global work-week setting in the Settings tab — pick which days of the week count as workdays using a toggleable 7-chip selector (S M T W T F S)
- Feature: Added a per-project work-week override in the Project form, falling back to the global default when not set
- UX: Release date fields in the Releases tab now show an amber warning when a date falls outside your work week; saves are still allowed — warnings are informational
- Component: New `WorkWeekSelector` shared component with accessible labels (aria-pressed, aria-label) and a "last chip disabled" invariant ensuring at least one day is always selected
- Data: Work-week data (`Project.workDays`, `AppData.globalWorkDays`) persists in both local and cloud storage and round-trips through JSON export/import
- Firestore: `workDays` field added to `ganttapp_projects/{projectId}`; `globalWorkDays` added to `ganttapp_settings/{uid}`. No security-rule changes required (document-level auth, not field-level)
- UX: Project form layout — work-week chips sit inline beside the finish date instead of on a separate row
- UX: Renamed "Project Finish Date" label to "Finish Date" and "Export" button to "Export All" for clarity
- Code quality: Fixed all pre-existing lint errors (8 issues across 6 files) — removed stale eslint directives, converted effect-based derived state to render-time derivation, replaced setState-in-effect with lazy initializers where SSR-safe

## Version 14.0 (2026-04-09)
- UX: Unified the header auth chip into a single click target. Clicking anywhere on the pill (avatar, name, or cloud icon) now opens an account popover when signed in to cloud storage
- UX: Account popover shows display name + email and exposes a Sign Out button directly from the header — no more navigating to Settings to sign out
- UX: Signed-out chip behavior unchanged: clicking anywhere on the pill opens the Settings tab to start the sign-in flow
- A11y: Chip is now a single `<button>` with `aria-haspopup`, `aria-expanded`, and a descriptive `aria-label`; Escape dismisses the popover
- Reliability: Sign Out uses a loading state with re-entry guards so the popover cannot be dismissed mid-await

## Version 13.9 (2026-04-05)
- **Legal** — Updated Terms of Service and Privacy Policy to v04-05-2026
- **Legal** — Added SPERT® AHP to list of covered apps
- **Legal** — Updated effective date to April 5, 2026

## Version 13.8 (2026-04-04)
- **UX** — Added storage & auth status chip in the upper-right header: shows a "Local" pill (with database icon) in local storage mode, and a user avatar initial + display name + cloud icon in cloud mode; clicking navigates to Settings

## Version 13.7 (2026-04-02)
- UX: Added amber warning banner on every app load when using local storage mode, reminding users to export their data; dismissible per session via "Got it" button
- Settings: New "Notifications" section with a checkbox to permanently suppress the local storage warning banner (visible only in local storage mode)

## Version 13.6 (2026-03-31)
- Legal: Updated Terms of Service and Privacy Policy (effective March 31, 2026); triggers re-consent for Cloud Storage users
- Legal: Updated canonical legal document URLs to spertsuite.com
- UI: Updated consent UI text to SPERT Suite branding
- UI: Added License link to footer

## Version 13.5 (2026-03-24)
- UX: Inline edit form on Releases tab — clicking Edit shows the form below the release instead of at the top of the page
- Chart: New "Show Months" toggle in Chart Settings renders abbreviated month labels and thin vertical separators
- Chart: Renamed "Show Project Finish Date" to "Show Finish Date" in Chart Settings
- Export: JSON export filename prefix changed from "gantt-data" to "ganttapp-export"
- UI: Improved footer spacing between copyright row and legal links

## Version 13.4 (2026-03-20)
- Legal: Updated Terms of Service and Privacy Policy (effective March 20, 2026); triggers re-consent for Cloud Storage users

## Version 13.3.1 (2026-03-16)
- UX: Updated first-run banner text to clarify browsewrap agreement

## Version 13.3 (2026-03-11)
- Infrastructure: Pinned Node.js target to v22 LTS; added engines field, .nvmrc, updated @types/node

## Version 13.2 (2026-03-11)
- Security: Added sanitizeString() to inline chart editing (release names and legend labels)
- Security: Sanitized Firestore-loaded project and release names in converters
- Security: Removed user email interpolation from sharing error messages
- Security: Sanitized raw Firestore error in cloud mode-switch via sanitizeFirebaseError()
- Security: Added maxLength to project name, release name, and share email inputs
- Security: Applied sanitizeString() to share email and duplicate release name at point of entry

## Version 13.1 (2026-03-11)
- Replaced all remaining window.confirm() calls with styled ConfirmDialog component (project delete, release delete, member removal, snapshot delete)
- Updated dependencies: @types/react 19.2.14, @vitejs/plugin-react 5.1.4, eslint 9.39.4, firebase 12.10.0, firebase-tools 15.9.1
- Synced package.json version to 13.1.0

## Version 13.0 (2026-03-11)
- Added Terms of Service and Privacy Policy links to persistent footer (browsewrap notice)
- Added first-run informational banner for new users (dismissible, non-blocking)
- Added clickwrap consent modal required before enabling Cloud Storage (checkbox + links)
- Added ToS acceptance record in Firestore (users/{uid}) with version tracking
- Added returning-user ToS version check on auth state change (sign-out on mismatch)
- Centralized version constants in src/lib/version.ts (APP_VERSION, TOS_VERSION, APP_ID)
- Added legal/ directory with reference copies of ToS and Privacy Policy PDFs
- Added README.md with Legal section
- Synced package.json version to 13.0.0

## Version 12.6 (2026-03-09)
- **Improvement** — Added copyright headers to all 117 human-authored source files (GNU GPL v3 attribution)
- **Improvement** — Strengthened LICENSE file with author attribution block and Section 7 additional terms (Attribution Preservation, UI Notice Preservation)

## Version 12.5 (2026-03-09)
- **Bug Fix** — Drag-and-drop release reordering now persists to Firestore in cloud mode (was silently lost on reload because diff-based saves only checked content fields, not array position)
- **Bug Fix** — Drag-and-drop project reordering now persists to Firestore in cloud mode (added `order` field to project documents)

## Version 12.4 (2026-03-08)
- **Docs** — Added Quick Start Guide section to the About tab with a downloadable PDF covering project creation, releases, chart reading, and snapshots

## Version 12.3 (2026-03-08)
- **Bug Fix** — Cloud sync no longer replaces local data with empty cloud results — guards added to both initial load and real-time sync to prevent silent data loss
- **Bug Fix** — “Skip — Connect Without Uploading” replaced with “Cancel” that stays in local mode, preventing data loss when cloud has no data
- **UX** — Cancelling the upload prompt during re-sign-in now reverts stored mode to local instead of switching to cloud without data

## Version 12.2 (2026-02-22)
- **Security** — Firebase error messages are now sanitized before display, preventing internal details (project IDs, collection paths) from leaking to the UI
- **Security** — Project `owner` field from Firestore is now sanitized with `sanitizeId()` to prevent injection of control characters or oversized strings
- **Security** — User profile data (displayName, email) is now sanitized with `sanitizeString()` before writing to Firestore (defense-in-depth)
- **Security** — Project names in error messages are now sanitized to prevent control character injection
- **Tests** — Added 10 new security tests: sanitizeFirebaseError (6), owner sanitization (2), StorageContext error handling (2). Total: 696 tests across 45 files

## Version 12.1 (2026-02-22)
- **Bug Fix** — “Skip — Connect Without Uploading” now correctly connects to cloud without uploading local data (was triggering upload)
- **Bug Fix** — Skipping the upload prompt now persists the cloud mode preference (was re-prompting on every reload)
- **Bug Fix** — Fixed `as any` type cast in cloud storage service (now uses proper `FirestoreSnapshot` type)
- **Refactor** — Created shared `ConfirmDialog` component for inline and modal confirmation dialogs, reducing code duplication across StorageSection and ProjectsTab
- **Tests** — Added 47 new tests: ConfirmDialog (13), StorageSection (30), StorageContext (4). Total: 686 tests across 45 files

## Version 12.0 (2026-02-22)
- **Architecture** — Cloud is now the source of truth: switching to local no longer downloads cloud data (one-way upload only)
- **Feature** — Existence-based dedup: re-uploading projects that already exist in the cloud are automatically skipped, preventing duplicates
- **Feature** — Post-upload cleanup dialog prompts users to clear local copies after successful cloud upload
- **Feature** — Smart re-sign-in: detects local projects on cloud mode restoration and prompts to upload or skip
- **Feature** — “Download All Projects as JSON” button in cloud mode for backup and portability
- **UX** — Sign-out no longer downloads data — flushes pending writes and switches to local mode cleanly
- **Robustness** — Network errors during upload are surfaced to the user instead of silently creating duplicate projects

## Version 11.3 (2026-02-21)
- **UX** — Cloud storage radio button now disabled until user signs in (was showing an error after click)
- **UX** — Sign-in buttons moved into the Storage section with helper text “Sign in to enable cloud storage and sharing”
- **Refactor** — AccountSection merged into StorageSection for a more intuitive settings layout

## Version 11.2 (2026-02-20)
- **Security** — Sharing functions now enforce owner-only access (prevents editors from adding/removing project members)
- **Security** — All user text inputs sanitized at point of entry via `sanitizeString()` (project names, release names, snapshot names, export attribution, Prepared By)
- **Security** — HTTP security headers added: X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy
- **UI** — Share button now only visible to project owners in cloud mode
- **UI** — Export attribution inputs now have `maxLength` enforcement

## Version 11.1 (2026-02-20)
- **Bug Fix** — export attribution now persists correctly in cloud mode (was lost on save/load)
- **Bug Fix** — “Prepared By” field can now be cleared to empty in cloud mode
- **Bug Fix** — changing export attribution now triggers cloud save
- **Refactor** — ChangelogTab converted to data-driven rendering (512 → ~50 LOC component + data file)
- **Refactor** — FirestoreGanttStorageService decomposed into focused modules (559 → ~280 LOC)
- **Refactor** — StorageContext switchMode logic extracted to standalone functions (217 → 105 LOC)
- **Refactor** — SettingsTab split into StorageSection, AccountSection, and ExportAttributionSection sub-components
- 35 new tests across 2 new test files; total test count: 616 across 40 files

## Version 11.0 (2026-02-20)
- Added Firebase Authentication with Google and Microsoft SSO (AuthContext)
- Added Firestore cloud storage backend (FirestoreDriver, FirestoreGanttStorageServiceImpl)
- Added StorageContext with local ↔ cloud mode switching and data migration
- Added Settings tab: storage mode selector, account management, export attribution
- Added real-time sync via Firestore onSnapshot with echo prevention (hasPendingWrites)
- Added project sharing with role-based access control (owner/editor/viewer) via ShareDialog
- Added Firestore security rules (firestore.rules)
- Added export attribution: name/identifier injected as _exportedBy in JSON exports
- Added origin and edit history on cloud-stored projects: _originRef records the account that created the project, and _changeLog keeps a rolling audit trail of edits (capped at 50 entries, oldest dropped)
- Updated About page with dual-storage messaging (Local Storage default, Cloud Storage optional)
- Tab order: Projects, Releases, Gantt Chart, Settings, About
- Provider hierarchy: AuthProvider > StorageProvider > ThemeProvider > AppDataProvider
- 581 tests across 38 test files, all passing

## Version 10.0 (2026-02-18)
- Added storage abstraction layer: StorageDriver and GanttStorageService interfaces
- Added LocalStorageDriver and LocalGanttStorageService (refactored from direct localStorage)
- Added StorageContext providing pluggable storage to the component tree
- Added Firebase SDK (firebase ^12.9.0) with conditional initialization
- Added .env.local.example template for Firebase configuration
- All snapshot operations now async via GanttStorageService
- AppDataContext consumes useStorage() instead of direct localStorage calls
- Zero functional changes — all existing features work identically
- 497 tests across 32 test files, all passing

## Version 9.0 (2026-02-16)
- Added import safety dialog: confirmation shown after file parse, before data apply
- Added customizable completed release color (completedBar property in ChartColors)
- Completed releases render as single solid bar from startDate to lateFinishDate (no hatching)
- Early Finish and Most Likely labels hidden for completed releases
- Added darkenColor() utility for computed hatched bar colors
- Hatched Bar color picker swatch now displays with SVG hatched pattern
- Color picker labels renamed for clarity (Today → Today's Date, etc.)
- 459 tests across 28 test files, all passing

## Version 8.0 (2026-02-13)
- Added optional Most Likely Finish Date per release (vertical line in hatched bar)
- Added global toggle: Show Most Likely Finish (in Chart Settings)
- Added configurable Most Likely line color with color picker
- Added click-to-edit inline on chart for Most Likely date
- Added editable Most Likely legend entry
- Smart label suppression for Most Likely date (40px threshold)
- All 10 color presets updated with Most Likely line color
- Snapshots capture Most Likely data per-release
- Fixed showTodayLine toggle persistence to localStorage
- Fixed onKeyPress (deprecated) to onKeyDown in ProjectsTab
- Fixed dark mode colors in ChartSettings preset buttons
- Fixed saveLabelEdit() to reject empty/whitespace-only labels
- Added shared validateReleaseDateChange() and formatDateLocale() utilities
- 447 tests across 26 test files, all passing

## Version 7.1 (2026-02-09)
- Internal refactoring for maintainability — zero functional changes
- Extracted 5 shared sanitization functions into validation.ts (DRY)
- Updated useChartCalculations hook with correct constants and displaySettings parameter
- Reduced GanttChart from 52 individual props to 9 grouped props
- Extracted ChartReleaseBar component from GanttChart (~150 LOC)
- Extracted useEffectiveChartProps hook for snapshot vs live data resolution
- Added 66 new tests across 6 test files
- 393 tests across 22 test files, all passing

## Version 7.0 (2026-02-09)
- Added Release Plan Snapshots: save read-only historical records of release plans
- Chip navigation bar above chart to toggle between Current and saved snapshots
- One-click snapshot creation with optional custom name
- Snapshots capture releases, chart colors, legend labels, project finish date, Prepared By
- Historical snapshots are fully read-only (inline editing disabled)
- Delete old snapshots with confirmation dialog
- Cascade delete: project deletion removes all its snapshots
- Export/Import includes snapshots in JSON file
- Separate localStorage key (ganttAppSnapshots) for data isolation
- Limits: 100 total snapshots, 50 per project, 2MB import file size cap
- Added Prepared By field in Chart Settings with show/hide toggle
- Fixed quarter label (Q4) overlapping year label
- Fixed horizontal scrollbar on Windows Chrome/Edge
- 322 tests, all passing

## Version 6.1 (2026-02-07)
- Added Row Spacing control in Chart Settings with S/M/L options (20px, 25px, 30px)
- Row height formula changed from barHeight * 2 to barHeight + rowSpacing
- Bar Height labels changed to S/M/L for compact display
- 320 tests, all passing

## Version 6.0 (2026-02-06)
- Added click-to-edit dates directly on chart (inline date picker with validation)
- Added configurable Bar Height in Chart Settings (Small/Medium/Large)
- Compact horizontal layout for PresetButtonGroup controls
- 289 tests, all passing

## Version 5.7 (2026-02-06)
- Added Duplicate Release (one-click cloning with auto-shifted dates)
- Added keyboard shortcuts: Escape (cancel), Ctrl/Cmd+S (save), Arrow keys (tab navigation)
- Added dark mode with light/dark/system toggle (ThemeContext)
- Theme stored in separate localStorage key (gantt-theme)
- All components updated with theme-aware styling
- 288 tests, all passing

## Version 5.6 (2026-02-03)
- Added comprehensive input sanitization for all user-provided and imported data
- Added sanitizeString(), sanitizeId(), isValidHexColor(), sanitizeColor() to validation.ts
- Added file size limit (1MB), array limits (50 projects, 500 releases) on import
- Added validateLoadedData() defense-in-depth for localStorage
- npm audit: 0 vulnerabilities

## Version 5.5 (2026-02-02)
- Upgraded Next.js from 15.5.11 to 16.1.6 (major version upgrade)
- Turbopack is now the default bundler (faster builds)
- Removed ESLint bridge packages (@eslint/compat, @eslint/eslintrc, @eslint/js) — eslint-config-next@16 exports native flat config
- Simplified eslint.config.mjs to use native Next.js 16 flat config directly
- Removed obsolete eslint config block from next.config.js
- Refactored project auto-selection from useEffect to computed value (fixes react-hooks/set-state-in-effect)
- Removed unused useEffect import from main page
- npm audit: 0 vulnerabilities — fully JFrog scan ready
- All 288 tests pass, build succeeds, lint clean

## Version 5.4 (2026-02-02)
- Upgraded Next.js from 14.2.35 to 15.5.11 (major version upgrade)
- Upgraded React from 18 to 19 and React DOM from 18 to 19
- Updated @types/react and @types/react-dom to v19
- Migrated Context.Provider to React 19 direct Context syntax
- Aligned eslint-config-next to 15.5.11 to match Next.js version
- Resolved all Next.js 14 CVEs (GHSA-h25m, GHSA-9g9p) by upgrading to 15.x
- All 288 tests pass on React 19 with zero code changes required

## Version 5.3 (2026-02-02)
- Upgraded ESLint from v8 to v9 to resolve moderate security vulnerability (GHSA-p5wg)
- Upgraded eslint-config-next from 14.0.4 to 15.1.7 for ESLint 9 compatibility
- Migrated to ESLint flat config format (eslint.config.mjs) for forward compatibility
- Added ESLint bridge packages (@eslint/js, @eslint/eslintrc, @eslint/compat)
- Fixed 21 unescaped entity lint errors across JSX components
- Changed lint command from "next lint" to "eslint ." for ESLint 9 support
- Reduced npm audit vulnerabilities from 5 to 1 (remaining: Next.js CVE that does not apply to Pages Router)

## Version 5.2 (2026-02-01)
- Expanded automated test suite from 157 to 288 tests across 19 test files
- Added tests for useProjects hook: CRUD operations, form state, cascade delete (23 tests)
- Added tests for useReleases hook: CRUD operations, validation, toggle operations (27 tests)
- Added tests for ProjectsTab component: rendering, form, edit/delete, navigation, validation (20 tests)
- Added tests for ReleasesTab component: rendering, project selection, form, toggles (18 tests)
- Added tests for UI components: Tabs, DragHandle, ColorSwatchPicker, GrayscaleSwatchPicker, PresetButtonGroup (34 tests)
- Added tests for static pages: AboutTab and ChangelogTab (9 tests)

## Version 5.1 (2026-01-29)
- Added automated test suite with 157 tests across 8 test files (Vitest + React Testing Library)
- Fixed date validation bug: invalid calendar dates (e.g., Feb 30, Month 13) are now rejected
- Fixed timezone inconsistency: date comparisons now use local timezone consistently
- Fixed potential ID collision by replacing Date.now() with unique ID generator
- Improved data import validation: projects and releases are now schema-validated on import
- Fixed chart rendering edge case when all release dates are identical
- Consolidated duplicate localStorage save effects in state management
- Removed unused useLocalStorage hook (dead code cleanup)
- Fixed date input placeholder styling: empty inputs show mm/dd/yyyy in light gray, entered values in dark color
- Copy chart as image button now excluded from captured images
- Improved inline "Releases for" dropdown styling on Releases tab

## Version 5.0 (2026-01-22)
- Complete architectural refactoring to Feature Modules pattern
- Extracted utilities, types, and components for better maintainability
- Reduced token usage for AI-assisted development by 75-85%
- Improved code organization with feature-based folder structure
- Created centralized context for state management
- All features work identically - zero functional changes for users

## Version 4.4 (2026-01-21)
- Enhanced Chart Settings with configurable display options
- Added Release Name Font Size control: Small (14px), Medium (16px), or Large (18px)
- Added Date Label Font Size control: Small (9px), Medium (11px), or Large (13px)
- Added Date Label Color control: grayscale swatches from light gray to black for better contrast
- Added Vertical Line Width control: Thin (2px), Medium (3px), or Thick (4px) for Today's Date and Project Finish Date lines
- Display controls positioned horizontally for better visibility
- Increased left margin space for release names and optimized chart layout
- Legend line segments now match vertical line width setting
- All display settings persist to localStorage and survive export/import

## Version 4.3 (2026-01-21)
- Added release visibility toggle: hide releases from chart while keeping them in the list
- Added completion status: mark releases as done to render them in green
- Enhanced Releases tab with "Show" checkbox and "Mark Done" button for each release
- Completed releases display in light green (solid) and forest green (hatched)

## Version 4.2 (2026-01-20)
- Added optional project finish date field (Projects tab)
- Renamed "Chart Color Settings" to "Chart Settings"
- Moved chart display toggles to Chart Settings section (cleaner exported images)
- Added project finish date vertical line visualization (bright green by default)
- Added quarter labels (Q2, Q3, Q4) to timeline above vertical gridlines
- Enhanced Chart Settings with toggle controls and finish date color picker

## Version 4.1 (2026-01-20)
- Removed "Gantt Chart:" label prefix from chart display (project name only)
- Added collapsible color settings section (collapsed by default)
- Made legend labels editable with localStorage persistence
- Enhanced About page formatting (bolded "GanttApp" in description)

## Version 4.0 (2026-01-19)
- Revert from Firebase to localStorage for better data persistence
- While Firebase provided cloud storage, anonymous authentication sessions expired unpredictably
- localStorage puts users in control - data persists until they choose to clear their browser cache
- Export/Import feature provides reliable backup mechanism

## Version 3.5 (2026-01-19)
- Add configurable chart colors with preset themes
- Users can now customize solid bar, hatched bar, and today's line colors
- Includes preset color themes: Classic Blue, Ocean Green, Purple Haze, Sunset Orange, Ruby Red

## Version 3.4 (2026-01-19)
- Add intelligent label hiding on Gantt chart to prevent overlapping date labels

## Version 3.3 (2026-01-19)
- Add real-time validation for project names, release names, and date logic

## Version 3.2 (2026-01-19)
- Add Change Log accessible via footer link

## Version 3.1 (2026-01-18)
- Fix timezone bug in date display

## Version 3.0 (2026-01-18)
- Initial release with Firebase integration
- Project and release management
- Gantt chart visualization with uncertainty ranges

## Version 2.1 (2026-01-17)
- Add copyright footer and GNU GPL v3 license

## Version 2.0 (2026-01-17)
- Add Export/Import functionality and copy chart as image

## Version 1.0 (2026-01-17)
- Initial release with localStorage, Projects, Releases, and Gantt chart
