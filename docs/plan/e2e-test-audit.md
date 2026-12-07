# E2e test audit

An analysis of every end-to-end test in [`tests/app/e2e/`](../../tests/app/e2e/) against the golden principle *A lean test base* ([golden-principles.md](../harness/golden-principles.md), rule 11) and [testing.md](../harness/testing.md#which-kind-of-test): **one e2e test per user flow (its happy path); variants of logic only in unit tests.**

Status: **approved** — the CEO approved the proposal and the recommendations of Q1–Q7 (2026-12-07). The [implementation](#implementation) is tasks T-107–T-115 of milestone [M12](milestones/M12-lean-and-fast-tests.md); nothing in the tests is changed by this file. **Done:** all nine area tasks are merged or in review (T-115 is the last, [#186](https://github.com/besnik/setlist/pull/186)).

## Summary

| | Today | After the proposal |
|---|---|---|
| E2e tests (Chromium, parameters expanded) | **405** in 49 files | **105** in 47 files (103 kept + 2 in a new `layout.spec.js`) |
| Time of the e2e tests on Chromium, one worker | **186 s** | **~70 s** (55 s of kept tests + ~11 s of merged checks + ~4 s layout sweep) |
| CI on `main`, `npm test` (Chromium + WebKit) | **~6 min** (job ~7 min) | **~2.5 min** (job ~3.5 min) — the e2e part scales with the time above (×0.38); installing the browsers (~1 min) stays |
| Unit tests | — | **about 16 new** (9 in new tests, 7 as cases in existing files); **67** e2e tests move to rules that unit tests **already** cover |

What happens to the 405 tests:

| Decision | Tests | Meaning |
|---|---|---|
| keep | 59 | Stays as it is |
| keep (merge host) | 44 | Stays and takes the checks of the tests merged into it |
| merge | 58 | Its checks become one or two lines in the host test of the same flow |
| merge (layout sweep) | 22 | Its 320 px check moves into the new `layout.spec.js` |
| to unit | 96 | A unit test covers the rule: 67 already exist, 29 need a new test or a case |
| delete | 126 | A duplicate, a variant of a mechanism tested once elsewhere, an edge case the principle does not ask for, or an exact design pixel |

The biggest groups of the cut: the ways of closing a screen or a dialog (×, Back, Escape, a tap outside — tested once per mechanism instead of on every screen), the failure paths on every screen (*Save fails*, *without storage*, *another tab*), the 320 px check of every screen (one sweep), and variants of logic that the domain unit tests already cover (file checks, import choices, chord conversion, autofill, swipe, columns, continue).

How the time was measured: `npx playwright test --project=chromium --workers=1` with the JSON reporter, on the agent container, all 405 passed in 3.2 min. CI numbers are from the CI runs of 2026-12-07 (main: `npm test` 6 min; the trial of a split CI in the open PR [#173](https://github.com/besnik/setlist/pull/173): Chromium 1.5 min and WebKit 3.75 min with 4 workers each).

## Criteria

Each test was read with its comment and the spec rule it names, then checked against the unit tests in [`tests/app/unit/`](../../tests/app/unit/) and the other e2e tests. The decision follows the golden principle and the table in [testing.md](../harness/testing.md#which-kind-of-test):

1. **Keep** a test when it is one of these:
   - **the happy path of a user flow** — one per flow (add a song, edit a setlist, play a setlist, import a file, …);
   - **security and escaping** — attack strings, the Content Security Policy, the video frame, markup in a link;
   - **offline and updates** — the service worker, the update notice, the video offline;
   - **stored data** — the repositories in a real IndexedDB (ADR [P-0009](../product/decisions/P-0009-song-storage.md) asks for real browsers), transactions *all or nothing*, upgrades, the user's data never replaced by the samples;
   - **a bug found in the past** — T-048 (a late `close` event), the double-Back race found by QA in [#70](https://github.com/besnik/setlist/pull/70), the conflict dialog that WebKit scrolled to its end ([#117](https://github.com/besnik/setlist/pull/117)), the dialog focus in Safari ([#66](https://github.com/besnik/setlist/pull/66));
   - **a browser API or browser layout that a unit test cannot reach** — the real clipboard, Web Share, the wake lock, `beforeunload`, the manifest report, the ChordPro sheet when lines wrap, CSS columns, `touch-action`.
2. **Merge** tests of one flow into one test of that flow: open, act, save, reload, close are checks along one path, not separate tests. The host test keeps its name; each merged check is a step (`test.step`) so a failure still says what broke.
3. **To unit** when the test checks a variant of logic — another input, a branch of a rule, a format detail, a markup detail. Most of these rules are **already** unit-tested (the target column says which test). Where the logic sits in UI code (where a screen closes to; which song follows a delete; what a share error leads to), the proposal moves it into a pure function first, as testing.md asks.
4. **Delete** when the test is a duplicate, a variant of a mechanism that is tested once elsewhere (closing a dialog, *Save fails*, *another tab*), a timing edge case without a bug behind it, or an exact pixel of the design (gutter, menu width) that the principle asks not to compare.
5. **320 px checks** of every screen go into one layout sweep — see [Q1](#q1-one-layout-sweep-instead-of-a-320-px-test-per-screen).

## Per file

Times are from the Playwright JSON report of one serial run on Chromium (`--project=chromium --workers=1`, 2026-12-07, 405 passed). *After* counts the tests that stay (keep and merge hosts); its time is the sum of the kept tests today, before the merged checks are added to them.

| File | Tests today → after | Time today → after (s) | Why |
|---|---|---|---|
| `add-song.spec.js` | 12 → 3 | 6.1 → 1.9 | Keep save, failure and the dialog; validation to unit; attack strings are swept elsewhere. |
| `add-to-setlist.spec.js` | 9 → 1 | 4.7 → 0.6 | One flow test; dialog markup is unit-tested; other-tab and failure variants go. |
| `ai-prompt.spec.js` | 8 → 2 | 3.4 → 0.8 | Flow and the real clipboard stay; closing and fallback variants go. |
| `app-shell.spec.js` | 6 → 3 | 1.2 → 0.6 | Theme, own assets and fonts stay; screen sizes go to the layout sweep. |
| `attack-strings.spec.js` | 4 → 4 | 3.5 → 3.5 | Security: all kept. |
| `backup.spec.js` | 12 → 3 | 4.8 → 1.3 | Backup and share flows stay; menu keys and empty file are unit-tested. |
| `chord-notation-setting.spec.js` | 4 → 1 | 1.3 → 0.7 | One flow test; the stored value check is unit-tested. |
| `chord-notation.spec.js` | 7 → 2 | 3.3 → 0.9 | Song view and list wiring stay; conversion variants are unit-tested. |
| `chordpro-sheet.spec.js` | 5 → 1 | 1.9 → 0.6 | Browser layout of wrapped lines stays as one test; CSS values go. |
| `columns.spec.js` | 7 → 1 | 3.3 → 0.4 | One flow test; the column count is unit-tested. |
| `continue.spec.js` | 7 → 1 | 3.3 → 0.6 | One flow test; the place rules are unit-tested. |
| `csp.spec.js` | 6 → 4 | 3.5 → 3.1 | Security: kept, the manifest check is a duplicate of install. |
| `delete-song.spec.js` | 7 → 1 | 3.3 → 0.6 | One flow test; closing and failure variants go. |
| `edit-setlist.spec.js` | 20 → 5 | 9.2 → 3.2 | Open, order, rename, delete and one failure path stay; close variants to unit. |
| `edit-song.spec.js` | 8 → 1 | 4.1 → 0.6 | One flow test; history and other-tab variants go. |
| `export-setlists.spec.js` | 9 → 1 | 5.1 → 0.6 | One flow test; empty state is unit-tested; share and closing are tested once elsewhere. |
| `export-song-setlist.spec.js` | 10 → 2 | 3.6 → 0.7 | Both export flows stay; menu, failure and deleted variants go. |
| `export-songs.spec.js` | 9 → 1 | 4.4 → 0.5 | One flow test; as export-setlists. |
| `font-size.spec.js` | 5 → 1 | 2.8 → 0.9 | One flow test; storage variants are unit-tested. |
| `german-spelled-names.spec.js` | 7 → 0 | 2.1 → 0.0 | All variants of input: unit-tested since T-106. |
| `import-conflicts.spec.js` | 13 → 2 | 7.5 → 1.2 | Conflict flow and the WebKit dialog bug stay; choices are import-plan rules. |
| `import.spec.js` | 16 → 2 | 9.9 → 0.9 | Import flow and all-or-nothing stay; file checks are unit-tested (saves 3.4 s on one test). |
| `install.spec.js` | 5 → 1 | 1.2 → 0.2 | Manifest and tags move to a Node unit test; the browser report stays. |
| `logging.spec.js` | 3 → 1 | 0.9 → 0.3 | One test; the screen lock warning joins wake-lock. |
| `offline.spec.js` | 4 → 4 | 4.4 → 4.4 | Offline and updates: all kept. |
| `paste-from-clipboard.spec.js` | 9 → 2 | 3.6 → 0.8 | Flow and the real clipboard stay; status variants are unit-tested. |
| `play-edit.spec.js` | 6 → 2 | 2.7 → 0.9 | Edit and delete from play mode stay; which song follows a delete to unit. |
| `play-setlist.spec.js` | 18 → 2 | 5.9 → 0.8 | Open and move stay; queue and close variants to unit; a timing test goes. |
| `play-swipe.spec.js` | 6 → 1 | 5.3 → 0.6 | One real-touch test; the decision is unit-tested. |
| `reset-data.spec.js` | 8 → 2 | 3.2 → 1.1 | Reset flow and the repository transaction stay. |
| `setlist-storage.spec.js` | 8 → 8 | 2.6 → 2.6 | Stored data in real IndexedDB: all kept. |
| `setlist.spec.js` | 17 → 3 | 5.8 → 1.1 | Open, empty-state tap and Play stay; markup and close variants to unit. |
| `setlists.spec.js` | 10 → 2 | 4.5 → 1.4 | Navigation and create stay; order and names are unit-tested. |
| `settings.spec.js` | 5 → 1 | 2.3 → 0.4 | One flow test; the direct address to unit. |
| `slovak-songs.spec.js` | 4 → 0 | 1.5 → 0.0 | Format rules are unit-tested; the 32 px check joins the layout sweep. |
| `smoke.spec.js` | 2 → 1 | 0.5 → 0.2 | One test. |
| `song-autofill.spec.js` | 17 → 3 | 6.0 → 1.1 | Paste, Undo and real input events stay; autofill rules are unit-tested. |
| `song-picker.spec.js` | 19 → 2 | 8.8 → 0.9 | One flow test and one close; order and limit rules are unit-tested. |
| `song-video.spec.js` | 4 → 0 | 3.1 → 0.0 | Link validation is unit-tested; the add-with-video flow joins video-block. |
| `song-view.spec.js` | 10 → 2 | 3.1 → 0.6 | Open/close flow and the direct address stay; markup to unit. |
| `songs.spec.js` | 3 → 1 | 0.8 → 0.3 | One test. |
| `storage.spec.js` | 4 → 4 | 1.9 → 1.9 | Stored data in real IndexedDB: all kept. |
| `transpose.spec.js` | 12 → 2 | 6.7 → 1.2 | Panel flow and stored transposition stay; panel rules are unit-tested. |
| `unreadable-chords.spec.js` | 7 → 1 | 2.5 → 0.3 | One flow test; play-mode markup is unit-tested. |
| `unsaved-changes.spec.js` | 16 → 9 | 8.3 → 5.8 | Two leave paths, the beforeunload and the two bugs stay. |
| `update-notice.spec.js` | 3 → 2 | 1.2 → 0.8 | Notice and the data-loss guard stay. |
| `video-block.spec.js` | 6 → 3 | 2.6 → 1.6 | Flow, offline and security stay. |
| `video-play-mode.spec.js` | 4 → 1 | 2.7 → 1.2 | One flow test; the setting is unit-tested. |
| `wake-lock.spec.js` | 4 → 1 | 1.4 → 0.4 | One test with the fake lock. |
| new `layout.spec.js` | 0 → 2 | 0 → ~4 | The 320 px and wide-screen checks of every screen in one place ([Q1](#q1-one-layout-sweep-instead-of-a-320-px-test-per-screen)). |
| **Total** | **405 → 105** | **186 → ~59** (+ the merged checks) | |

## Per test

Decision: **keep**, **keep (merge host)** — the test that takes the checks of the tests merged into it, **merge** (→ the host), **merge (layout sweep)**, **to unit** (the unit test that covers it; *exists* = already covers the rule, *extend* = add a case to an existing file, *new* = a new test), **delete**.

### `add-song.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| a new song is saved and still there after a reload | 1.0 | keep (merge host) | Main flow (add, save, reload) and stored data; takes the check that × after Save goes to the Songs screen. |  |
| after Save, the close button in the Song view goes to the Songs screen | 0.4 | merge | History after Save: one check in the flow test. | → a new song is saved… |
| after Save, Back in the Song view goes to the Songs screen | 0.4 | delete | Back variant of the same rule; the history mechanism is one. |  |
| Cancel saves nothing and goes back | 0.6 | delete | Covered by unsaved-changes "without changes, Cancel leaves the form". |  |
| the form remembers where it came from after Back, Forward and a reload | 0.5 | delete | Edge case of history state (Back, Forward, reload); `router.test.js` covers the move; no bug behind it. |  |
| the title is required | 0.4 | to unit | Variant of field validation; the rule is a pure function, the message markup is in `song-form-view.test.js`. | `song-fields.test.js` (exists) |
| a too long field is reported, not cut off | 0.5 | to unit | Same: maximum lengths and emoji counting are pure logic. | `song-fields.test.js` (exists) |
| a full storage keeps the text and shows the failure message | 0.5 | keep | Save fails in the song form: the one e2e of the failure path of a form (stored data); takes the "without storage" check. |  |
| without storage Save shows the failure message | 0.4 | merge | Second failure cause of the same path; one extra check. | → a full storage keeps… |
| the help opens and closes | 0.5 | keep (merge host) | The one e2e of a dialog closing (Close, Escape, tap outside); WebKit found a focus bug in dialogs (#66). Replaces the closing variants of other dialogs. |  |
| no sideways page scroll at 320 px with a long line | 0.4 | merge (layout sweep) | 320 px check: into the layout sweep. | → new `layout.spec.js` |
| attack strings in a new song are shown as text | 0.5 | delete | Duplicate of attack-strings.spec.js, which sweeps every field on every screen. |  |

### `add-to-setlist.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| Add to setlist opens the question with the setlists | 0.6 | keep (merge host) | Main flow: open the question, check and uncheck, Done; takes the Done test. |  |
| Done adds the song to checked setlists and removes it from unchecked ones | 0.6 | merge | Same flow, one test. | → Add to setlist opens… |
| Cancel, Escape, a tap outside and an unchanged Done change nothing | 0.8 | delete | Dialog closing is covered once (add-song help); "unchanged Done" is a variant — the domain decides which setlists change (`setlists.test.js`). |  |
| with no setlists the question shows the hint and Close | 0.4 | to unit | Pure markup of the question: "the Add to setlist question with no setlists has only Close". | `song-view.test.js` (exists) |
| a full setlist cannot be checked | 0.4 | to unit | Pure markup: the full setlist row is disabled (500). | `song-view.test.js` (exists) |
| Done for a song deleted in another tab changes nothing and shows the Songs screen | 0.5 | delete | Another-tab edge case; the repository handles a missing song (setlist-storage.spec.js). |  |
| Done leaves out a setlist deleted in another tab | 0.5 | delete | Covered by setlist-storage.spec.js "a setlist deleted meanwhile is not saved again". |  |
| a failed Done keeps the question open with the message | 0.6 | delete | Save fails variant of one more screen; the message is one component (`failure-message.test.js`). |  |
| Add to setlist fits a 320 px phone | 0.4 | merge (layout sweep) | 320 px check: into the layout sweep. | → new `layout.spec.js` |

### `ai-prompt.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| the link opens the AI prompt window | 0.3 | keep (merge host) | Main flow: open, Copy, "Copied"; takes the Copy test. |  |
| Copy to clipboard copies the prompt and reads Copied for 2 seconds | 0.4 | merge | Same flow. | → the link opens… |
| a refused clipboard selects the prompt | 0.5 | delete | Fallback variant (selects the prompt); edge case of the clipboard. |  |
| a missing clipboard selects the prompt | 0.5 | delete | Same. |  |
| Escape and a tap outside close the window | 0.5 | delete | Dialog closing is covered once (add-song help). |  |
| Back closes the window and the form stays | 0.4 | delete | Back with an open dialog is covered by unsaved-changes "Back with a help open closes it first". |  |
| Copy to clipboard writes the real clipboard | 0.4 | keep | Real browser clipboard API (Chromium only); no unit test can reach it. |  |
| the AI prompt fits 320 px | 0.4 | merge (layout sweep) | 320 px check: into the layout sweep. | → new `layout.spec.js` |

### `app-shell.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| the theme follows the system setting without a reload | 0.2 | keep | Browser media query; only a browser can check it. |  |
| fonts and all assets come from the app | 0.2 | keep | Offline and privacy: nothing is loaded from other sites. |  |
| a 320 px wide phone has no horizontal scroll | 0.2 | merge (layout sweep) | 320 px check: becomes the base of the layout sweep. | → new `layout.spec.js` |
| a wide screen shows one centered 720 px column | 0.3 | merge (layout sweep) | Becomes the wide-screen test of the layout sweep. | → new `layout.spec.js` |
| the side gutter is 16 px on phones and 24 px from 600 px | 0.2 | delete | Exact pixels of a design token; the golden principle avoids exact pixels the browser decides. |  |
| the fonts include Central European letters | 0.2 | keep | Font files are part of the app; a wrong subset breaks Slovak text. Cheap (0.2 s). |  |

### `attack-strings.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| attack strings typed into a plain song show as text everywhere | 0.9 | keep | Security and escaping. |  |
| attack strings typed into a chordpro song show as text everywhere | 0.9 | keep | Security: the ChordPro sheet is another render path. |  |
| a stored song with an attack string in its id shows as text and can be deleted | 0.9 | keep | Security: the id reaches addresses and attributes. |  |
| a Setlist file with attack strings imports as text | 0.7 | keep | Security: import of a foreign file, `__proto__`. |  |

### `backup.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| the More menu on the Songs screen opens and closes without doing anything | 0.4 | keep (merge host) | The one e2e of the More menu (open, close without a choice); takes Back and the browser closing it. |  |
| the More menu on the Setlists screen opens and closes without doing anything | 0.4 | delete | Second screen of the same component. |  |
| the menu works with the keys | 0.3 | to unit | Where the keys move the focus is pure logic in `ui/menu.js`, already unit-tested. | `menu.test.js` (exists) |
| Back and the browser closing the menu | 0.4 | merge | Android back gesture closes the menu: one check in the menu test. | → the More menu on the Songs screen… |
| the More button and the menu are placed as designed on a 320 px phone | 0.3 | delete | Exact pixels (240 px, 4 px below); design self-check, not a rule a user relies on. |  |
| Back up everything downloads every song and setlist | 0.5 | keep | Main flow of the backup and stored data (damaged records left out). |  |
| an empty songbook gives an empty backup | 0.5 | to unit | "an empty library is written as a file with two empty lists". | `library-file.test.js` (exists) |
| storage that cannot be read shows a message and writes nothing | 0.4 | delete | Failure variant; the message is one component. |  |
| Back up everything opens the share menu with the file | 0.4 | keep (merge host) | The one e2e of sharing a file (Web Share API on touch devices); takes "closed share menu". |  |
| a closed share menu does nothing else | 0.6 | merge | Same flow, one check. | → Back up everything opens the share menu… |
| a share menu failing with NotAllowedError downloads the file | 0.3 | to unit | Branch of logic by error name; move the decision out of `ui/files.js` into a pure function. | new: `files.test.js` (what a share error leads to) |
| a share menu failing with InvalidStateError downloads the file | 0.3 | to unit | Same. | new: `files.test.js` (same test) |

### `chord-notation-setting.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| the Chords section shows the three values, As written chosen | 0.2 | merge | Same screen, one test. | → a choice is saved… |
| a choice is saved at once and kept after a reload | 0.7 | keep (merge host) | Main flow of the setting and stored data (survives a reload). |  |
| a stored value that is not valid shows As written | 0.2 | to unit | The check of a stored value is unit-tested. | `chord-notation-setting.test.js` (exists) |
| the Chords section fits a 320 px phone | 0.2 | merge (layout sweep) | 320 px check: into the layout sweep. | → new `layout.spec.js` |

### `chord-notation.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| the key chips of every list follow the setting | 0.8 | merge | The wiring of the setting to lists: one list is enough in the e2e; the conversion is unit-tested. | → Back from Settings shows the list… |
| the Song view shows a german song in International notation | 0.4 | keep (merge host) | Main flow: the setting changes the Song view; takes play mode. |  |
| the Song view shows an international song in German notation, ambiguous chords as written | 0.4 | to unit | "ambiguous chords are shown as written". | `chord-notation.test.js` (exists) |
| a chordpro song and an unknown song in the Song view | 0.3 | to unit | Variants of format and notation. | `chord-notation.test.js` (exists) |
| a transposed song is converted after the transposition | 0.4 | to unit | "the conversion runs after the transposition". | `chord-notation.test.js` (exists) |
| play mode shows the songs in the chosen notation | 0.5 | merge | Play mode uses the same stage component: one check. | → the Song view shows a german song… |
| Back from Settings shows the list in the new notation with its scroll position | 0.5 | keep (merge host) | A list re-rendered in the new notation with its scroll kept: UI wiring; takes the key chip check. |  |

### `chordpro-sheet.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| chords stay above their syllables on a 320 px phone, also when lines wrap | 0.6 | keep (merge host) | Browser layout of the ChordPro sheet when lines wrap: only a browser can check it, and WebKit renders it differently. Takes the whole-word and margin checks. |  |
| a word with a chord inside stays whole when the line wraps | 0.5 | merge | Same layout, one more check. | → chords stay above… |
| verse marks stand in the margin, level with the first line | 0.2 | merge | Same layout, one more check. | → chords stay above… |
| chords, lyrics and the comment have their styles | 0.3 | delete | CSS values (weight, color); the markup classes are in `chordpro-sheet.test.js`. |  |
| the font size changes the whole ChordPro sheet only | 0.3 | delete | Font size flow is covered by font-size.spec.js; the sheet uses the same variable. |  |

### `columns.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| the Columns toggle switches between one column and columns | 0.4 | keep (merge host) | Main flow of columns; takes the whole blocks, the remembered choice and leaving the screen. |  |
| blocks stay whole and the page scrolls | 0.4 | merge | CSS columns break inside a block only in a browser: one check. | → the Columns toggle switches… |
| the number of columns follows the blocks and the longest line | 0.4 | to unit | "never more columns than blocks"; the longest line is measured in the browser, but the decision is pure. | `columns.test.js` (exists) |
| the columns follow the font size and the window width | 0.9 | to unit | "as many columns as fit"; the resize wiring is a variant. | `columns.test.js` (exists) |
| the choice is remembered and shared with play mode | 0.5 | merge | Reload and play mode: one check each in the flow. | → the Columns toggle switches… |
| no toggle on a phone in portrait | 0.3 | to unit | A narrow window fits one column: pure decision. | `columns.test.js` (exists) |
| leaving a Song view with columns keeps the other screens at 720 px | 0.4 | merge | One check that the 720 px limit returns. | → the Columns toggle switches… |

### `continue.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| Continue leads back to the song play mode was left at | 0.6 | keep (merge host) | Main flow of Continue; takes the reload. |  |
| the place survives a reload; a row plays from its song | 0.5 | merge | Stored data: one check in the flow. | → Continue leads back… |
| leaving on the last song with the close button gives Play | 0.4 | to unit | The last song gives no place: pure rule. | `resume.test.js` (exists) |
| leaving on the last song with Back gives Play | 0.4 | delete | Variant of the same rule. |  |
| leaving on the last song with Escape gives Play | 0.4 | delete | Variant of the same rule. |  |
| a place expires after 12 hours | 0.5 | to unit | "a place lives for 12 hours". | `resume-repository.test.js` (exists) |
| a damaged place or a missing song gives Play | 0.5 | to unit | "damaged stored text gives no places". | `resume.test.js` (exists) |

### `csp.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| the page carries the policy before its script | 0.2 | merge | Security: one check before the attack test. | → an injected script does not run |
| using every screen causes no violation | 1.7 | keep | Security: the policy does not break the app. |  |
| the service worker still installs | 0.6 | keep | Offline under the policy. |  |
| the browser still reads the manifest | 0.2 | delete | Duplicate of install.spec.js "Chromium reads the manifest without errors" (same page with the same policy). |  |
| the video player loads, other frames are blocked | 0.4 | keep | Security: frames allowed and blocked. |  |
| an injected script does not run | 0.4 | keep (merge host) | Security. |  |

### `delete-song.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| a deleted song is gone, also after a reload and by Back | 0.6 | keep | Main flow and stored data (a sample song does not come back). |  |
| Cancel in the delete question keeps the form | 0.5 | delete | Dialog closing is covered once. |  |
| Escape in the delete question keeps the form | 0.5 | delete | Same. |  |
| a tap outside in the delete question keeps the form | 0.5 | delete | Same. |  |
| a failed delete keeps the form and shows the failure message | 0.6 | delete | Save fails variant; covered by the song form test. |  |
| without storage Delete shows the failure message | 0.4 | delete | Same. |  |
| an empty songbook shows its empty state | 0.3 | to unit | "the empty states: no match, and no songs at all". | `songs.test.js` (exists) |

### `edit-setlist.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| Edit opens the Edit setlist screen with the songs and their buttons | 0.5 | keep (merge host) | Main flow: open the screen; takes the close by the back button. |  |
| The back button shows the setlist again | 0.4 | merge | One way to close in the flow. | → Edit opens… |
| Back shows the setlist again | 0.3 | delete | Variant of closing. |  |
| Escape shows the setlist again | 0.3 | delete | Variant of closing. |  |
| The back button after a direct address shows the setlist | 0.3 | to unit | Branch of logic (opened from a screen or by address); see Open questions Q3. | new: `routes.test.js` (where a screen closes to) |
| Escape after a direct address shows the setlist | 0.3 | delete | Variant of the same branch. |  |
| an unknown setlist shows the Setlists screen | 0.3 | to unit | Which screen a missing record leads to. | new: `routes.test.js` (same test) |
| move up and move down save at once and keep the focus | 0.7 | keep (merge host) | Main flow: changes saved at once, focus kept; takes remove and the scroll check. |  |
| remove saves at once and moves the focus to the next row | 0.8 | merge | Same flow; one more check (focus to the next row). | → move up and move down… |
| a change keeps the scroll position | 0.4 | merge | One `expectNear` check in the flow (T-080). | → move up and move down… |
| rename saves the name with the name question | 0.7 | keep | Flow: rename with the name question (and the name as plain text). |  |
| delete removes the setlist and shows the Setlists screen | 0.6 | keep | Flow: delete a setlist. |  |
| delete after a direct address shows the Setlists screen | 0.3 | to unit | Branch of where to close. | new: `routes.test.js` (same test) |
| a move of a setlist deleted in another tab shows the Setlists screen | 0.4 | delete | Another-tab edge case. |  |
| a remove of a setlist deleted in another tab shows the Setlists screen | 0.4 | delete | Same. |  |
| a rename of a setlist deleted in another tab shows the Setlists screen | 0.5 | delete | Same. |  |
| a failed change shows the message until the next change | 0.8 | keep | The one e2e of Save fails for screens that save at once (stored data); takes "without storage". |  |
| without storage every change fails with the message | 0.4 | merge | Second failure cause of the same path. | → a failed change shows… |
| after an update in another tab a change fails with the message | 0.4 | delete | The update notice is covered by update-notice.spec.js. |  |
| the Edit setlist screen fits a 320 px phone | 0.3 | merge (layout sweep) | 320 px check: into the layout sweep. | → new `layout.spec.js` |

### `edit-song.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| an edited song is saved and still there after a reload | 0.6 | keep | Main flow and stored data. |  |
| after Save, the close button in the Song view goes to the Songs screen | 0.4 | delete | History after Save is checked once (add-song). |  |
| after Save, Escape in the Song view goes to the Songs screen | 0.4 | delete | Same. |  |
| after Save, Back in the Song view goes to the Songs screen | 0.4 | delete | Same. |  |
| Save without changes keeps the edited time | 0.5 | to unit | "Nothing changed" is a compare of two songs: pure logic. | `song-fields.test.js` / `songs.test.js` (extend) |
| the edit address of an unknown song shows the Songs screen | 0.2 | to unit | Where a missing record leads. | new: `routes.test.js` (same test as edit-setlist) |
| Cancel saves nothing and shows the song | 0.8 | delete | Covered by unsaved-changes; the direct address branch goes to the routes unit test. |  |
| a song deleted in another tab is saved again | 0.8 | delete | Covered by storage.spec.js "a song deleted elsewhere is saved again by an edit". |  |

### `export-setlists.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| Export setlists… opens the screen with all setlists unchecked | 0.6 | merge | Same flow, one test. | → Export downloads the checked setlists… |
| Export downloads the checked setlists with their songs and closes the screen | 0.6 | keep (merge host) | Main flow: choose setlists and download the file (stored data out). |  |
| a setlist deleted meanwhile is left out | 0.7 | delete | Another-tab edge case. |  |
| Cancel, Escape and Back close the screen | 0.9 | delete | Closing of a selection screen is checked once (song picker). |  |
| no setlists shows "No setlists yet." | 0.2 | to unit | "the empty state". | `export-setlists-view.test.js` (exists) |
| storage that cannot be read shows a message and writes nothing | 0.3 | delete | Failure variant. |  |
| the screen fits a 320 px phone | 0.3 | merge (layout sweep) | 320 px check: into the layout sweep. | → new `layout.spec.js` |
| a shared file closes the screen | 0.6 | delete | Sharing is checked once (backup); the screen only closes after it. |  |
| a closed share menu keeps the screen open | 1.0 | delete | Same. |  |

### `export-song-setlist.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| the More menu of the Setlist screen holds Export setlist and closes without doing anything | 0.3 | delete | The menu component is checked once (backup); the item is checked in the export test. |  |
| the More menu of the Song view holds Export song and closes without doing anything | 0.3 | delete | Same. |  |
| the More button is placed at the right of the heading on a 320 px phone | 0.3 | delete | Exact pixels of a design self-check. |  |
| Export setlist downloads the setlist with its songs in its order | 0.4 | keep | Flow: export one setlist (file name, order). |  |
| an empty setlist is exported with no songs | 0.4 | to unit | Writing a file with an empty setlist: pure logic. | `library-file.test.js` (extend) |
| Export song downloads the song; play mode has no More button | 0.4 | keep | Flow: export one song. |  |
| Export setlist: storage that cannot be read shows a message and writes nothing | 0.4 | delete | Failure variant. |  |
| Export song: storage that cannot be read shows a message and writes nothing | 0.4 | delete | Failure variant. |  |
| Export setlist of a deleted one writes nothing and shows the Setlists screen | 0.4 | delete | Another-tab edge case. |  |
| Export song of a deleted one writes nothing and shows the Songs screen | 0.4 | delete | Same. |  |

### `export-songs.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| Export songs… opens the screen with all songs unchecked | 0.6 | merge | Same flow. | → Export downloads the checked songs… |
| Export downloads the checked songs and closes the screen | 0.5 | keep (merge host) | Main flow (search keeps a checked song, the file in the Songs screen's order). |  |
| a song deleted meanwhile is left out | 0.5 | delete | Another-tab edge case. |  |
| Cancel, Escape and Back close the screen | 1.0 | delete | Closing of a selection screen is checked once (song picker). |  |
| an empty library shows "No songs yet." | 0.2 | to unit | "the empty states". | `export-songs-view.test.js` (exists) |
| storage that cannot be read shows a message and writes nothing | 0.3 | delete | Failure variant. |  |
| the screen fits a 320 px phone | 0.2 | merge (layout sweep) | 320 px check: into the layout sweep. | → new `layout.spec.js` |
| a shared file closes the screen | 0.4 | delete | Sharing is checked once (backup). |  |
| a closed share menu keeps the screen open | 0.8 | delete | Same. |  |

### `font-size.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| A− and A+ change the song text within 12–32 px | 0.9 | keep (merge host) | Main flow; takes "kept across songs and a reload". |  |
| the font size is kept across songs and a reload | 0.7 | merge | Stored data: one check in the flow. | → A− and A+ change… |
| an invalid stored size shows 16 px | 0.2 | to unit | The repository validates the stored size. | `font-size.test.js` (exists) |
| the buttons work when storage is not allowed | 0.4 | to unit | "without storage the size is kept in memory and nothing throws". | `font-size.test.js` (exists) |
| the bar and the largest text fit a 320 px phone | 0.5 | merge (layout sweep) | 320 px at 32 px: into the layout sweep. | → new `layout.spec.js` |

### `german-spelled-names.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| the Song view shows spelled names with as-written | 0.2 | to unit | "German spelled names are shown as written…"; the e2e of the notation flow stays in chord-notation.spec.js. | `chord-notation.test.js` (exists) |
| play mode shows spelled names with as-written | 0.3 | delete | Same rule, play mode uses the same component. |  |
| the Song view shows spelled names with international | 0.3 | to unit | Variant of input. | `chord-notation.test.js` (exists) |
| play mode shows spelled names with international | 0.3 | delete | Same. |  |
| the Song view shows spelled names with german | 0.3 | to unit | Variant of input. | `chord-notation.test.js` (exists) |
| play mode shows spelled names with german | 0.3 | delete | Same. |  |
| a transposed song moves its spelled names | 0.5 | to unit | Spelled-name cases moved there with T-106. | `transpose.test.js` (exists) |

### `import-conflicts.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| the question about a song with the same id, and Keep both | 0.5 | keep (merge host) | Main flow of a conflict (question, Keep both); WebKit found that the dialog scrolled to its end (#117). |  |
| Replace mine for a song with the same name | 0.4 | to unit | The choices are rules of the import plan, 28 unit tests. | `import-plan.test.js` (exists) |
| Keep both twice, then Skip, for the same file | 0.9 | to unit | Same. | `import-plan.test.js` (exists) |
| a setlist in conflict: Replace mine and Keep both | 0.7 | to unit | Same. | `import-plan.test.js` (exists) |
| Cancel closes the question and saves nothing | 0.6 | delete | Dialog closing is covered once. |  |
| Escape closes the question and saves nothing | 0.6 | delete | Same. |  |
| a tap outside closes the question and saves nothing | 0.6 | delete | Same. |  |
| the browser closes the question and saves nothing | 0.5 | delete | Same. |  |
| Back closes the question and saves nothing | 0.6 | delete | Same. |  |
| a long list on a small screen | 0.7 | keep | A WebKit-specific bug was found here (#117: the dialog opened scrolled to the focused button); takes the 320 px check. |  |
| the question on a 320 px phone | 0.5 | merge | Same dialog on a small screen. | → a long list on a small screen |
| a change in another tab while the question is open | 0.4 | to unit | The plan is matched again with the choice: pure logic. | `import-plan.test.js` (extend) |
| full storage after the question saves nothing | 0.5 | delete | All-or-nothing saving is checked in import.spec.js. |  |

### `import.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| closing the file chooser without a file does nothing | 0.6 | delete | Edge case; the browser's `cancel` event is in tech-debt.md. |  |
| a file larger than 20 MB shows its message and saves nothing | 3.4 | to unit | File checks are pure; this one test costs 3.4 s. | `library-file.test.js` (exists) |
| a file not JSON shows its message and saves nothing | 0.4 | to unit | Variant of the file check; the messages are in `import-message.test.js`. | `library-file.test.js` (exists) |
| a file JSON without the marker shows its message and saves nothing | 0.4 | to unit | Same. | `library-file.test.js` (exists) |
| a file without the list of setlists shows its message and saves nothing | 0.4 | to unit | Same. | `library-file.test.js` (exists) |
| a file of a newer file version shows its message and saves nothing | 0.4 | to unit | Same. | `library-file.test.js` (exists) |
| a file with too many songs shows its message and saves nothing | 0.5 | to unit | Same. | `library-file.test.js` (exists) |
| a file with too many setlists shows its message and saves nothing | 0.4 | to unit | Same. | `library-file.test.js` (exists) |
| a file with nothing usable shows its message and saves nothing | 0.4 | to unit | "a file with nothing usable is refused as empty". | `library-file.test.js` (exists) |
| a file that cannot be read shows a message | 0.4 | delete | Edge case of the browser's file reader. |  |
| new songs are added, the same songs skipped, damaged ones left out | 0.5 | keep (merge host) | Main flow of the import (cases A, C, E, damaged records) and stored data; takes the setlists of the file. |  |
| the setlists of the file point to their songs | 0.5 | merge | The flow test imports a setlist too; the cases are in `import-plan.test.js`. | → new songs are added… |
| a damaged stored record keeps its id to itself | 0.5 | to unit | Rule of the plan. | `import-plan.test.js` (exists) |
| importing the device own backup imports nothing | 0.4 | to unit | "Nothing to import" is a result of the plan. | `import-plan.test.js` (exists) |
| storage that is not allowed shows the save failure | 0.3 | delete | Failure variant. |  |
| full storage saves nothing of the import | 0.4 | keep | Stored data: one transaction, all or nothing, only in a real IndexedDB (ADR P-0009). |  |

### `install.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| the manifest has the permanent id, scope and start address | 0.2 | to unit | Reads a JSON file: no browser needed. | new: `manifest.test.js` |
| the manifest names the app and opens it in its own window | 0.2 | to unit | Same. | new: `manifest.test.js` |
| the manifest icons load and have the stated sizes | 0.3 | to unit | Icon sizes from the PNG header in Node. | new: `manifest.test.js` |
| the page has the iPhone home screen icon and title | 0.3 | to unit | Tags in `index.html`. | new: `manifest.test.js` |
| Chromium reads the manifest without errors | 0.2 | keep | Only the browser reports manifest problems. |  |

### `logging.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| start-up logs one info line with the version | 0.3 | keep (merge host) | Logging wiring (ADR P-0007); takes the uncaught error. |  |
| an error nothing else caught is logged as an error | 0.3 | merge | Same console, one test. | → start-up logs… |
| an unexpected screen lock failure is logged as a warning | 0.3 | merge | Merged with the wake-lock test, which fakes the lock anyway. | → wake-lock: the Song view holds the screen lock… |

### `offline.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| works offline after the first visit | 0.9 | keep | Offline. |  |
| a new version is used after all pages are closed and the app opened again | 2.2 | keep | Updates. |  |
| a failed update keeps the current version | 1.0 | keep | Updates. |  |
| the dev server runs without a service worker | 0.3 | keep | Development; cheap. |  |

### `paste-from-clipboard.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| Paste from clipboard fills the empty form | 0.5 | keep (merge host) | Main flow; takes Paste again. |  |
| the clipboard text is pasted as read | 0.4 | to unit | Variant of input. | `song-autofill.test.js` (exists) |
| Paste again asks before it replaces the text | 0.6 | merge | One check in the flow. | → Paste from clipboard fills… |
| an empty clipboard pastes nothing | 0.5 | to unit | Status texts of the start block. | `start-block.test.js` (exists) |
| a refused read pastes nothing | 0.4 | to unit | Same. | `start-block.test.js` (exists) |
| a missing clipboard API pastes nothing | 0.3 | to unit | Same. | `start-block.test.js` (exists) |
| a clipboard message does not block Save | 0.4 | delete | Edge case. |  |
| Paste from clipboard reads the real clipboard | 0.3 | keep | Real clipboard API (Chromium only). |  |
| the paste buttons fit 320 px | 0.3 | merge (layout sweep) | 320 px check: into the layout sweep. | → new `layout.spec.js` |

### `play-edit.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| Save shows the same song with the changes, then × closes as usual | 0.4 | keep | Flow: edit the current song from play mode. |  |
| Save without changes shows the same song, then Back closes | 0.4 | delete | Variant. |  |
| Cancel and Escape show the same song again | 0.5 | delete | Variant; Escape after the discard question is covered by unsaved-changes. |  |
| Delete moves on to the next song, then Back leaves play mode | 0.5 | keep | Flow: delete from play mode. |  |
| Delete of the last song shows the one before it | 0.4 | to unit | Branch of logic; move the choice out of `play-screen.js`. | new: which song shows after a delete (pure function) |
| Delete of the only song ends play mode | 0.4 | to unit | Same. | new: same test |

### `play-setlist.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| a play address shows that song at its place, also after a reload | 0.4 | keep (merge host) | Main flow; takes the reload. |  |
| a ChordPro song shows its chord sheet | 0.2 | delete | The sheet is the same component as in the Song view. |  |
| Next and Previous move through the setlist and stop at its ends | 0.5 | keep (merge host) | Main flow; takes the arrow keys and closing after several moves. |  |
| a setlist of one song has both buttons disabled | 0.2 | to unit | Both buttons disabled for `1 / 1`: pure markup. | new: `play-view` or play-bar markup test |
| quick taps on Next are never lost | 0.3 | delete | Timing edge case without a bug (golden principle: no timing edge cases). |  |
| the arrow keys move, a modifier does nothing, the focus stays | 0.3 | merge | One key press in the flow; the modifier is a variant. | → Next and Previous move… |
| the close button returns to the Setlist screen after several moves | 0.3 | merge | The address is replaced on a move, so × after moves goes back: one check. | → Next and Previous move… |
| Escape returns to the Setlist screen after several moves | 0.4 | delete | Variant of closing. |  |
| Back returns to the Setlist screen after several moves | 0.3 | delete | Variant of closing. |  |
| the close button after a direct address shows the Setlist screen | 0.3 | to unit | Branch of logic. | new: `routes.test.js` (where a screen closes to) |
| Escape after a direct address shows the Setlist screen | 0.2 | delete | Variant. |  |
| an unknown setlist or a song not in it shows the right screen | 0.3 | to unit | Where a missing record leads. | new: `routes.test.js` (same test) |
| a damaged song is left out of the queue | 0.3 | to unit | The queue is built in the domain. | `setlists.test.js` (extend) |
| a change in another tab counts from the next move | 0.3 | delete | Another-tab edge case. |  |
| a move after the song or the setlist is gone shows the queue's screen | 0.4 | delete | Another-tab edge case. |  |
| the font size stays across moves and is shared with the Song view | 0.5 | delete | Font size is covered by font-size.spec.js; this test was flaky in WebKit (T-069). |  |
| play mode holds one screen lock across moves | 0.4 | merge | One check of play mode in the wake-lock test. | → wake-lock: the Song view holds the screen lock… |
| the play bar fits a 320 px phone | 0.3 | merge (layout sweep) | 320 px check: into the layout sweep. | → new `layout.spec.js` |

### `play-swipe.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| a swipe left shows the next song, a swipe right the one before | 0.6 | keep (merge host) | Main flow of the swipe with real touches; takes the vertical scroll. |  |
| a short or a mostly vertical move does not change the song | 0.9 | to unit | The decision (60 px, mostly sideways) is unit-tested. | `swipe.test.js` (exists) |
| no swipe past either end | 1.1 | delete | Same as the disabled buttons at the ends. |  |
| a second finger cancels the swipe | 0.8 | to unit | Unit-tested; Chromium cancels it itself. | `swipe.test.js` (exists) |
| a move from the top bar or the play bar is not a swipe | 0.9 | to unit | "a move from an ignored part is no swipe". | `swipe.test.js` (exists) |
| a vertical move scrolls the song text | 1.0 | merge | `touch-action` is CSS: one check in the flow. | → a swipe left shows… |

### `reset-data.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| the Data section shows the text and Reset data… | 0.2 | merge | Same screen. | → Reset brings back… |
| cancelling the question changes nothing | 0.7 | delete | Dialog closing is covered once. |  |
| Reset brings back the sample data and keeps the font size | 0.8 | keep (merge host) | Main flow and stored data. |  |
| Reset from Settings opened by its address shows the Songs screen | 0.3 | to unit | Where a screen closes to. | new: `routes.test.js` (same test) |
| full storage resets nothing and shows the message | 0.4 | delete | Covered by "resetLibrary … all or nothing" (the same repository call). |  |
| storage that is not allowed shows the message | 0.3 | delete | Failure variant. |  |
| resetLibrary clears damaged records and is all or nothing | 0.4 | keep | Stored data: one transaction in a real IndexedDB (ADR P-0009); takes the refused storage. |  |
| resetLibrary rejects when storage is not allowed | 0.2 | merge | Same call, second failure. | → resetLibrary clears damaged… |

### `setlist-storage.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| a new install gets the sample setlist, once | 0.4 | keep | Stored data (ADR P-0009: the wrapper is tested in real browsers). |  |
| an upgrade from version 1 keeps the songs and adds no setlist | 0.3 | keep | Stored data: upgrade of the database. |  |
| changes through the setlist repository survive a reload | 0.4 | keep | Stored data. |  |
| a damaged setlist is left out and stays stored | 0.2 | keep | Stored data; takes the logging check of setlists.spec.js. |  |
| without storage the sample setlist shows and a change fails | 0.3 | keep | Stored data. |  |
| a deleted song is gone from every setlist | 0.5 | keep | Stored data. |  |
| a failed change of several setlists saves none of them | 0.2 | keep | Stored data: one transaction. |  |
| a full setlist does not get the song; only changed setlists are written | 0.3 | keep | Stored data: only changed setlists are written. |  |

### `setlist.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| a row opens the setlist with its songs in order | 0.4 | keep (merge host) | Main flow; takes the back button. |  |
| the back button returns to the Setlists screen | 0.3 | merge | One way to close in the flow. | → a row opens the setlist… |
| Back returns to the Setlists screen | 0.3 | delete | Variant of closing. |  |
| Escape returns to the Setlists screen | 0.3 | delete | Variant of closing. |  |
| the back button after a direct address stays in the app | 0.3 | to unit | Branch of logic. | new: `routes.test.js` (where a screen closes to) |
| Escape after a direct address stays in the app | 0.3 | delete | Variant. |  |
| an unknown setlist shows the Setlists screen | 0.3 | to unit | Where a missing record leads. | new: `routes.test.js` (same test) |
| an empty setlist shows the empty state, its name as text | 0.2 | to unit | "an empty setlist shows the empty state", name as text. | `setlist-view.test.js` (exists) |
| tapping the empty state opens Choose songs | 0.3 | keep | Flow entry (T-083): a tap on the empty state opens Choose songs. |  |
| the Play pill starts play mode at the first song | 0.4 | keep | Flow: start play mode from the setlist. |  |
| an empty setlist has no Play pill | 0.2 | to unit | "an empty setlist has no Play link". | `setlist-view.test.js` (exists) |
| closing play mode with the close button returns to the setlist | 0.5 | delete | Covered by play-setlist "Next and Previous move…" (× after moves). |  |
| closing play mode with Back returns to the setlist | 0.4 | delete | Same. |  |
| closing play mode with Escape returns to the setlist | 0.5 | delete | Same. |  |
| without storage the sample setlist and its songs open | 0.3 | delete | Covered by setlist-storage.spec.js. |  |
| the update notice shows above an open setlist | 0.4 | delete | Covered by update-notice.spec.js. |  |
| the Setlist screen fits a 320 px phone | 0.3 | merge (layout sweep) | 320 px check: into the layout sweep. | → new `layout.spec.js` |

### `setlists.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| the tab bar switches screens without adding to the history | 0.5 | keep (merge host) | Main flow of navigation; takes "each list keeps its state". |  |
| each list screen keeps its search text and scroll position | 0.9 | merge | One check in the flow (was flaky, T-069). | → the tab bar switches… |
| the tab bar is not on a setlist, the Song view or the song form | 0.2 | delete | Visible in every other flow; the views are unit-tested. |  |
| the list shows the last changed first with the song counts | 0.3 | to unit | Order and counts are domain rules. | `setlists.test.js` (exists) |
| the sample setlist, and the empty state without setlists | 0.4 | to unit | Empty state markup; the sample setlist is in setlist-storage.spec.js. | `setlists-view.test.js` (exists) |
| a damaged setlist is left out and logged without its content | 0.2 | merge | The same rule is checked there; add the logging check. | → setlist-storage: a damaged setlist is left out… |
| a new setlist is created with the name question | 0.9 | keep | Flow: create a setlist. |  |
| an invalid name keeps the question open with its message | 0.4 | to unit | "setlistNameErrors asks for a name and refuses one that is too long". | `setlists.test.js` (exists) |
| without storage a create fails inside the question | 0.4 | delete | Failure variant. |  |
| the Setlists screen and the tab bar fit a 320 px phone | 0.3 | merge (layout sweep) | 320 px check: into the layout sweep. | → new `layout.spec.js` |

### `settings.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| Settings… on the Songs screen opens the Settings screen | 0.4 | keep (merge host) | Main flow: open Settings and come back with the state kept. |  |
| Settings… on the Setlists screen opens the Settings screen | 0.4 | delete | Second screen of the same menu item. |  |
| the back button, Escape and Back keep the search text and scroll position | 0.6 | merge | One way back with the kept state. | → Settings… on the Songs screen… |
| a reload of #/settings shows the screen; the back button then shows the Songs screen | 0.6 | to unit | Branch of logic. | new: `routes.test.js` (where a screen closes to) |
| the screen fits a 320 px phone | 0.3 | merge (layout sweep) | 320 px check: into the layout sweep. | → new `layout.spec.js` |

### `slovak-songs.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| Tancuj, tancuj shows its verse numbers, the chorus and its reference | 0.3 | to unit | "verses and the chorus are sections", "a chorus reference". | `chordpro.test.js` (exists) |
| Tancuj, tancuj fits a 320 px phone at 32 px | 0.5 | merge (layout sweep) | The longest sample song at 32 px: into the layout sweep. | → new `layout.spec.js` |
| Tichá noc fits a 320 px phone at 32 px | 0.5 | delete | Second song of the same check. |  |
| Tichá noc shows chord lines and its Slovak words | 0.2 | to unit | Chord lines and the sample songs' text. | `chords.test.js` / `song-format.test.js` (exist) |

### `smoke.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| the app opens and shows the song list | 0.2 | keep (merge host) | Production path; takes the website root. |  |
| the website root opens the app | 0.3 | merge | One more navigation in the same test. | → the app opens… |

### `song-autofill.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| the contract example pasted into the empty Text fills the form | 0.4 | keep (merge host) | Main flow of autofill, Save with the date of import. |  |
| the filled fields are marked "from text" until changed by hand | 0.4 | to unit | The "from text" mark is markup. | `song-form-view.test.js` (extend) |
| Undo paste removes the marks | 0.3 | merge | One check in the Undo flow. | → Undo paste puts the form back |
| a text dropped into the empty Text fills the form | 0.3 | merge | A second real input event: one test of the browser events. | → a paste with the keyboard fills the form |
| a typed field and a choice made by hand are kept | 0.4 | to unit | "a typed field is kept…", "a format or a notation chosen by hand is kept". | `song-autofill.test.js` (exists) |
| a second text over the whole first one refreshes the filled fields | 0.4 | to unit | Rule of autofill. | `song-autofill.test.js` (exists) |
| a paste into a part of the text fills nothing | 0.3 | to unit | `pasteIsWholeText`. | `song-autofill.test.js` (exists) |
| typing shows the result line and emptying the text the paste area | 0.3 | to unit | The two states of the block. | `start-block.test.js` (exists) |
| Undo paste puts the form back | 0.3 | keep (merge host) | Flow: Undo paste. |  |
| a radio chosen after a paste ends Undo paste | 0.3 | delete | Variant of "a change ends Undo". |  |
| a failed check at Save keeps the status and Undo paste | 0.3 | delete | Edge case. |  |
| Undo of a second paste brings the first text back | 0.4 | delete | Edge case. |  |
| Cancel after a paste asks to discard the changes | 0.4 | delete | Unsaved changes are covered by unsaved-changes.spec.js. |  |
| only a source filled by autofill sets the date of import | 0.4 | to unit | Rule of the date of import. | `song-autofill.test.js` (exists) |
| the edit form only pastes | 0.2 | delete | The edit form has no start block: visible in the edit flow. |  |
| a paste with the keyboard fills the form | 0.4 | keep (merge host) | Real paste and drop events (Chromium). |  |
| the start block fits 320 px | 0.4 | merge (layout sweep) | 320 px check: into the layout sweep. | → new `layout.spec.js` |

### `song-picker.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| Add songs opens the picker with all songs and the setlist's songs checked | 0.5 | keep (merge host) | Main flow: open, tap rows, search, Done; takes four tests. |  |
| a tap anywhere on a row checks or unchecks it | 0.5 | merge | Same flow. | → Add songs opens the picker… |
| the search filters the rows and keeps the checked songs | 0.5 | merge | Same flow; the search itself is in `song-search.test.js`. | → Add songs opens the picker… |
| an empty library shows "No songs yet." | 0.4 | to unit | "the empty states". | `song-picker-view.test.js` (exists) |
| Done saves the selection in the order rules | 0.6 | merge | Done ends the flow; the order rules go to the domain test. | → Add songs opens the picker… |
| Done with nothing changed saves nothing | 0.5 | to unit | Nothing changed: pure compare. | `setlists.test.js` (extend) |
| more than 500 checked songs are not saved | 0.8 | to unit | "setlistSongsError refuses more than 500 songs". | `setlists.test.js` (exists) |
| Cancel closes the picker without saving | 0.5 | keep | The one e2e of closing a selection screen without saving (also for both export screens). |  |
| Escape closes the picker without saving | 0.5 | delete | Variant of closing. |  |
| Back closes the picker without saving | 0.4 | delete | Variant of closing. |  |
| Done after a direct address shows the setlist | 0.4 | to unit | Branch of logic. | new: `routes.test.js` (where a screen closes to) |
| Cancel after a direct address shows the setlist | 0.3 | delete | Variant. |  |
| an unknown setlist shows the Setlists screen | 0.2 | to unit | Where a missing record leads. | new: `routes.test.js` (same test) |
| Done on a setlist deleted in another tab shows the Setlists screen | 0.5 | delete | Another-tab edge case. |  |
| Done leaves out a checked song deleted in another tab | 0.5 | delete | Covered by setlist-storage.spec.js (ids of songs that no longer exist are left out). |  |
| a failed Done keeps the picker open with the message | 0.6 | delete | Save fails variant. |  |
| without storage Done fails with the message | 0.4 | delete | Same. |  |
| after an update in another tab Done fails with the message | 0.5 | delete | Covered by update-notice.spec.js. |  |
| the song picker fits a 320 px phone | 0.4 | merge (layout sweep) | 320 px check: into the layout sweep. | → new `layout.spec.js` |

### `song-video.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| a song is saved with each kind of YouTube link | 1.6 | to unit | Loops over inputs; the test costs 1.6 s. | `youtube.test.js` / `song-fields.test.js` (exist) |
| a text that is not a YouTube link shows a message and nothing is saved | 0.7 | to unit | Validation of a field. | `song-fields.test.js` (exists) |
| a stored text that is not a link is shown as stored; emptying the field removes the video | 0.4 | delete | Edge case. |  |
| a new song is saved with a video | 0.3 | merge | The video flow: add a song with a link, see the box. | → video-block: a song with a video shows the box… |

### `song-view.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| tapping a row opens the Song view | 0.3 | keep (merge host) | Main flow; takes the direct address, the reload and closing with the state kept. |  |
| a song address opens the Song view directly and after a reload | 0.4 | merge | One check. | → tapping a row opens… |
| an unknown song id shows the Songs screen | 0.2 | to unit | Where a missing record leads. | new: `routes.test.js` (same test) |
| closing with the close button keeps the search text and the scroll position | 0.4 | merge | Closing with the search text and scroll kept: one check. | → tapping a row opens… |
| closing with Back keeps the search text and the scroll position | 0.3 | delete | Variant of closing. |  |
| closing with Escape keeps the search text and the scroll position | 0.4 | delete | Variant of closing. |  |
| the close button after a direct address stays in the app | 0.3 | keep | The one e2e of "the app never leaves to the previous website" (browser history); the other screens go to the routes unit test. |  |
| the Song view fits a 320 px phone | 0.3 | merge (layout sweep) | 320 px check: into the layout sweep. | → new `layout.spec.js` |
| chord lines are bold in the chord color, lyric lines are not | 0.2 | delete | CSS values; the markup is in `song-view.test.js`. |  |
| a song without a source has no source line | 0.2 | to unit | "the source line is … only for a non-empty source". | `song-view.test.js` (exists) |

### `songs.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| the first start lists the sample songs | 0.3 | keep (merge host) | Main flow; takes the search. |  |
| search filters the list as you type | 0.3 | merge | One search in the flow; the search is in `song-search.test.js`. | → the first start lists… |
| a long title fits one line on a 320 px phone | 0.3 | merge (layout sweep) | 320 px check: into the layout sweep. | → new `layout.spec.js` |

### `storage.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| the sample songs are written once and stay deleted | 0.4 | keep | Stored data (ADR P-0009). |  |
| writes through the repository survive a reload | 0.8 | keep | Stored data. |  |
| a damaged record is left out and logged without its content | 0.4 | keep | Stored data. |  |
| without storage the sample songs show and a save fails | 0.3 | keep | Stored data. |  |

### `transpose.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| the key chip opens and closes the transpose panel | 0.5 | keep (merge host) | Main flow of the panel; takes −1 / +1 and play mode. |  |
| −1 and +1 move the chords and wrap at ±11 | 0.7 | merge | One tap in the flow; the wrap at ±11 is in `transpose-panel.test.js`. | → the key chip opens… |
| every tap is saved | 0.6 | merge | Stored data: one check. | → the transposition is saved… |
| Reset goes back to the key as written | 0.9 | to unit | "the panel shows the result and Reset". | `transpose-panel.test.js` (exists) |
| the transposition is saved and kept by the song form | 0.7 | keep (merge host) | Stored data: survives a reload, the form keeps the text. |  |
| a failed save shows the message and keeps the song as it was | 0.4 | delete | Save fails variant. |  |
| play mode shows the same transposition and closes the panel on another song | 0.6 | merge | One check of play mode. | → the key chip opens… |
| a swipe over the panel does not change the song | 0.7 | to unit | A move from an ignored part is no swipe. | `swipe.test.js` (exists) |
| columns are measured on the transposed text | 0.4 | to unit | Pure: the longest line of the transposed text. | `columns.test.js` (extend) |
| lists keep the key as written | 0.5 | delete | Visible in other flows; lists never transpose (views are unit-tested). |  |
| a song with the notation unknown has no transpose control | 0.3 | to unit | "a song with the notation unknown cannot be transposed". | `transpose-panel.test.js` (exists) |
| the open panel fits a 320 px phone | 0.4 | merge (layout sweep) | 320 px check: into the layout sweep. | → new `layout.spec.js` |

### `unreadable-chords.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| unreadable chords are marked in place | 0.3 | keep (merge host) | Main flow: marks in place, the chip, the panel, the switch; marks must move nothing (browser layout). |  |
| the warning chip opens the panel | 0.5 | merge | Same flow. | → unreadable chords are marked… |
| Switch to German saves the notation and clears the marks | 0.4 | merge | Same flow; stored data. | → unreadable chords are marked… |
| Edit song opens the song form | 0.3 | delete | A link to an existing screen. |  |
| a failed switch shows the message and keeps the song | 0.4 | delete | Save fails variant. |  |
| play mode marks the chords without a chip | 0.4 | to unit | "the warning chip is in the Song view …, not in play mode". | `unreadable-panel.test.js` (exists) |
| the open panel fits a 320 px phone | 0.2 | merge (layout sweep) | 320 px check: into the layout sweep. | → new `layout.spec.js` |

### `unsaved-changes.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| without changes, Cancel leaves the form without asking | 0.3 | keep (merge host) | Main flow of leaving a form; takes the other "without changes" variants as one check. |  |
| without changes, Escape leaves the form without asking | 0.3 | delete | Variant. |  |
| without changes, Back leaves the form without asking | 0.3 | delete | Variant. |  |
| without changes, a typed address leaves the form without asking | 0.3 | delete | Variant. |  |
| with changes, Cancel asks: Keep editing stays, Discard leaves | 0.5 | keep | The form's own way out (`navigation.leave`). |  |
| with changes, Escape asks: Keep editing stays, Discard leaves | 0.4 | delete | Same path as Cancel. |  |
| with changes, Back asks: Keep editing stays, Discard leaves | 0.4 | keep | Another path: the router puts the history entry back (browser history). |  |
| with changes, a typed address asks: Keep editing stays, Discard leaves | 0.4 | delete | Same path as Back (hashchange). |  |
| with a late close event, Cancel right after Keep editing asks again | 1.1 | keep | A bug found in the past (T-048, #74). |  |
| with a late close event, Escape right after Keep editing asks again | 1.0 | keep | Same bug. |  |
| with a late close event, Back right after Keep editing asks again | 1.0 | keep | Same bug. |  |
| the edit form asks only after a change and Discard keeps the song | 0.5 | delete | Compare of the form with the song: variant. |  |
| Back with a help open closes it first | 0.5 | keep | Back with an open dialog (Safari's Back, closeDialogs). |  |
| Back or Escape while the question is open keeps editing | 0.4 | delete | Variant. |  |
| closing the tab with changes gets the browser question | 0.7 | keep | Browser API (`beforeunload`). |  |
| two quick Backs keep the form and its address | 0.4 | keep | A bug found by QA in #70 (the double-Back race). |  |

### `update-notice.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| the notice shows when another tab upgrades the data, and Reload reloads | 0.4 | keep (merge host) | Offline and updates: the notice and Reload; takes the open form. |  |
| an old tab started after the upgrade shows the notice, not the sample songs | 0.4 | keep | Stored data: the user's songs are never replaced by the sample songs. |  |
| an open form keeps its text and Save fails with the message | 0.4 | merge | One check in the flow. | → the notice shows… |

### `video-block.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| a song without a readable video shows nothing of the video | 0.3 | to unit | "nothing without a readable link". | `video-block.test.js` (exists) |
| a song with a video shows the box and the link, and loads nothing from YouTube | 0.7 | keep (merge host) | Main flow and privacy (nothing loaded before the tap); takes the tap, transposing and the new song with a video. |  |
| a tap puts the player in place of the box | 0.3 | merge | Same flow. | → a song with a video shows the box… |
| offline the button is disabled with its reason, online it works again | 0.4 | keep | Offline. |  |
| transposing keeps a loaded player | 0.4 | merge | One check. | → a song with a video shows the box… |
| markup in the title or the link never reaches the page | 0.4 | keep | Security. |  |

### `video-play-mode.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| the Play mode section has the setting, off by default, kept after a reload | 0.8 | merge | The setting is turned on in the flow; default and storage are in `play-video-setting.test.js`. | → on, play mode shows the video block… |
| off, play mode shows no video block | 0.3 | delete | The default; the view decides it. |  |
| on, play mode shows the video block and a move shows the box again | 1.2 | keep (merge host) | Main flow. |  |
| on and offline, a move shows the new song's button disabled | 0.4 | delete | Offline is covered by video-block.spec.js. |  |

### `wake-lock.spec.js`

| Test | s | Decision | Reason | Target |
|---|---|---|---|---|
| the Song view holds the screen lock until it is closed | 0.4 | keep (merge host) | Main flow; takes play mode's lock and the logged failure. |  |
| the lock is requested again when the page becomes visible | 0.3 | merge | One check (visibility change). | → the Song view holds… |
| the Song view works when the screen lock is unsupported | 0.4 | delete | Variant. |  |
| the Song view works when the screen lock is refused | 0.3 | delete | Variant. |  |

## Risks

What we would lose, and how the proposal limits it.

**Tests that caught WebKit-specific problems** (found in the PR history; WebKit runs only in CI, ADR [P-0005](../product/decisions/P-0005-dev-tooling-tests-and-deployment.md)):

| Problem found by WebKit | Where | In the proposal |
|---|---|---|
| Safari does not focus a clicked button: the dialog needed an explicit opener ([#66](https://github.com/besnik/setlist/pull/66)) | dialogs, add-song help | **kept** — `add-song` "the help opens and closes" stays as the one dialog test |
| WebKit scrolled the conflict dialog to the focused button, hiding the summary ([#117](https://github.com/besnik/setlist/pull/117)) | `import-conflicts` | **kept** — "the question about a song with the same id" and "a long list on a small screen" |
| `beforeunload` and Safari's dialog on Back ([#70](https://github.com/besnik/setlist/pull/70)) | `unsaved-changes` | **kept** — "closing the tab with changes", "Back with a help open" |
| A test relied on a click giving the focus ([#85](https://github.com/besnik/setlist/pull/85)), a 320 px check not robust in WebKit ([#67](https://github.com/besnik/setlist/pull/67)), the delete address read once (T-049) | tests, not the app | no app bug behind them; the layout sweep must use the same robust waits |
| Flaky in WebKit: font size across moves (T-069), columns, damaged setlist rows, video block order (T-105) | `play-setlist`, `columns`, `setlists`, `video-block` | the font size test is **deleted**; the other checks are **merged** with the `expect.poll` waits of T-105 |

The WebKit-only download names (a space becomes `_`) and the share menu turned off for the emulated iPhone stay as they are in the kept export and backup tests.

**Other losses:**

- **Failure paths per screen.** Today every screen tests *Save fails*, *without storage* and *another tab*. After the proposal one e2e test per mechanism stays (a form, a screen that saves at once, the import transaction, the repositories). If a screen forgot to catch a failed save, no e2e test of that screen would notice; the user would see no message (the error is still logged as uncaught, which the logging test covers). Mitigation: the failure message is one component (`failure-message.test.js`), and a screen's view tests can check it renders the failure state.
- **Focus moves.** Several deleted tests checked where the keyboard focus goes (the title after a failed check, Cancel in a question, the next row after Remove). The focus checks inside the kept hosts stay; the rest is lost for screen-reader and keyboard users. Mitigation: keep a focus check in each host where the test passes it anyway.
- **Ways of closing.** Escape and Back are wired per screen today. With one e2e per mechanism, Escape broken on one screen would be found by hand. Mitigation: [Q3](#q3-one-function-for-where-a-screen-closes-to) puts the decision into one function, so × and Escape call the same code.
- **320 px per screen.** The sweep has to open every screen, dialog and panel that a per-screen test opened today, or a screen loses its check. The PR of the sweep lists them.
- **Bigger host tests.** A host test that fails stops at the first broken step and hides the later ones. Mitigation: `test.step` per merged check, so the report names the step.
- **Exact design pixels** (gutter 16 / 24 px, menu 240 px, More button 12 px from the heading, CSS weights and colors) are no longer checked automatically; the design self-check and the CEO's look at the phone remain.

## Open questions

Each with a recommendation. **Decided:** the CEO approved every recommendation below (2026-12-07).

### Q1. One layout sweep instead of a 320 px test per screen

22 tests each open one screen at 320 px and check that the page does not scroll sideways, that targets are at least 44 px and that long names are shortened. **Recommendation:** one new `layout.spec.js` with two tests — *every screen fits a 320 px phone* (each screen, dialog and panel once, with a long name and the largest font where the test today uses it) and *a wide screen shows one centered column*. Exact design pixels (gutter, menu width and offsets) are deleted, not moved.

### Q2. Failure paths: one e2e per mechanism

*Save fails*, *without storage*, *after an update in another tab* and *deleted in another tab* are tested on almost every screen (about 50 tests). **Recommendation:** keep one e2e per mechanism — the song form (full storage, no storage), the Edit setlist screen (changes saved at once), the import transaction, `resetLibrary`, the repository tests, `update-notice` — and delete the rest.

### Q3. One function for where a screen closes to

Each screen decides on its own where × and Escape lead (back in the history, or to a fixed screen when opened by its address), and which screen a missing record shows. 18 e2e tests check these branches on 9 screens. **Recommendation:** move the decision into one pure function in `ui/routes.js` with one table-driven unit test, and keep one e2e (`song-view` "the close button after a direct address stays in the app"). This is a refactoring of 9 screens: `hard`.

### Q4. Keep all three variants of the T-048 bug test?

`unsaved-changes` "with a late close event" runs for Cancel, Escape and Back (3.1 s together, the slowest group after the 20 MB import file). **Recommendation:** keep all three — it is a bug found in the past, and each variant goes through another path of `ui/dialogs.js`.

### Q5. Manifest checks as a Node unit test

Four `install.spec.js` tests only read `manifest.webmanifest`, the icons and `index.html`. **Recommendation:** a new `tests/app/unit/manifest.test.js` that reads the files in Node (PNG size from the file header, no new dependency); the browser's own manifest report stays e2e.

### Q6. Spelling out the principle (testing.md)

The audit needed a few judgments that the principle leaves open. **Recommendation:** add them to [testing.md](../harness/testing.md#which-kind-of-test) with the `update-harness` skill, before the implementation PRs, so later work does not regrow the suite:

1. **Which tests stay e2e although they are not a happy path:** security and escaping, offline and updates, stored data in a real IndexedDB, browser APIs (clipboard, share, wake lock, `beforeunload`), browser layout a unit test cannot measure, and the test of a bug a unit test cannot catch.
2. **One e2e per shared mechanism, not per screen:** closing a dialog, the ways of leaving a screen, *Save fails*, *without storage*, *another tab*, the More menu, sharing a file.
3. **Screen sizes:** one layout sweep at 320 px for all screens; a screen's own e2e does not repeat it; no exact design pixels in e2e tests.
4. **Merged checks** use `test.step`, so one flow test still names what broke.

### Q7. WebKit on all e2e tests?

With ~105 tests, running every test in WebKit in CI costs about 1.5 min. **Recommendation:** keep WebKit on all of them, as today; no tags or subsets (simpler, and WebKit found real bugs).

## Implementation

After the CEO's decisions, one PR per area. Each PR removes an e2e test only in the same PR where its replacement (host step, unit test or sweep) lands, and runs the whole suite on Chromium; WebKit runs in CI. Reviews by the [table](../harness/operating-model.md#reviews): changes of tests are a risky area (CI), so each PR gets a light QA run that checks the decisions of this file against the diff.

| # | Task | PR | Files | Difficulty |
|---|---|---|---|---|
| 1 | T-107 | Spell out the principle (Q6) — `update-harness`, harness-only | `docs/harness/testing.md`, golden principle 11 if needed, `ceo-guide.md` | `standard` — text only, decided in Q6 |
| 2 | T-108 | Where a screen closes to (Q3): one pure function in `ui/routes.js`, 9 screens call it, a table-driven unit test; remove the direct-address and unknown-record e2e tests | `routes.js`, 9 screens, `routes.test.js`, 9 e2e files | `hard` — refactoring of a shared contract |
| 3 | T-109 | Layout sweep (Q1): new `layout.spec.js`; remove the 22 per-screen 320 px tests and the exact-pixel tests | new spec, ~22 e2e files | `hard` — a new shared test across all screens, WebKit-sensitive pixels |
| 4 | T-110 | Songs: `add-song`, `edit-song`, `delete-song`, `song-view`, `songs`, `unsaved-changes`, `song-video`, `smoke`; the "nothing changed" unit case | 8 e2e files, 1–2 unit files | `standard` — merges and deletions by this file |
| 5 | T-111 | Setlists: `setlist`, `setlists`, `edit-setlist`, `song-picker`, `add-to-setlist`; the queue and "nothing changed" unit cases | 5 e2e files, `setlists.test.js` | `standard` — merges and deletions by this file |
| 6 | T-112 | Play mode: `play-setlist`, `play-edit` (a pure function for the song after a delete), `play-swipe`, `continue`, `wake-lock`, `logging`, `video-play-mode`; the play bar unit test | 7 e2e files, play screen, 2 unit tests | `hard` — moves logic out of `play-screen.js` |
| 7 | T-113 | Import and export: `import`, `import-conflicts`, `backup`, `export-songs`, `export-setlists`, `export-song-setlist`; the share-error decision out of `ui/files.js` | 6 e2e files, `files.js`, 3 unit files | `hard` — stored data and a refactoring of `files.js` |
| 8 | T-114 | Song display: `chord-notation`, `chord-notation-setting`, `german-spelled-names`, `chordpro-sheet`, `columns`, `transpose`, `unreadable-chords`, `font-size`, `slovak-songs`, `video-block` | 10 e2e files, `columns.test.js`, `song-form-view.test.js` | `standard` — the unit tests mostly exist |
| 9 | T-115 | Shell and settings: `app-shell`, `install` (→ `manifest.test.js`), `csp`, `settings`, `reset-data`, `ai-prompt`, `paste-from-clipboard`, `song-autofill` | 8 e2e files, 1 new unit file | `standard` — security files only lose a duplicate; light QA |

Order: 1 first (the rule), then 2 and 3 (they remove tests from many files and would conflict with the area PRs), then 4–9 in any order. The tables of this file are the checklist of each PR; when the last PR is merged, this file gets a line that the audit is done.

