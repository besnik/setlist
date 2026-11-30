# M8 — Import and export

- **Status:** in-progress — spec and tasks proposed in the spec PR [#108](https://github.com/besnik/setlist/pull/108)

## Goal

Move songs and setlists in and out of the app as files: share a song with another guitarist, and protect the songbook against data loss — the data live only on the device, and clearing the browser data (or Safari removing data of a website not used for a while) would erase everything.

## Try it

Export one song and send it to a friend, who imports it. Export a backup on the laptop, import it on the phone: all songs and setlists are there.

## Scope

Spec: [import-export.md](../../product-specs/import-export.md); file format: [ADR 0010](../../decisions/0010-setlist-file.md).

- **The More menu (⋯)**, one pattern at the right of a screen's heading: on the Songs and Setlists screens Import file…, Export songs…, Export all (a Settings item joins it later); on the Setlist screen Export setlist; in the Song view Export song.
- **One file format** for everything: our own JSON (a setlist carries its songs); preferences are not in it.
- **Export:** everything (Export all, the backup), chosen songs (its own screen, `#/export`), one song (Song view), a setlist with its songs (Setlist screen). On a phone through the system share menu, elsewhere as a download.
- **Import:** one file, merged with the device's data. Duplicates are found by id and by content (cases A–E); conflicts get one question for the whole import (Keep both / Replace mine / Skip / Cancel); a result message at the end.
- Files checked before use, with limits on size and numbers.

## Key decisions

The CEO's agreements in chat (2026-11-30), all spec rules now: backup and restore first; one JSON format, a setlist carries its songs; no preferences in the file; the import merges (no "delete everything and restore"); the matching cases A–E with "same content" as the natural key and one choice for all conflicts, Keep both with " (2)" as the recommended choice; the question comes before anything is saved, the result after; the More menu (variant A of three: menu, settings screen, third tab); iPhone is tested later by the CEO; detecting the format of a pasted text is an improvement (T-078), not part of M8; a simpler set of exports for the MVP (CEO, after reviewing the spec PR): no text export of a song (T-077 rejected); *Export songs…* stays as its own screen, separate from the setlist's song picker, because the two flows may change apart (T-074, the shared-picker refactoring, rejected); one More-menu pattern on every screen that exports (CEO, after T-072): Export setlist in the Setlist screen's menu (not on Edit setlist), Export song in the Song view's menu (not a pill), every export named *Export …* — *Back up all* becomes *Export all*, and it stays on the list screens only. No prototype: the only uncertainty (sharing on iPhone) is tested on a device later.

## Out of scope

Automatic or cloud backup, a backup reminder, sync between devices, import from song websites, export and import of `.cho` / `.txt` files, a choice per song in the conflict question (see the [inbox](../inbox.md)).

## Tasks

Proposed with the spec PR [#108](https://github.com/besnik/setlist/pull/108); merging it approves them. Order: backup and restore first (CEO, 2026-11-30).

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-070 | The Setlist file in `domain/library-file.js` (the check of each record in `domain/library-file-records.js`, the file names in `domain/export-file-names.js`; the layers of import and export in ARCHITECTURE.md): write (marker, `fileVersion` 1, songs, setlists), read and check (size and number limits, JSON, marker, version, every record through `validateSong` / `validateSetlist` plus the cleaning of one-line fields, ids twice, unknown fields dropped, damaged counts, error codes), file names. Unit tests, also a fixed version 1 file, malformed JSON and attack strings | hard — new module and a lasting file contract (ADR 0010) | [The Setlist file](../../product-specs/import-export.md#the-setlist-file), [Checking the file](../../product-specs/import-export.md#checking-the-file) | done | [#110](https://github.com/besnik/setlist/pull/110) |
| T-071 | The import plan in `domain/import-plan.js`: match a checked file against the device's songs and setlists and its songs with each other (cases A–E, damaged stored ids, a device song replaced at most once, the same content and the same name, setlist matching and mapping, duplicates in a setlist), the numbered names " (2)", and the records to write for Keep both, Replace mine and Skip, plus the numbers for the question and the result. Pure, new ids from a function passed in; unit tests for every case | hard — new module, the core rules of the import | [Is it the same song?](../../product-specs/import-export.md#is-it-the-same-song), [Keep both](../../product-specs/import-export.md#keep-both-the-recommended-choice), [Replace mine](../../product-specs/import-export.md#replace-mine), [Setlists of the file](../../product-specs/import-export.md#setlists-of-the-file) | done | [#113](https://github.com/besnik/setlist/pull/113) |
| T-072 | The More menu and Back up all: `components/menu.js` and `ui/menu.js` (open, keys, close, Back), the More button on the Songs and Setlists screens, `ui/files.js` (share menu on a touch device, else a download), `data/library-repository.js` (read all), the menu actions module; README's "Your songs live only on this device" line points to the backup. E2e: the menu (taps, keys, Back), the downloaded file, the share stub, the CSP test | hard — new component and modules, the first file output | [The More menu](../../product-specs/import-export.md#the-more-menu), [Sending the file out](../../product-specs/import-export.md#sending-the-file-out), [Export all](../../product-specs/import-export.md#export-all) | proposed | — |
| T-073 | Import file without conflicts: the file chooser and reading (`ui/files.js`), the checks and their messages, saving the plan of T-071 in one transaction over both stores (`data/library-repository.js`, never over a damaged stored record), the result message, the save failure. A file with conflicts is not yet offered the question (it imports only its new and already-there songs and setlists, the conflicts counted as skipped). E2e for each check message, cases A, C and E, setlists, damaged records, an attack-strings file, storage refused | hard — stored data and security-sensitive input | [Choosing the file](../../product-specs/import-export.md#choosing-the-file), [Checking the file](../../product-specs/import-export.md#checking-the-file), [Setlists of the file](../../product-specs/import-export.md#setlists-of-the-file), [Result](../../product-specs/import-export.md#result), [Saving fails](../../product-specs/import-export.md#saving-fails), [Security](../../product-specs/import-export.md#security) | proposed | — |
| T-079 | Import conflicts: the conflict question (summary, list up to 20, stacked buttons, scrolled to the top), Keep both, Replace mine, Skip and Cancel, matching again with the choice when saving (changes in another tab meanwhile). E2e for cases B and D, setlist conflicts, each choice, Cancel, a second import of the same file | hard — stored data, the last step of the import flow | [Conflicts](../../product-specs/import-export.md#conflicts), [Keep both](../../product-specs/import-export.md#keep-both-the-recommended-choice), [Replace mine](../../product-specs/import-export.md#replace-mine), [Skip](../../product-specs/import-export.md#skip), [Saving fails](../../product-specs/import-export.md#saving-fails) | proposed | — |
| T-074 | The song picker independent of setlists: one screen that takes what to show and what Done does, and returns the chosen ids; *Choose songs* of a setlist works exactly as before (its e2e stay green) — **rejected** (CEO, 2026-11-30): Export songs gets its own screen instead (T-075), so the two flows can change apart | hard — refactoring of a shared screen | [Choose songs](../../product-specs/setlists.md#choose-songs-song-picker) | rejected | — |
| T-075 | Export songs: its own screen at `#/export` (`ui/screens/export-songs-screen.js`, `ui/views/export-songs-view.js`, its own styles; the shared search field, checkbox row and bottom action bar and `domain/song-search.js` reused, no code shared with the setlist's song picker): texts, Export disabled with none checked, closing after the file is sent, staying open when the share menu was closed; opened from the More menu. E2e, the CSP test | hard — a new screen and route | [Export songs](../../product-specs/import-export.md#export-songs), [Export songs screen](../../product-specs/import-export.md#export-songs-screen) | proposed | — |
| T-076 | Export one song and a setlist through the More menu: the More button at the right of the heading of the Song view (*Export song*) and of the Setlist screen (*Export setlist*: songs in the setlist's order, missing songs left out), `components/menu.js` taking the items per screen (the More button and menu of T-072 reused); file names; the read failure; rename *Back up all* to *Export all* everywhere T-072 and T-070 wrote it (the menu item, the title of its read-failure message, the README line, the comment in `domain/export-file-names.js`). E2e, the CSP test | hard — changes the shared menu component into a contract for several screens, and a More button on a stage screen | [Export a song](../../product-specs/import-export.md#export-a-song), [Export a setlist](../../product-specs/import-export.md#export-a-setlist) | proposed | — |
| T-077 | Export a song as text: `domain/song-text-file.js` (`.cho` with header directives, `.txt` with header lines, text unchanged), the "Export as" question in the Song view. Unit tests of the text, e2e of the question — **rejected** (CEO, 2026-11-30): a simpler set of exports for the MVP, idea in the inbox | standard — a small pure writer and one question | — (section removed) | rejected | — |

## Notes from the M7 architecture check

For the M8 spec (Engineering lead, 2026-11-29):

- The file reader and writer, and the format detection, go in `domain/` (pure, unit-tested, reusable by a later `importer/`).
- Import through `validateSong` / `validateSetlist`; a whole import or restore is written in one `database.change` over both stores.
- Decide in the spec: id clashes (keep the ids or give new ones — setlists then map to the new song ids), the sample songs and `importedAt`, whether a restore replaces or merges, whether the font size is in the backup, a limit on the file size.
- Choosing songs to export: the song picker is tied to a setlist today (`applySelection`, `setSetlistSongs`); make it return the chosen ids instead of copying it (a `hard` task: a refactoring of a shared screen).
- Sharing a file on iPhone needs the Web Share API (`navigator.share` with files); a download link (`<a download>` with a `blob:` address) is weaker in Safari. Check both against the CSP and add them to `csp.spec.js` and `attack-strings.spec.js`.
- Expected: no new dependency; the database stays version 2 unless the stored shape changes.
