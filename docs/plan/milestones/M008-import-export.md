# M008 — Import and export

- **Status:** done — spec and tasks approved with the spec PR [#108](https://github.com/besnik/setlist/pull/108) (CEO, 2026-11-30); T-070–T-073, T-075, T-076 and T-079 done, T-074 and T-077 rejected

## Goal

Move songs and setlists in and out of the app as files: share a song with another guitarist, and protect the songbook against data loss — the data live only on the device, and clearing the browser data (or Safari removing data of a website not used for a while) would erase everything.

## Try it

Export one song and send it to a friend, who imports it. Export a backup on the laptop, import it on the phone: all songs and setlists are there.

## Scope

Spec: [import-export.md](../../product/specs/import-export.md); file format: [ADR P-0010](../../product/decisions/P-0010-setlist-file.md); components: [design guidelines — Components (M008)](../../product/design/guidelines.md#components-m008). No new dependency; the database stays version 2.

- **The More menu (⋯)**, one pattern at the right of a screen's heading: on the Songs and Setlists screens Import file…, Export songs…, Export all (a Settings item joins it later); on the Setlist screen Export setlist; in the Song view Export song.
- **One file format** for everything: our own JSON (a setlist carries its songs); preferences are not in it.
- **Export:** everything (Export all, the backup), chosen songs (its own screen, `#/export`), one song (Song view), a setlist with its songs (Setlist screen). On a phone through the system share menu, elsewhere as a download.
- **Import:** one file, merged with the device's data. Duplicates are found by id and by content (cases A–E); conflicts get one question for the whole import (Keep both / Replace mine / Skip / Cancel); a result message at the end.
- Files checked before use, with limits on size and numbers.

## Key decisions

The CEO's agreements in chat (2026-11-30), all spec rules now: backup and restore first; one JSON format, a setlist carries its songs; no preferences in the file; the import merges (no "delete everything and restore"); the matching cases A–E with "same content" as the natural key and one choice for all conflicts, Keep both with " (2)" as the recommended choice; the question comes before anything is saved, the result after; the More menu (variant A of three: menu, settings screen, third tab); iPhone is tested later by the CEO; detecting the format of a pasted text is an improvement (T-078), not part of M008; a simpler set of exports for the MVP (CEO, after reviewing the spec PR): no text export of a song (T-077 rejected); *Export songs…* stays as its own screen, separate from the setlist's song picker, because the two flows may change apart (T-074, the shared-picker refactoring, rejected); one More-menu pattern on every screen that exports (CEO, after T-072): Export setlist in the Setlist screen's menu (not on Edit setlist), Export song in the Song view's menu (not a pill), every export named *Export …* — *Back up all* becomes *Export all*, and it stays on the list screens only. No prototype: the only uncertainty (sharing on iPhone) is tested on a device later.

## Tasks

Approved with the spec PR [#108](https://github.com/besnik/setlist/pull/108) (CEO, 2026-11-30). Order: backup and restore first. Each `hard` task got one QA run (light QA for the pure domain modules T-070 and T-071).

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-070 | The Setlist file: write, read and check (size and number limits, marker, version, each record through the stored-record checks plus the cleaning of one-line fields, ids twice, unknown fields dropped), file names. Unit tests, also a fixed version 1 file, malformed JSON and attack strings | hard — new module and a lasting file contract (ADR P-0010) | [The Setlist file](../../product/specs/import-export.md#the-setlist-file), [Checking the file](../../product/specs/import-export.md#checking-the-file) | done | [#110](https://github.com/besnik/setlist/pull/110) |
| T-071 | The import plan: matching a checked file against the device and its songs with each other (cases A–E, damaged stored ids, a device song replaced at most once, setlists), numbered names, the records to write for each choice and the numbers of the question and the result. Pure; unit tests for every case | hard — new module, the core rules of the import | [Is it the same song?](../../product/specs/import-export.md#is-it-the-same-song), [Keep both](../../product/specs/import-export.md#keep-both-the-recommended-choice), [Replace mine](../../product/specs/import-export.md#replace-mine), [Setlists of the file](../../product/specs/import-export.md#setlists-of-the-file) | done | [#113](https://github.com/besnik/setlist/pull/113) |
| T-072 | The More menu (taps, keys, Back) on the Songs and Setlists screens and the backup (then *Back up all*, now *Export all*): sending a file out through the share menu or a download; README points to the backup. E2e of the menu, the downloaded file, a share stub, the CSP test | hard — new component and modules, the first file output | [The More menu](../../product/specs/import-export.md#the-more-menu), [Sending the file out](../../product/specs/import-export.md#sending-the-file-out), [Back up everything](../../product/specs/import-export.md#back-up-everything) | done | [#114](https://github.com/besnik/setlist/pull/114) |
| T-073 | Import file… without the conflict question: choosing and reading the file, the checks and their messages, saving in one transaction over both stores (never over a damaged stored record), the result and the save failure. E2e for each check message, cases A, C and E, setlists, damaged records, an attack-strings file, storage refused | hard — stored data and security-sensitive input | [Choosing the file](../../product/specs/import-export.md#choosing-the-file), [Checking the file](../../product/specs/import-export.md#checking-the-file), [Result](../../product/specs/import-export.md#result), [Saving fails](../../product/specs/import-export.md#saving-fails), [Security](../../product/specs/import-export.md#security) | done | [#116](https://github.com/besnik/setlist/pull/116) |
| T-079 | Import conflicts: the question (summary, list up to 20, stacked buttons), Keep both, Replace mine, Skip and Cancel, matching again with the choice when saving; the import flow moved into its own module. E2e for cases B and D, setlist conflicts, each choice, Cancel, a second import of the same file, 320 px | hard — stored data, the last step of the import flow | [Conflicts](../../product/specs/import-export.md#conflicts), [Skip](../../product/specs/import-export.md#skip), [Saving fails](../../product/specs/import-export.md#saving-fails) | done | [#117](https://github.com/besnik/setlist/pull/117) |
| T-074 | A song picker independent of setlists, shared by Choose songs and the export — **rejected** (CEO, 2026-11-30): Export songs got its own screen instead (T-075), so the two flows can change apart | hard — refactoring of a shared screen | — | rejected | — |
| T-075 | Export songs…: its own screen at `#/export` built from the shared search field, checkbox row and bottom bar (no screen code shared with the setlist's song picker); Export disabled with none checked, closing after the file is sent, staying open when the share menu was closed. E2e, the CSP test | hard — a new screen and route | [Export songs](../../product/specs/import-export.md#export-songs), [Export songs screen](../../product/specs/import-export.md#export-songs-screen) | done | [#118](https://github.com/besnik/setlist/pull/118) |
| T-076 | Export setlist and Export song through a More button on the Setlist screen and in the Song view (the menu component now takes its items per screen); the read failure; *Back up all* renamed *Export all*. E2e, the CSP test | hard — the menu component became a contract for several screens | [Export a song](../../product/specs/import-export.md#export-a-song), [Export a setlist](../../product/specs/import-export.md#export-a-setlist) | done | [#119](https://github.com/besnik/setlist/pull/119) |
| T-077 | Export a song as a `.cho` or `.txt` file — **rejected** (CEO, 2026-11-30): a simpler set of exports for the MVP; the idea is in the inbox | standard — a small pure writer and one question | — | rejected | — |

Related: T-064 (the Play button removed from the Songs screen, an improvement done during M008) is in [improvements.md](../improvements.md).

## End-of-milestone architecture check

Engineering lead, 2026-11-30: the structure holds; no new tech debt and no cleanup task (small duplications of 2–5 lines left until a third use). Stale and missing lines of `ARCHITECTURE.md` (the import plan in the domain list, `previewImport`, sending a file out, the expected file and share errors, the CSP) fixed in the close PR; test techniques moved to `docs/harness/testing.md`. For the next work: T-078 should reuse the chord recognizer of `domain/chords.js` (the ChordPro reader takes any `[…]`), and the M009 spec decides whether the website root becomes a signpost page.

## Out of scope

Automatic or cloud backup, a backup reminder, sync between devices, import from song websites, export and import of `.cho` / `.txt` files, a choice per song in the conflict question (see the [inbox](../inbox.md)).
