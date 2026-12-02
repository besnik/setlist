# M9 — Chord notation

- **Status:** not started — outline agreed in chat with the CEO (2026-12-02). The spec (`settings.md`, the notation sections of `songs.md`) and the UX of the Settings screen are written in a spec PR when the milestone starts; the three tasks below are proposed until the CEO approves that PR.

## Goal

Show the chords in the notation the musician uses: as written, international (`B`, `Bb`) or German (`H`, `B`). Build the global Settings screen that the setting needs, and recognize German spelled names (`Es`, `As`, `Fis`) as chords.

## Try it

Set *Chord notation* to German in Settings, then open a song with the notation `international` that is written with `B` and `Bb`: it shows `H` and `B`, in the song text and in its key chip on every screen. Set it back to *As written* and the song looks as it was typed. Open a song with `Es` or `Fis` in a chord line: it is shown as chords, as `Es` and `Fis` with *As written* and as `Eb` and `F#` with International or German.

## Scope

- **Settings** (new screen). A *Settings…* item is the last item of the More menu on both the Songs and the Setlists screen (CEO, 2026-11-30, see [import-export.md](../../product/specs/import-export.md#the-more-menu)). The first setting is *Chord notation*, with three values:
  - *As written* (the default): nothing is converted, the screen shows the text as it is stored;
  - *International*: the chords of a `german` song are shown with `H` → `B`, `B` → `Bb`;
  - *German*: the chords of an `international` song are shown with `B` → `H`, `Bb` → `B`.
- The setting is **global**, a preference of the device, and only changes the display. The stored text, the stored key and the stored notation of a song never change. Like the font size it is not in exported files or the backup ([import-export.md](../../product/specs/import-export.md), CEO, 2026-11-30).
- **Where chords are shown**, all of them follow the setting: the song text in the Song view and in Play mode (both formats, the bass note of a slash chord included), and the key chip on the Songs screen, the Setlist screen, *Choose songs*, *Export songs…*, the Song view and Play mode.
- Songs with notation `unknown` are shown as written, whatever the setting.
- **Ambiguous chords are shown as written** (CEO, 2026-12-02): the converter does not guess. Examples: `Bb` or `Hb` in a `german` song, `H` in an `international` song.
- **German spelled names** (`Es`, `As`, `Des`, `Ges`, `Cis`, `Fis`, `Gis`, `Dis`, `Ais`): chord-line detection recognizes them as chords, whatever the setting. They are shown as written with *As written*, and as `b` and `#` (`Eb`, `F#`) with International or German (CEO, 2026-12-02). A line that is not only chords is still shown as lyrics.
- **Spec texts that stop being true** are rewritten in the spec PR: in [songs.md](../../product/specs/songs.md) the rule "the notation does not change what is shown", the rule that chord-line detection does not know the spelled names, the help text of the Notation field ("The app shows chords as written…") and the out-of-scope line about the notation setting; in [import-export.md](../../product/specs/import-export.md) the note that a Settings item joins the menus later.

## Key decisions

- Settings: global, one screen, reached from the More menu of the Songs and the Setlists screen (CEO, 2026-11-30 and 2026-12-02).
- Three values, default *As written* (CEO, 2026-12-02): the app does not change how existing songs look until the user chooses.
- Display only: the text, the key and the notation of a song are never rewritten by the setting; the setting is not in exported files.
- Ambiguous chords are shown as written (CEO, 2026-12-02).
- German spelled names are always chords; converted to `b` and `#` only with International or German, no separate value in the setting (CEO, 2026-12-02).

## Tasks

Proposed with this outline (CEO, 2026-12-02); approved with the spec PR. Order: each task in its own session and PR.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-087 | Settings screen: a *Settings…* item as the last item of the More menu on the Songs and the Setlists screen; the screen with the back button and one setting, *Chord notation* (As written, International, German), saved in the settings repository (`localStorage`, as the font size) with the default *As written*. E2e of both menus, the choice, its saving and 320 px | hard — new screen and a global preference | `settings.md` (written in the spec PR) | proposed | — |
| T-088 | Chord notation in the display: the converter (`H`/`B`, `B`/`Bb`, both directions, the bass note of a slash chord, ambiguous chords as written) as a pure module with unit tests; the chosen notation in the song text of both formats in the Song view and Play mode, and in the key chip on every screen that shows it (Songs, Setlist, *Choose songs*, *Export songs…*, Song view, Play mode); songs with notation `unknown` stay as written. E2e of each screen | hard — shared chord model, the rules of the converter, one setting read by many screens | [Song format](../../product/specs/songs.md#song-format-m4), [Chord lines](../../product/specs/songs.md#song-view-m3), [Play mode](../../product/specs/play-mode.md) | proposed | — |
| T-089 | German spelled names: `Es`, `As`, `Des`, `Ges`, `Cis`, `Fis`, `Gis`, `Dis`, `Ais` recognized in whole chord lines, whatever the setting; shown as written with *As written* and as `b` and `#` with International or German; lines with other words stay lyrics; unit tests with false positives (words such as `As` or `Es` at the start of a lyric line) | hard — changes what counts as a chord line in stored songs | [Chord lines](../../product/specs/songs.md#song-view-m3) | proposed | — |

## End-of-milestone architecture check

As for every milestone (see the [close-milestone](../../../.claude/skills/close-milestone/SKILL.md) skill).

## Out of scope

- Transposition of songs (a separate inbox idea, built on the same chord model).
- A stored conversion of songs (the text is never rewritten).
- Lowercase minor chords of some German songbooks (`fis`, `a`): they stay lyrics.
- Theme and accent colour settings (later, on the Settings screen).
