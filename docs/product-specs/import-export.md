# Import and export

- **Status:** draft

## Purpose

Move songs and setlists in and out of the app as files: back up the whole songbook and restore it (on the same or another device), and share a song, a few songs or a setlist with another musician. The data live only on the device ([songs.md — Saved on the device](songs.md#manage-songs-m5)); clearing the browser's data, or Safari removing the data of a website not used for a while, would erase everything — a backup file is the protection. Scope and the CEO's agreements: [M8](../plan/milestones/M8-import-export.md). File format: [ADR 0010](../decisions/0010-setlist-file.md).

## Behavior

### The More menu

- Rule: the Songs screen and the Setlists screen have a More button (⋯, name "More") in the page header, to the right of the Add button (+).
- Rule: tapping More opens a menu with three items, in this order: **Import file…**, **Export songs…**, **Back up all**. The menu is the same on both screens. (A Settings item joins it when the app has its first setting; CEO, 2026-11-30.)
- Rule: choosing an item closes the menu and starts the item. A tap outside the menu, Escape and the Android back gesture close it without doing anything; the screen stays as it was and its address does not change. Opening the menu adds nothing to the history, so the browser's Back button acts as on the screen without the menu (as with a question).
- Rule: when the menu opens, the keyboard focus goes to its first item; the up and down arrow keys move between the items (Home and End to the first and the last), Enter or Space chooses the focused one. When the menu closes without a choice, the focus returns to the More button.

### The Setlist file

What every export writes and the import reads. Details of the format: [ADR 0010](../decisions/0010-setlist-file.md).

- Rule: there is one file format for everything — one song, chosen songs, a setlist and a backup: a JSON file with the extension `.json`. It holds a list of songs and a list of setlists (either may be empty), so the import does not need to know what kind of export made it.
- Rule: each song is in the file with all of its stored fields: id, title, artist, key, format, notation, text, source and date of import (when it has them), and the times it was added and last edited. Each setlist with its id, name, its songs' ids in order, and the times it was created and last changed.
- Rule: a file with a setlist always holds the setlist's songs too, so it works on another device.
- Rule: the font size and other preferences of the device are not in the file (they belong to the device; CEO, 2026-11-30).
- Rule: an export never changes anything in the app (no song or setlist gets a new time).

**File names**

- Rule: the file names are:

  | Export | File name |
  |---|---|
  | Back up all | `setlist-backup-<date>.json`, e.g. `setlist-backup-2026-11-30.json` |
  | Export songs… | `setlist-songs-<date>.json` |
  | One song | `<title>.json`, e.g. `Tichá noc.json` |
  | A setlist | `<setlist name>.json`, e.g. `Friday gig.json` |

- Rule: the date is today's date on the device, `YYYY-MM-DD`.
- Rule: in a title or a setlist name used as a file name, the characters `\ / : * ? " < > |` and invisible control characters become `-`; spaces and dots at the start and the end are removed; letters with accents stay; a name longer than 80 characters is shortened to 80. Given nothing is left, then the name is `song` or `setlist`.

### Sending the file out

- Rule: given a phone or a tablet (a touch screen is the main input) whose browser can share files, when an export is made, then the system's share menu opens with the file (e.g. to send it by WhatsApp or e-mail, or to save it to Files or Google Drive).
- Rule: otherwise (a computer, or a browser that cannot share files), the file is downloaded as the browser downloads files (usually into Downloads).
- Rule: given the share menu was closed without choosing anything, then nothing else happens and no message shows.
- Rule: given the share menu cannot be opened (the browser refuses it), then the file is downloaded instead.
- Rule: iPhone (Safari and the app on the home screen) is not tested before the release; the CEO tests it later on a real device (CEO, 2026-11-30).

### Back up all

- Rule: Back up all writes one file with all songs and all setlists of the device (named as in *File names*) and sends it out (see *Sending the file out*). Damaged records that the app leaves out ([songs.md](songs.md#manage-songs-m5), [setlists.md](setlists.md#saved-on-the-device)) are not in the file.
- Rule: given the device has no songs and no setlists, then the file is still written (an empty backup).
- Rule: given the data cannot be read (storage not allowed, or the app was updated in another tab), then nothing is written and a message shows: "Could not read your songs. The device's storage is not available."

### Export songs

- Rule: Export songs… opens the song picker for an export, address `#/export`: the heading "Export songs", below it the number of checked songs ("0 selected", "3 selected"), the search field and all songs with a checkbox, as in [Choose songs](setlists.md#choose-songs-song-picker). No song is checked when it opens; the search text starts empty.
- Rule: the picker has two buttons, always visible at the bottom: Cancel and Export. Export is disabled while no song is checked.
- Rule: Export writes one file with the checked songs, in the order of the Songs screen, and no setlists; then sends it out. After the file is downloaded or shared, the picker closes and the screen it was opened from shows again (Songs or Setlists). Given the share menu was closed without a choice, the picker stays open with its songs checked.
- Rule: Cancel, Escape, Back and the Android back gesture close the picker without a question. The picker does not stay in the history.
- Rule: given a checked song was deleted in another tab, then it is left out of the file.

### Export a song

- Rule: the Song view has an Export button in the song header, next to Add to setlist. Tapping it writes a file with the song (named as in *File names*) and sends it out. Play mode has no Export button.
- Rule *(with T-075)*: tapping Export first asks: title "Export “<song title>”", two choices, each a row with a line of explanation:
  - **Setlist file** — "Everything, for Setlist on another device." (the `.json` file as above)
  - **Text file** — "For other apps. ChordPro songs as .cho, chords over lyrics as .txt." (see *Export as text*)
  
  and the button Cancel. Escape, Back or a tap outside count as Cancel.

### Export a setlist

- Rule: the Edit setlist screen has an Export button below the list, between Rename and Delete setlist. Tapping it writes a file with the setlist and its songs, in the setlist's order (named as in *File names*), and sends it out. An empty setlist is exported too (with no songs).
- Rule: a song of the setlist that no longer exists is not in the file, and its id is left out of the setlist in the file.

### Export as text *(T-075)*

For other apps that read ChordPro or plain text. One song at a time; these files are not read back by the import (see *Out of scope*).

- Rule: a `chordpro` song is written as `<title>.cho`: first the lines `{title: <title>}`, `{artist: <artist>}` and `{key: <key>}` (a line only when its field is not empty), then an empty line, then the text exactly as stored.
- Rule: a `plain` song is written as `<title>.txt`: the title, the artist (when not empty), `Key: <key>` (when not empty), an empty line, then the text exactly as stored.
- Rule: the file is UTF-8 text with `\n` line breaks; the text of the song is not changed in any other way. The source, the dates, the id and the notation are not written.

### Import

#### Choosing the file

- Rule: Import file… opens the device's file chooser. Given the user chooses a file, then the app reads and checks it (see *Checking the file*); given the user closes the chooser without a file, nothing happens.
- Rule: nothing is saved before the file has been checked and, when there are conflicts, the user has chosen what to do. A whole import is saved at once: all of it, or nothing.

#### Checking the file

- Rule: given one of these, then nothing is saved and a message shows, with one button, Close:

  | When | Message |
  |---|---|
  | The file is larger than 20 MB (checked before it is read) | "The file is too big: 25 MB, at most 20 MB." (with the file's size, rounded up) |
  | The file cannot be read | "Could not read the file." |
  | The file is not JSON, or not a Setlist file: the marker of [ADR 0010](../decisions/0010-setlist-file.md) is missing, `fileVersion` is missing or not a whole number from 1, or `songs` or `setlists` is missing or not a list | "This is not a Setlist file." |
  | The file was made by a newer version of the file format | "This file was made by a newer version of Setlist. Update the app, then import it again." |
  | More than 5000 songs or 1000 setlists | "The file holds too many songs: 6200, at most 5000." (or "too many setlists: …, at most 1000.") |
  | No song and no setlist in it can be read | "The file has no songs or setlists." |

- Rule: every song and setlist in the file is checked exactly as a record read from storage ([songs.md — Saved on the device](songs.md#manage-songs-m5), [setlists.md — Saved on the device](setlists.md#saved-on-the-device)): the same types, maximum lengths and allowed values. In addition, the one-line fields (title, artist, key, source, setlist name) are cleaned as the song form cleans them ([Song form](songs.md#manage-songs-m5)), and a song whose title is empty after cleaning is damaged. The text is kept exactly as in the file.
- Rule: a damaged song or setlist is left out of the import (the rest is imported) and counted in the result. A song or setlist whose id is in the file twice: the first one counts, the next ones are damaged.
- Rule: fields the app does not know are ignored. A missing or unknown format or notation gets the fallback of [Song format](songs.md#song-format-m4) (`plain`, `unknown`).
- Rule: a setlist is checked on the ids as they are in the file (so 501 ids, or an id twice, make it damaged); only then are ids left out that name neither a song of the file nor a song on the device. Damaged songs of the file count as not in the file.

#### Is it the same song?

- Rule: two songs have the **same content** when their title, artist, key, format, notation and text are the same. Spaces at the start and the end of the text and the kind of line breaks (`\r\n`, `\r`, `\n`) are ignored; letter case and accents count. The source, the dates and the id do not count.
- Rule: two songs have the **same name** when their titles and their artists are the same, ignoring letter case and accents as the search does ([Search](songs.md#search)): *Tichá noc* is the same name as *ticha noc*.
- Rule: each song of the file falls into one of these cases (the first that applies):

  | Case | On the device | What it means | What happens |
  |---|---|---|---|
  | A | a song with the same id and the same content | the same song | skipped |
  | B | a song with the same id, other content | the same song, edited on another device | **conflict** |
  | C | a song with another id and the same content | the same song entered twice | skipped |
  | D | a song with another id and the same name, other content | another version of the song | **conflict** |
  | E | nothing of the above | a new song | added, with its id and times from the file |

- Rule: given several songs on the device have the same name as a song of the file (case D), then the one edited last is "yours" for the choice below.
- Rule: the songs of the file are also matched with each other, in the order of the file: a song with the same content as an earlier song of the file counts as that song (case A for the result, "already" — it is not added twice); two songs of the file with the same name and other content are both imported, each by the cases above (two versions in one file are no conflict).
- Rule: a song on the device is replaced at most once in one import: given a second song of the file would replace the same song (Replace mine), then that second song is kept as both (see *Keep both*).
- Rule: given a song is stored on the device but damaged (left out of the app, [songs.md](songs.md#manage-songs-m5)) and a song of the file has its id, then the stored record is never changed: the song of the file is added with a new random id, as in case E (the setlists of the file then point to it). The same for a damaged stored setlist.
- Rule: setlists follow the same idea, where the content of a setlist is its name and its songs in order (after the songs of the file are matched, see *Setlists of the file*), and its name compares as a song's title:
  - the same id and the same content — skipped;
  - the same id, other content — **conflict**;
  - another id, the same name and the same songs — skipped;
  - another id, the same name, other songs — added, with " (2)" after its name (see *Keep both*; no question, CEO 2026-11-30);
  - otherwise — added.

#### Conflicts

- Rule: given the file has no conflicts, then it is imported right away and the result shows.
- Rule: given the file has conflicts (cases B and D, setlists with the same id and other content), then one question shows before anything is saved:
  - title: "Some songs differ from yours" (or "Some items differ from yours" when a setlist is among them),
  - a summary line of the file, e.g. "In the file: 12 new songs, 3 you already have, 2 that differ.",
  - the list "These differ from your versions:" with one line per conflict: a song as "<title> — <artist>" ("Unknown artist" when empty), a setlist as "<name> (setlist)". At most 20 lines; then "and 5 more".
  - four buttons: **Keep both** (accent), **Replace mine**, **Skip** and **Cancel**.
- Rule: the choice applies to all conflicts of this import (songs and setlists); a choice per song is not offered (CEO, 2026-11-30).
- Rule: Cancel, Escape, Back, the Android back gesture and a tap outside close the question; nothing is saved.

#### Keep both (the recommended choice)

- Rule: the song from the file is added as a new song. Its title gets " (2)" at the end, or " (3)", " (4)" … — the first number that no song on the device or in this import has with the same name. Given the title would then be longer than 200 characters, it is shortened so the number fits.
- Rule: in case B (the same id), the added song gets a new random id; the setlists of the file then point to the added song. In case D it keeps its id from the file.
- Rule: a setlist in conflict is added with a new random id and " (2)" (or the next free number) after its name, shortened to 100 characters the same way.

#### Replace mine

- Rule: your song gets the title, artist, key, format, notation, text, source and date of import from the file. It keeps its id and the time it was added; the time of its last edit is now. It stays in all your setlists.
- Rule: your setlist gets the name and the songs from the file; it keeps its id and the time it was created; the time of its last change is now.

#### Skip

- Rule: the songs and setlists in conflict are not changed and nothing is added for them.

- Rule: importing the same file again after Keep both finds the same conflicts again and adds one more copy ("(3)"); this is accepted — Skip is the choice for a file imported before.

#### Setlists of the file

- Rule: a setlist of the file always points to the songs it had in the file, wherever they ended up: to the song on the device when the song was skipped (cases A, C), when it was replaced, or when the conflict was skipped (cases B, D); to the added song otherwise.
- Rule: given a song is in a setlist twice after this (two songs of the file became one song of the device), then only its first place stays.

#### Result

- Rule: after the import is saved, a message shows with one button, Close. Its title is "Import done" and it has one line for each number that is not zero:
  - "Added: 12 songs, 1 setlist."
  - "Replaced: 2 songs." (Replace mine)
  - "Already on this device: 3 songs, 1 setlist." (skipped as the same, cases A and C)
  - "Skipped: 2 songs that differ, yours were kept." (Skip)
  - "Left out: 1 damaged song, 1 damaged setlist." (damaged records of the file)
  
  A setlist added with a number after its name without a question counts in "Added". Singular and plural as elsewhere ("1 song", "2 songs", "1 setlist"). Given nothing was added or replaced, then the title is "Nothing to import" and the same lines follow.
- Rule: after Close the screen the import was started from shows the new state (the song list or the setlists, with the new counts).
- Rule: imported songs and setlists are ordinary songs and setlists: they can be edited and deleted. Their times come from the file (an added song keeps the time it was added and last edited on the other device), so they take their place in the order of the Setlists screen by those times.

#### Saving fails

- Rule: given saving the import fails (the device's storage is full, the browser does not allow storage, or the app was updated in another tab), then nothing is saved and a message shows: "Could not import. The device's storage is full or not available. Nothing was changed." with one button, Close.
- Rule: given songs or setlists were changed in another tab after the question showed, then the import is matched again against the stored data when it is saved, with the choice already made (no new question).

#### Security

- Rule: a file is data from outside, like a song typed by the user: every field of an imported song or setlist is shown as plain text everywhere — also in the conflict question and the result. Markup such as `<script>` or `<img src=x onerror=…>` shows as written and nothing in it runs.
- Rule: the file is read only as JSON; nothing in it is ever run, and nothing in it is used as an address or a file name on the device.
- Rule: only the known fields of a song and a setlist are taken from the file (see *Checking the file*); the limits of the file size and of the numbers of songs and setlists keep a huge file from freezing the app.

## UX and visual design

Browse screens ([guidelines](../design/guidelines.md#principles)). New components: the More button and the menu ([design guidelines — Components (M8)](../design/guidelines.md#components-m8)).

### Page header with More

Songs screen (the Setlists screen the same):

```
┌────────────────────────────────┐
│ Songs              ┌──┐ ┌──┐   │  page header: title and count left;
│ 12 songs           │+ │ │⋯ │   │  + (accent, round) and ⋯ (plain, round), 8 px apart
│                    └──┘ └──┘   │
│ ┌────────────────────────────┐ │
│ │ Search title, artist       │ │
```

- **More button:** round, 44 × 44 px, `--color-surface` background, three dots drawn as an inline SVG (20 px, `--color-ink`), name "More" as a tooltip. Right-most in the header; the Add button moves left of it with a `--space-2` gap. On a 320 px phone the title keeps 288 − 44 − 8 − 44 − 8 = 184 px: "Songs" and "Setlists" fit.

### Menu

```
│ Songs              ┌──┐ ┌──┐   │
│ 12 songs           │+ │ │⋯ │   │
│        ┌─────────────────────┐ │  menu card below the button, its right edge
│        │ Import file…        │ │  on the button's right edge, 4 px below it
│        │ Export songs…       │ │  items 48 px high
│        │ Back up all         │ │
│        └─────────────────────┘ │
```

- A card on `--color-surface`, 1 px `--color-line` border, `--radius-card`, padding `--space-1` 0; 240 px wide, never wider than the column. It floats above the page (does not move the list) and scrolls away with the page header if the page scrolls.
- Items: the whole width, 48 px high, padding 0 `--space-4`, text in `body`, ink, one line. Pressed and hover: `--color-line` background; keyboard focus: the 2 px accent outline inset.
- No backdrop: the page stays visible; a tap outside closes the menu and does nothing else.

### Export songs screen

The song picker screen of [setlists.md](setlists.md#song-picker-screen) with other texts: heading "Export songs", the line below it "3 selected" (no setlist name), the bottom bar Cancel (plain) and Export (accent; faded to 40 % while disabled).

### Song view and Edit setlist

```
│ Tichá noc                      │  song header
│ Franz X. Gruber  ┌──┐          │
│                  │G │          │
│                  └──┘          │
│ ┌──────────────────┐ ┌────────┐│  Add to setlist and Export: plain pills,
│ │ + Add to setlist │ │ Export ││  8 px apart, left-aligned; they wrap to
│ └──────────────────┘ └────────┘│  two lines when they do not fit
```

- Export is a plain pill (text only, no icon). At 320 px both pills fit on one line (about 175 + 8 + 90 px of 288 px); with a larger system text they wrap, which is accepted.
- Edit setlist: the row below the list becomes Rename (plain), Export (plain), Delete setlist (danger outline), 8 px apart, wrapping when they do not fit (at 320 px Delete setlist goes to the second line).

### Questions and messages

All use the dialog component ([guidelines](../design/guidelines.md#dialog)).

- **Conflict question:** title, the summary line (`body`), the label "These differ from your versions:" (`small` 600), then the list (`body`, one line each with an ellipsis, no bullets, `--space-1` apart). The four buttons stack, full width, `--space-2` apart, in this order: Keep both (accent), Replace mine (plain), Skip (plain), Cancel (plain). Cancel is the safe choice and gets the focus, but the dialog opens scrolled to its top (the focus does not scroll it), so the summary is seen first. The content scrolls inside the dialog when it is long; the buttons scroll with it (stacked buttons: [guidelines](../design/guidelines.md#dialog-with-stacked-buttons)).
- **Export as (T-075):** the title, then two choice rows (each the whole width, at least 56 px high, the choice in `row`, its explanation in `small` muted below it; pressed `--color-line`), then Cancel.
- **Messages** (result, file errors, read and save failures): title, one or more lines of `body`, one Close button (plain).

### Self-check

- Page header: at 320 px the title has 184 px next to the two buttons; both titles fit. Landscape and wide screens have more room.
- Menu: 240 px wide fits the 288 px column at 320 px; its three items (144 px plus padding) fit a 320 px landscape phone's height (about 375 px − header).
- Conflict question: at most 20 lines of names plus 4 stacked buttons (4 × 44 + 3 × 8 = 200 px) exceed a phone in landscape — the dialog's content scrolls inside it (85 % of the height), so every button can be reached.
- Song view pills: fit at 320 px; wrap otherwise. The page never scrolls sideways (file names and song names in dialogs end with an ellipsis or wrap).

## Notes for Design / Engineering

Working notes for building M8 (from the M7 architecture check and this spec).

- **Where the code goes:**
  - `domain/library-file.js` — the Setlist file: write (songs and setlists → JSON text with the marker and version), read and check (JSON text → songs, setlists, numbers of damaged records, or an error code), file names. Uses `validateSong`, `validateSetlist`, `cleanLine`. Pure, unit-tested; a later `importer/` may reuse it.
  - `domain/import-plan.js` — matching a checked file against the device's songs and setlists (and its songs with each other): cases A–E, damaged stored ids (the plan needs the stored keys, `getAllKeys`), setlist matching and mapping, the numbered names, and the records to write for each choice. Pure; new ids come from a function passed in.
  - `domain/song-text-file.js` *(T-075)* — a song as `.cho` or `.txt` text.
  - `data/library-repository.js` — reads all songs and setlists for an export (validated, as the repositories do), and saves an import in one `database.change` over both stores. The question cannot stay open inside a transaction (IndexedDB commits it), so: read → plan → ask → in one transaction read again, plan again with the choice, write.
  - `ui/files.js` — browser file APIs, no storage: send a file out (the share menu with `navigator.canShare({ files })` on a touch device, `(pointer: coarse)`; else a download link `<a download>` with a `blob:` address, revoked afterwards), and choose and read a file (a hidden `<input type="file" accept=".json,application/json">`; the size checked from `File.size` before reading).
  - `components/menu.js` (pure: the items) and `ui/menu.js` (open beside a button, keys, closing, Back), like `dialogs.js`. The Songs and Setlists screens use them; the menu's actions live in one module both screens register (like `ui/tabs.js`), e.g. `ui/library-actions.js` (import, back up, open the export screen).
  - The song picker independent of setlists (T-072): today `song-picker-screen.js` loads a setlist and saves through `applySelection` / `setSetlistSongs`. It becomes one screen that takes what to show and what Done does (choose songs for a setlist, or export), and returns the chosen ids. A refactoring of a shared screen; no visible change for setlists.
- **Sharing:** Safari allows `navigator.share` only right after a tap; reading the songs from IndexedDB first may use up that window. Read the data when the menu opens or before the tap where possible; when `share` rejects with `NotAllowedError`, fall back to the download. `AbortError` is the user closing the share menu (nothing to show).
- **CSP:** the download link (`blob:`), `navigator.share` and reading a chosen file need no change of the policy; check it in `tests/app/e2e/csp.spec.js` (menu, export screen, questions), and add an import of a file full of attack strings to `tests/app/e2e/attack-strings.spec.js`.
- **No ADR beyond [ADR 0010](../decisions/0010-setlist-file.md), no new dependency, the database stays version 2.** New files go into the service worker's offline list.
- **Tests:** Playwright catches a download (`page.waitForEvent('download')`) and sets a file in the chooser (`setInputFiles`); the share menu is checked with a stub of `navigator.share` in an init script.

## Out of scope

- A choice per song in the conflict question (later, if needed — [inbox](../plan/inbox.md)).
- A restore that first deletes everything on the device (the import always merges).
- Importing `.cho` or `.txt` files, or text from other apps (an importer from song websites is in the inbox).
- Detecting the format (`plain` / `chordpro`) of a text pasted into the song form: an improvement task, T-076 ([improvements.md](../plan/improvements.md)).
- Automatic or cloud backup, a reminder to back up, sync between devices.
- Preferences (font size) in the backup.
- Exporting from play mode; selecting songs for export by tags (no tags yet).

## Open questions

None. iPhone sharing is checked later by the CEO on a real device (see *Sending the file out*).
