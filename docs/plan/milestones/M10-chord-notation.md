# M10 — Chord notation

- **Status:** in-progress — outline agreed in chat with the CEO (2026-12-02). Was M9 until the CEO moved the Settings screen and the data reset ahead of it, into [M9 — Settings and data](M9-settings-data.md) (2026-12-05). Spec written (2026-12-07): [songs.md — Chord notation](../../product/specs/songs.md#chord-notation-m10) and [settings.md — Chord notation](../../product/specs/settings.md#chord-notation-m10); the three tasks below are approved by merging the spec PR. T-091, T-088 and T-089 done; next: the milestone close.

## Goal

Show the chords in the notation the musician uses: as written, international (`B`, `Bb`) or German (`H`, `B`). Add the setting to the Settings screen built in M9, and recognize German spelled names (`Es`, `As`, `Fis`) as chords.

## Try it

Set *Chord notation* to German in Settings, then open a song with the notation `international` that is written with `B` and `Bb`: it shows `H` and `B`, in the song text and in its key chip on every screen. Set it back to *As written* and the song looks as it was typed. Open a song with `Es` or `Fis` in a chord line: it is shown as chords, as `Es` and `Fis` with *As written* and as `Eb` and `F#` with International or German.

## Scope

- **Chord notation setting** on the Settings screen (built in [M9](M9-settings-data.md)), with three values:
  - *As written* (the default): nothing is converted, the screen shows the text as it is stored;
  - *International*: the chords of a `german` song are shown with `H` → `B`, `B` → `Bb`;
  - *German*: the chords of an `international` song are shown with `B` → `H`, `Bb` → `B`.
- The setting is **global**, a preference of the device, and only changes the display. The stored text, the stored key and the stored notation of a song never change. Like the font size it is not in exported files or the backup ([import-export.md](../../product/specs/import-export.md), CEO, 2026-11-30).
- **Where chords are shown**, all of them follow the setting: the song text in the Song view and in Play mode (both formats, the bass note of a slash chord included), and the key chip on the Songs screen, the Setlist screen, *Choose songs*, *Export songs…*, the Song view and Play mode.
- Songs with notation `unknown` are shown as written, whatever the setting.
- **Ambiguous chords are shown as written** (CEO, 2026-12-02): the converter does not guess. Examples: `Bb` or `Hb` in a `german` song, `H` in an `international` song.
- **German spelled names** (`Es`, `As`, `Des`, `Ges`, `Cis`, `Fis`, `Gis`, `Dis`, `Ais`): chord-line detection recognizes them as chords, whatever the setting. They are shown as written with *As written*, and as `b` and `#` (`Eb`, `F#`) with International or German (CEO, 2026-12-02). A line that is not only chords is still shown as lyrics.
- **Spec texts that stop being true** are rewritten in the spec PR: in [songs.md](../../product/specs/songs.md) the rule "the notation does not change what is shown", the rule that chord-line detection does not know the spelled names, the help text of the Notation field ("The app shows chords as written…") and the out-of-scope line about the notation setting.

## Key decisions

- The setting lives on the global Settings screen of M9 (CEO, 2026-11-30, 2026-12-02 and 2026-12-05).
- Three values, default *As written* (CEO, 2026-12-02): the app does not change how existing songs look until the user chooses.
- Display only: the text, the key and the notation of a song are never rewritten by the setting; the setting is not in exported files.
- Ambiguous chords are shown as written (CEO, 2026-12-02).
- German spelled names are always chords; converted to `b` and `#` only with International or German, no separate value in the setting (CEO, 2026-12-02).
- Spec PR (GM, for the CEO to confirm by the merge): only the letters `B` and `H` are converted, nothing else is re-spelled (`A#` stays `A#`); the spelled names widen the one chord pattern of `domain/chord-name.js`, so `[Fis]` is a chord, not an unreadable one, and makes a pasted text ChordPro; the setting is a radio choice in a new *Chords* section, the first on the Settings screen, with the labels of the song form's Notation field; no prototype — one existing component (radio choice) with no real variants of layout.

## Tasks

Proposed with this outline (CEO, 2026-12-02); approved by merging the spec PR. Order: T-091, T-088, T-089, each task in its own session and PR. The setting itself was part of T-087 until the split (2026-12-05) and is now T-091.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-091 | Chord notation setting: a *Chord notation* section on the Settings screen with three values (As written, International, German), and their texts, saved in the settings repository (`localStorage`, as the font size) with the default *As written*; one keyed preference helper in `settings-repository.js` serves the font size, the columns, *Show videos in play mode* and the notation (no fourth copy of the get/set code; M9 architecture check). The setting does nothing yet: T-088 reads it. E2e of the choice, its saving across a reload, a bad stored value, Reset data keeping it, and 320 px; the service worker version | standard — one preference on an existing screen, the same pattern as the font size; the helper is a small refactoring inside one file with its tests | [Chord notation](../../product/specs/settings.md#chord-notation-m10) | done | [#167](https://github.com/besnik/setlist/pull/167) |
| T-088 | Chord notation in the display: the converter (`H`/`B`, `B`/`Bb`, both directions, the bass note of a slash chord, ambiguous chords as written, a `plain` chord line keeping its columns through one helper shared with `transposeChordLine`) as a pure module `domain/chord-notation.js` with unit tests; the chosen notation in the song text of both formats in the Song view and Play mode, and in the key chip on every screen that shows it (Songs, Setlist, *Choose songs*, *Export songs…*, Song view, Play mode); songs with notation `unknown` stay as written; with a transposed song (T-098) the conversion runs after the transposition, on the text, the key chip and the transpose panel (tested). E2e of each screen. Reuse the ambiguity rule of `domain/transpose.js` and `parseChord` / `formatChord`, no second table. The unreadable chords panel (its list and *Switch to …*) and the song form stay as written (e2e: a `german` song with *International* shows converted text, its panel still lists `Bb`); Back from Settings shows the list in the new notation with its scroll position (e2e); the new Notation help text of the song form; the service worker `FILES` and `VERSION`. Unit tests use letter names only (spelled names come in T-089). Cleanup from the M11 check: `domain/song-header.js` imports `NOTATIONS` from `domain/songs.js` instead of its own set, and its doubled first comment line is tidied | hard — shared chord model, the rules of the converter, one setting read by many screens | [Chord notation](../../product/specs/songs.md#chord-notation-m10), [Song format](../../product/specs/songs.md#song-format-m4), [Play mode](../../product/specs/play-mode.md) | done | [#168](https://github.com/besnik/setlist/pull/168) |
| T-089 | German spelled names: `Es`, `As`, `Des`, `Ges`, `Cis`, `Fis`, `Gis`, `Dis`, `Ais` recognized in whole chord lines, whatever the setting; shown as written with *As written* and as `b` and `#` with International or German; lines with other words stay lyrics; once chords, they are transposed too, written with letter names (T-098); unit tests with false positives (words such as `As` or `Es` at the start of a lyric line), `Asus4` still `A` + `sus4`. The spelled names widen the one chord pattern (`parseChord` / `isChord` of `domain/chord-name.js`; spec PR): `[Fis]` stops being an unreadable chord and `[Es]` in a pasted text makes it ChordPro (one more case in `song-header.test.js`); the transposer knows their notes. With the converter of T-088 in place, they are shown with `b` and `#` (unit tests `Es` → `Eb`, `Fismi7` → `F#mi7`, `Ais` stays `A#` with German; e2e of a `plain` and a `chordpro` song with each setting); the accepted false positive (a lyric line `Des` is a chord line and moves with the transposition) pinned by a unit test | hard — changes what counts as a chord line in stored songs | [German spelled names](../../product/specs/songs.md#chord-notation-m10), [Chord lines](../../product/specs/songs.md#song-view-m3) | done | [#169](https://github.com/besnik/setlist/pull/169) |

## End-of-milestone architecture check

As for every milestone (see the [close-milestone](../../../.claude/skills/close-milestone/SKILL.md) skill).

## Out of scope

- Transposition of songs (a separate task, T-098 in [improvements.md](../improvements.md), built on the same chord model).
- A stored conversion of songs (the text is never rewritten).
- Lowercase minor chords of some German songbooks (`fis`, `a`): they stay lyrics.
- Theme and accent colour settings (later, on the Settings screen).
