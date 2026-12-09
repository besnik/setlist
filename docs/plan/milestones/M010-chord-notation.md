# M010 — Chord notation

- **Status:** done — outline agreed in chat with the CEO (2026-12-02); was M009 until the CEO moved the Settings screen and the data reset ahead of it into [M009 — Settings and data](M009-settings-data.md) (2026-12-05). Spec and tasks approved with the spec PR [#166](https://github.com/besnik/setlist/pull/166) (2026-12-07); T-091, T-088 and T-089 done.
- **Spec:** [songs.md — Chord notation](../../product/specs/songs.md#chord-notation-m010) and [settings.md — Chord notation](../../product/specs/settings.md#chord-notation-m010). No ADR: [ADR P-0008](../../product/decisions/P-0008-song-format.md) already stores the text as written.

## Goal

Show the chords in the notation the musician uses: as written, international (`B`, `Bb`) or German (`H`, `B`). Add the setting to the Settings screen built in M009, and recognize German spelled names (`Es`, `As`, `Fis`) as chords.

## Try it

Set *Chord notation* to German in Settings, then open a song with the notation `international` that is written with `B` and `Bb`: it shows `H` and `B`, in the song text and in its key chip on every screen. Set it back to *As written* and the song looks as it was typed. Open a song with `Es` or `Fis` in a chord line: it is shown as chords, as `Es` and `Fis` with *As written* and as `Eb` and `F#` with International or German.

## Scope

- A global **Chord notation** setting on the Settings screen: *As written* (default), *International*, *German*. Display only: the stored text, key and notation never change, and the setting is not in exported files or the backup.
- Every place that shows chords or a key follows it: the song text in the Song view and play mode, the key chip on every screen, the transpose panel. Songs with notation `unknown` and ambiguous chords are shown as written.
- **German spelled names** (`Es`, `As`, `Des`, `Ges`, `Cis`, `Fis`, `Gis`, `Dis`, `Ais`) are chords, whatever the setting.

## Key decisions

- The setting lives on the global Settings screen of M009 (CEO, 2026-11-30, 2026-12-02 and 2026-12-05).
- Three values, default *As written* (CEO, 2026-12-02): the app does not change how existing songs look until the user chooses.
- Display only: the text, the key and the notation of a song are never rewritten by the setting; the setting is not in exported files.
- Ambiguous chords are shown as written (CEO, 2026-12-02).
- German spelled names are always chords; converted to `b` and `#` only with International or German, no separate value in the setting (CEO, 2026-12-02).
- Decided by the GM in the spec (confirmed with the spec PR, 2026-12-07): only the letters `B` and `H` are converted, nothing else is re-spelled (`A#` stays `A#`); the spelled names widen the one chord pattern of `domain/chord-name.js`, so `[Fis]` is a chord, not an unreadable one, and makes a pasted text ChordPro; the setting is a radio choice in a new *Chords* section, the first on the Settings screen, with the labels of the song form's Notation field; no prototype — one existing component (radio choice) with no real variants of layout.

## Tasks

Approved with the spec PR (CEO, 2026-12-07); each task in its own session and PR. The setting itself was part of T-087 (M009) until the split (2026-12-05).

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-091 | The *Chord notation* setting: the *Chords* section on the Settings screen with three values, saved on the device (default *As written*); one keyed preference helper in `settings-repository.js` now serves all four preferences (M009 architecture check). E2e of the choice, saving across a reload, a bad stored value, Reset data keeping it, and 320 px | standard — one preference on an existing screen, the same pattern as the font size | [Chord notation](../../product/specs/settings.md#chord-notation-m010) | done | [#167](https://github.com/besnik/setlist/pull/167) |
| T-088 | Chord notation in the display: the pure converter `domain/chord-notation.js` (`B`/`H` both ways, bass notes, ambiguous chords and `unknown` songs as written, `plain` columns kept through the helper shared with the transposer) and `chordDisplay` (transposition first, then the conversion) used by the song text, the key chip on every screen and the transpose panel. Unit tests of every example of the spec, also after a transposition; e2e of each screen, the unreadable chords panel staying as written and Back from Settings. Also the M011 cleanup in `song-header.js` | hard — shared chord model, one setting read by many screens | [Chord notation](../../product/specs/songs.md#chord-notation-m010) | done | [#168](https://github.com/besnik/setlist/pull/168) |
| T-089 | German spelled names widen the one chord pattern of `domain/chord-name.js`: chord lines, `[Fis]` no longer unreadable, ChordPro detection of a paste, transposition (written with letter names) and the conversion to `b` / `#`. Unit tests with false positives (`Es ist …`, `Asus4` still `A` + `sus4`, the accepted lyric line `Des`); e2e of a `plain` and a `chordpro` song with each setting | hard — changes what counts as a chord line in stored songs | [German spelled names](../../product/specs/songs.md#chord-notation-m010) | done | [#169](https://github.com/besnik/setlist/pull/169) |

## End-of-milestone architecture check

Engineering lead, 2026-12-07: the structure holds — `domain/chord-notation.js` is pure, `chordDisplay` is the one place that composes transposition and conversion and every display path goes through it, screens read the setting and pass it down, and the keyed preference helper removed ~60 duplicated lines. `ARCHITECTURE.md` fixed in the close PR (the converter respells spelled names; `readableChord` is the shared ambiguity rule). New tech debt: three transposer functions no longer used by the app — a cleanup task proposed to the CEO. To watch: the long domain bullet of `ARCHITECTURE.md` and `settings-view.js`.

## Out of scope

- A stored conversion of songs (the text is never rewritten).
- Lowercase minor chords of some German songbooks (`fis`, `a`): they stay lyrics.
