# M10 — Chord notation

- **Status:** not started — outline agreed in chat with the CEO (2026-12-02). Was M9 until the CEO moved the Settings screen and the data reset ahead of it, into [M9 — Settings and data](M9-settings-data.md) (2026-12-05). The notation sections of `songs.md` and the *Chord notation* setting in `settings.md` are written in a spec PR when the milestone starts; the three tasks below are proposed until the CEO approves that PR.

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
- **Chords the app cannot read** (T-101, CEO, 2026-12-06): ambiguous chords are marked in the song text and listed in a warning in the Song view with a hint to fix them in Edit.
- **Spec texts that stop being true** are rewritten in the spec PR: in [songs.md](../../product/specs/songs.md) the rule "the notation does not change what is shown", the rule that chord-line detection does not know the spelled names, the help text of the Notation field ("The app shows chords as written…") and the out-of-scope line about the notation setting.

## Key decisions

- The setting lives on the global Settings screen of M9 (CEO, 2026-11-30, 2026-12-02 and 2026-12-05).
- Three values, default *As written* (CEO, 2026-12-02): the app does not change how existing songs look until the user chooses.
- Display only: the text, the key and the notation of a song are never rewritten by the setting; the setting is not in exported files.
- Ambiguous chords are shown as written (CEO, 2026-12-02).
- German spelled names are always chords; converted to `b` and `#` only with International or German, no separate value in the setting (CEO, 2026-12-02).

## Tasks

Proposed with this outline (CEO, 2026-12-02); approved with the spec PR. Order: each task in its own session and PR. The setting itself was part of T-087 until the split (2026-12-05) and is now T-091.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-091 | Chord notation setting: a *Chord notation* section on the Settings screen with three values (As written, International, German), saved in the settings repository (`localStorage`, as the font size) with the default *As written*; one keyed preference helper in `settings-repository.js` serves the font size and the notation (no second copy of the font-size code; M9 architecture check). E2e of the choice, its saving and 320 px | standard — one preference on an existing screen, the same pattern as the font size | `settings.md` (written in the spec PR) | proposed | — |
| T-088 | Chord notation in the display: the converter (`H`/`B`, `B`/`Bb`, both directions, the bass note of a slash chord, ambiguous chords as written) as a pure module with unit tests; the chosen notation in the song text of both formats in the Song view and Play mode, and in the key chip on every screen that shows it (Songs, Setlist, *Choose songs*, *Export songs…*, Song view, Play mode); songs with notation `unknown` stay as written; with a transposed song (T-098) the conversion runs after the transposition, on the text, the key chip and the transpose panel (tested). E2e of each screen | hard — shared chord model, the rules of the converter, one setting read by many screens | [Song format](../../product/specs/songs.md#song-format-m4), [Chord lines](../../product/specs/songs.md#song-view-m3), [Play mode](../../product/specs/play-mode.md) | proposed | — |
| T-089 | German spelled names: `Es`, `As`, `Des`, `Ges`, `Cis`, `Fis`, `Gis`, `Dis`, `Ais` recognized in whole chord lines, whatever the setting; shown as written with *As written* and as `b` and `#` with International or German; lines with other words stay lyrics; once chords, they are transposed too, written with letter names (T-098); unit tests with false positives (words such as `As` or `Es` at the start of a lyric line) | hard — changes what counts as a chord line in stored songs | [Chord lines](../../product/specs/songs.md#song-view-m3) | proposed | — |
| T-101 | Highlight chords the app cannot read (CEO, 2026-12-06, after T-099): chords that are not moved when transposing and not converted by the notation setting — ambiguous chords (`H` in an `international` song; `Bb`, `Hb`, `B#` in a `german` song) — are marked in the song text (e.g. a yellow or red outline), and an inline warning in the Song view header (like the transpose panel) lists them with a hint to fix them in Edit; the fix must be easy. To decide in the spec: also chords outside the pattern (`CM7`, `C6/9`; in `plain` such a word makes the line lyrics, so there is nothing to mark — only in `chordpro` brackets), always or only when transposed, play mode (outline only, no panel on stage), a one-tap fix such as "Switch to German" for a song full of `H`. After T-100 and T-089 | hard — open design choice (UI), reads the shared chord model, the Song view and play mode | [What transposing changes](../../product/specs/songs.md#song-view-m3) | proposed | — |

## End-of-milestone architecture check

As for every milestone (see the [close-milestone](../../../.claude/skills/close-milestone/SKILL.md) skill).

## Out of scope

- Transposition of songs (a separate task, T-098 in [improvements.md](../improvements.md), built on the same chord model).
- A stored conversion of songs (the text is never rewritten).
- Lowercase minor chords of some German songbooks (`fis`, `a`): they stay lyrics.
- Theme and accent colour settings (later, on the Settings screen).
