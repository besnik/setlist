# M8 — Import and export

- **Status:** not started — spec and tasks are written next (M7 is done)

## Goal

Move songs and setlists in and out of the app as files: share a song with another guitarist, and protect the songbook against data loss — the data live only on the device, and clearing the browser data (or Safari removing data of a website not used for a while) would erase everything.

## Try it

Export one song and send it to a friend, who imports it. Export a backup on the laptop, import it on the phone: all songs and setlists are there.

## Scope

- Analyzed as a whole once setlists exist (CEO decision).
- **Export:** one song (to share it with other musicians), several chosen songs (pick them from the list, helped by the search), a setlist, and everything as a backup.
- **Import:** one file; the app sees whether it holds one song or more and imports them. What happens to existing songs (duplicates, the same song in another version) is specified with the feature.
- **Detecting the format** (`plain` / `chordpro`) of an imported or pasted text; the user can change it.
- Files validated before use.

## Changes before the spec

Asked by the CEO in chat (2026-11-30) after trying M7.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-064 | Remove the Play button from the Songs screen: only a setlist is played (the song list has no order worth playing). Gone: the button, the `#/play/songs` addresses (an old one shows the Songs screen), the song list queue in the play screen, its e2e and unit tests; specs, guidelines and ARCHITECTURE.md updated | standard — removes code, the setlist play mode unchanged | [Start](../../product-specs/play-mode.md#start-m7), [Song list](../../product-specs/songs.md#song-list) | done | [#99](https://github.com/besnik/setlist/pull/99) |
| T-065 | Search no longer looks into the key: only the title and the artist (a one-letter search such as `G` found every song with a `g` in its title; a filter by key may come later as its own control). Placeholder is "Search title, artist"; specs, prototype reference, tests and the service worker version updated | standard — removes one condition in a shared function, UI text unchanged otherwise | [Search](../../product-specs/songs.md#search), [Choose songs](../../product-specs/setlists.md#choose-songs-song-picker) | done | [#100](https://github.com/besnik/setlist/pull/100) |

## Out of scope

Automatic or cloud backup, sync between devices, import from song websites (after the MVP, see the [inbox](../inbox.md)).

## Open questions (for the spec)

- **Songs vs. setlists:** one file format for everything, or separate ones? Does an exported setlist carry its songs (so it works on another device), and what if the songs already exist there?
- **Picking songs to export:** search and checkboxes may be enough; a filter by tags needs tags first (an idea in the [inbox](../inbox.md)).
- **File format:** our own JSON for songs and setlists, ChordPro (`.cho`) for one song so other apps can read it, or both.

## Notes from the M7 architecture check

For the M8 spec (Engineering lead, 2026-11-29):

- The file reader and writer, and the format detection, go in `domain/` (pure, unit-tested, reusable by a later `importer/`).
- Import through `validateSong` / `validateSetlist`; a whole import or restore is written in one `database.change` over both stores.
- Decide in the spec: id clashes (keep the ids or give new ones — setlists then map to the new song ids), the sample songs and `importedAt`, whether a restore replaces or merges, whether the font size is in the backup, a limit on the file size.
- Choosing songs to export: the song picker is tied to a setlist today (`applySelection`, `setSetlistSongs`); make it return the chosen ids instead of copying it (a `hard` task: a refactoring of a shared screen).
- Sharing a file on iPhone needs the Web Share API (`navigator.share` with files); a download link (`<a download>` with a `blob:` address) is weaker in Safari. Check both against the CSP and add them to `csp.spec.js` and `attack-strings.spec.js`.
- Expected: no new dependency; the database stays version 2 unless the stored shape changes.
