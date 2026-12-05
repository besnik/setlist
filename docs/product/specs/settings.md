# Settings

- **Status:** approved

## Purpose

One place for what applies to the whole app rather than to one song or setlist. Its first content is a way to start again: the CEO (and any user trying the app out) adds test songs and setlists and needs to get back to the sample data of the very first start without clearing the browser's data by hand. Scope and the CEO's agreements: [M9](../../plan/milestones/M9-settings-data.md).

## Behavior

### Settings screen *(M9)*

- Rule: **Settings…** is the last item of the More menu on the Songs screen and on the Setlists screen (see [import-export.md — The More menu](import-export.md#the-more-menu)). Choosing it opens the Settings screen. The Setlist screen and the Song view have no Settings item: their menus act on one setlist or one song.
- Rule: the Settings screen has its own address, `#/settings`. Given that address is opened or reloaded, then the Settings screen shows.
- Rule: the heading reads "Settings". Below it the settings are grouped in sections, each with a section heading. In M9 there is one section: **Data**.
- Rule: a back button sits at the top left (name "Back"). The back button, Escape, the browser's Back button and the Android back gesture lead to the screen the Settings screen was opened from (the Songs or the Setlists screen, with its search text and scroll position as they were). Given the Settings screen was opened by its address (a reload, a link, a typed address), then the back button shows the Songs screen; the app never leaves to the previous website.
- Rule: the Settings screen has no tab bar (as the Edit setlist screen; it is not one of the two list screens).
- Rule: a setting is saved as soon as it is changed; the screen has no Save or Cancel. (No setting exists in M9; the rule holds for the later ones, e.g. *Chord notation* in [M10](../../plan/milestones/M10-chord-notation.md).)

### Reset data *(M9)*

Start again from the sample data, as on the very first start (CEO, 2026-12-05: one visible action behind a confirmation; the app has no accounts, so no admin mode is needed).

- Rule: the *Data* section shows a short text, "Delete all songs and setlists on this device and start again with the sample songs.", and below it the button **Reset data…**.
- Rule: given the user taps Reset data…, then a question asks:
  - title: "Reset data?"
  - text: "All songs and setlists on this device will be deleted, and the sample songs and the sample setlist come back, as on the first start. There is no undo."
  - text: "To keep a copy, choose Back up everything in the ⋯ menu of the Songs screen first."
  - buttons: **Cancel** and **Reset** (danger). Nothing has to be typed to confirm.
- Rule: Cancel, Escape, a tap outside the question, the browser's Back button and the Android back gesture close the question and change nothing. The keyboard focus starts on Cancel.
- Rule: given the user chooses Reset, then all at once (all or nothing):
  - every stored song and every stored setlist is deleted — also songs and setlists the app cannot read (damaged records, which the lists leave out),
  - the seven sample songs ([songs.md — Sample songs](songs.md#sample-songs)) and the sample setlist ([setlists.md — Sample setlist](setlists.md#sample-setlist)) are saved again, exactly as on the very first start: the same ids (so their addresses are the same as before), the same texts, added and last changed at the moment of the reset.
- Rule: the reset also forgets every place remembered by play mode, so no setlist shows **Continue** (see [play-mode.md — Continue](play-mode.md#continue)). Those places belong to the songs and setlists, not to the device; without this, the new sample setlist could show Continue at a song the user never played in it.
- Rule: the reset does not change the preferences of the device: the font size of the song text stays as it was (and so will the *Chord notation* of [M10](../../plan/milestones/M10-chord-notation.md)).
- Rule: after a reset the Songs screen shows, with the sample songs, an empty search field and scrolled to the top. The Setlists screen then shows the sample setlist. An address of a deleted song or setlist (e.g. reached by Back) shows the Songs or the Setlists screen, as after any delete.
- Rule: given the reset cannot be saved (the device's storage is full, the browser does not allow storage, or the app was updated in another tab), then nothing is changed — no song, setlist or remembered place — the question closes and a message shows: title "Reset data", text "Could not reset the data. The device's storage is full or not available. Nothing was changed.", one button, Close. The Settings screen stays.
- Rule: a reset never asks for a file and never writes one.

## UX and visual design

The Settings screen is a browse screen ([guidelines](../design/guidelines.md#principles)). It is built from existing components only: the back button, the page header, the pill button, the dialog ([guidelines](../design/guidelines.md)).

### Settings screen

```
┌────────────────────────────────┐
│ ┌──┐                           │  back button (round, 44 px), in the flow
│ │← │                           │
│ └──┘                           │
│ Settings                       │  page header (title only, no count line)
│                                │
│ Data                           │  section heading (row step)
│ ┌────────────────────────────┐ │
│ │ Delete all songs and       │ │  section card: --color-surface, --radius-card,
│ │ setlists on this device    │ │  padding --space-4
│ │ and start again with the   │ │  text: body, --color-muted
│ │ sample songs.              │ │
│ │ ┌────────────────────────┐ │ │
│ │ │     Reset data…        │ │ │  danger outline pill, full card width,
│ │ └────────────────────────┘ │ │  --space-3 below the text
│ └────────────────────────────┘ │
└────────────────────────────────┘
```

- **Back button and header:** as on the Edit setlist screen: the back button at the top left in the flow, the page header "Settings" below it. No More button, no tab bar.
- **Section heading:** "Data" in the `row` step (17 px, 600), `--color-ink` — an existing step, no new text style; `--space-6` above it (from the header), `--space-2` below it. A later section has `--space-6` above its heading.
- **Section card:** `--color-surface`, `--radius-card`, padding `--space-4`; the text in `body`, `--color-muted`, wraps; the Reset data… button is the danger outline pill ([guidelines — Pill button](../design/guidelines.md#pill-button)) at the full width of the card, `--space-3` below the text. A danger outline, not a filled danger button: the filled danger button is kept for the final step in the question (as Delete song → Delete).
- **Bottom padding:** `--space-6` plus the safe area (no tab bar).

### Reset question and failure message

The dialog component ([guidelines — Dialog](../design/guidelines.md#dialog)): a bottom sheet on a phone, a centered card from 600 px.

```
├────────────────────────────────┤
│ Reset data?                    │  title
│ All songs and setlists on this │  text (body)
│ device will be deleted, and    │
│ the sample songs and the       │
│ sample setlist come back, as   │
│ on the first start. There is   │
│ no undo.                       │
│ To keep a copy, choose Back up │  second paragraph, --space-3 above
│ everything in the ⋯ menu of    │
│ the Songs screen first.        │
│              ┌──────┐ ┌──────┐ │
│              │Cancel│ │Reset │ │  Cancel plain, Reset danger (filled);
│              └──────┘ └──────┘ │  right-aligned, focus on Cancel
└────────────────────────────────┘
```

- The failure message: the same dialog with the title "Reset data", the text and one plain Close button.

### Menu item

- **Settings…** is the last item of the More menu of the Songs and the Setlists screen, in the same style as the other items (no separator line, no icon). The Songs menu then has four items, the Setlists menu three.

### Self-check

- 320 px phone, portrait: the column is 320 − 2 × 16 px gutter = 288 px; the card's inner width 288 − 2 × 16 px = 256 px. "Reset data…" (about 100 px in the pill's text) fits on one line; the text wraps. The question's buttons (two pills, about 90 + 80 px with their gap) fit right-aligned in 288 px. The page never scrolls sideways.
- 320 px landscape (568 × 320): the screen is short; the page scrolls vertically and the bottom sheet's content scrolls inside it (at most 85 % of the height), so Cancel and Reset stay reachable.
- Tablet and desktop: one centered column as on every screen; the question is a 420 px card.
- More menu on a 320 px phone: "Settings…" is shorter than "Back up everything", so the menu card does not get wider.
- Contrast: danger text on surface 5.2 : 1 (light) and 6.2 : 1 (dark); muted text and the ink section heading use tokens already checked in the guidelines.
- Touch targets: the back button 44 × 44 px, the pill 44 px high.

## Notes for Design / Engineering

Working notes for M9 (removed when it closes, see `close-milestone`).

**Where the code goes**

| File | Job | Task |
|---|---|---|
| `ui/routes.js` | the route `settings` for `#/settings` | T-087 |
| `ui/screens/settings-screen.js` (new) | the Settings screen: load, show, back; in T-090 the Reset data… action | T-087, T-090 |
| `ui/views/settings-view.js` (new) | pure view of the screen: back button, header, sections | T-087 |
| `styles/settings-screen.css` (new) | the section heading and the card | T-087 |
| `ui/library-actions.js` | `Settings…` appended to the More menu items of the Songs and the Setlists screens and its action (`navigation.open('#/settings')`) | T-087 |
| `ui/screens/settings-screen.js` (closing) | the back button, Escape and Back: `navigation.back()` when `from` is `songs` or `setlists`, else `replace('#/')` (the closing rule in ARCHITECTURE.md; closing is the screen's `navigation` call, not router code) | T-087 |
| `data/database.js` | `change()` gets a `clear(store)` request (today it offers `get`, `getAll`, `getAllKeys`, `put`, `remove`). The sample records are written by one function that takes a `put` callback, used by both the upgrade from no database (the versionchange transaction's stores) and the reset (`change`'s `put`), so the two can never differ | T-090 |
| `data/library-repository.js` | `resetLibrary()`: in one `change` over both stores, `clear()` both and write the samples; never falls back to the samples in memory (refused, full or closed storage rejects with the failure's name, as `saveImport`) | T-090 |
| `data/settings-repository.js` | `forgetResumes()`: removes the remembered places of play mode — the key `setlist.resume` **and** `resumesInMemory` (it wins over storage when set, e.g. when storage was refused or a place was set in the same run); never throws, as the rest of the file. Unit test for both | T-090 |
| `ui/views/settings-view.js`, `ui/screens/settings-screen.js` | the question and the failure message: markup in the view, opened with `openDialog` from `ui/dialogs.js` — the pattern of Delete setlist (`ui/views/setlist-edit-view.js`, `ui/screens/setlist-edit-screen.js`) | T-090 |
| `ui/screens/songs-screen.js`, `setlists-screen.js`, `main.js` | each list screen object gets `forget()` (clears its kept search text and scroll position); `main.js` wires them into the Settings screen (`createSettingsScreen({ onReset })`) — wiring only, as `main.js` may do | T-090 |

- The order in the flow: the question, then `resetLibrary()`, then (only when it resolved) `forgetResumes()` and `onReset()` (the list screens forget their search text and scroll position), then the Songs screen: `navigation.back()` when `from` is `songs` (its entry loads fresh data, no extra history entry), else `replace('#/')`. A failed `resetLibrary()` shows the message and forgets nothing.
- ARCHITECTURE.md changes — T-087: the route list and the closing rule get `#/settings`. T-090: the upgrade from no database is no longer "the only time" the samples are written (the reset is the second, explicit one); `change()`'s `clear`, `resetLibrary`, `forgetResumes`.
- After the merge of this spec PR the GM records the approval (spec status `approved`, T-087 and T-090 `approved`) in T-087's PR.
- No ADR, no new dependency, no refactoring beyond moving the sample writing into one function. IndexedDB `clear()` is in every supported browser.
- Other open tabs are not told about a reset: they show their old data until they load a screen again (the app has no sync between tabs today, see *Out of scope*).
- Tests: T-087 — e2e of both menus, opening, the back button, Escape and Back, a reload of `#/settings`, 320 px. T-090 — tests of `resetLibrary` (with damaged records, full and refused storage) in the browser, reaching the repository from the page as `storage.spec.js` does (Node has no IndexedDB and the repository has no fake of it), and unit tests of `forgetResumes`; e2e: add a song and a setlist, play a setlist, reset → the samples are back, no Continue, the font size kept; Cancel → nothing changed.

## Out of scope

- A "delete everything and leave the app empty" action (CEO, 2026-12-05: one reset, back to the sample data).
- Typing a word to confirm the reset, an undo or a trash.
- Resetting the preferences of the device (font size, later the chord notation).
- A backup button inside the reset question (the text points to *Back up everything*; offered as an option, not built).
- Telling other open tabs about a reset.
- Theme and accent colour settings, the app version on the Settings screen (ideas in the [inbox](../../plan/inbox.md)); *Chord notation* comes in [M10](../../plan/milestones/M10-chord-notation.md).

## Open questions

Both were open in the M9 outline; the rules above follow the recommendations. Merging this spec PR confirms them.

1. **Does the reset forget the remembered places of play mode (Continue)?** Recommendation: **yes** (rule above). The sample setlist and the sample songs get their old ids back, so a place left in the sample setlist within the last 12 hours would show Continue in a setlist that was just reset — not "as on the first start".
2. **What happens when storage is refused?** Recommendation: **the message "Could not reset the data. … Nothing was changed."** (rule above), the same pattern as a failed import. Without storage the app already shows the samples from memory, so there is nothing to reset; a failure in the middle changes nothing because everything is in one transaction.
3. **Where does the app go after a reset?** Recommendation: **the Songs screen** (rule above), so the user sees at once that the sample songs are back. The alternative — stay on Settings with a message "Data reset" — needs one more tap and shows nothing of the result.
