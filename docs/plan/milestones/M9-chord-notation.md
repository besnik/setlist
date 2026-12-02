# M9 — Chord notation

- **Status:** not started — outline agreed in chat with the CEO (2026-12-02). Spec and tasks are written and approved when the milestone starts; the three tasks below are proposed until then.

## Goal

Show the chords in the notation the musician uses: as written, international (`B`, `Bb`) or German (`H`, `B`). Build the global Settings screen that the setting needs, and make German spelled names (`Es`, `As`, `Is`) readable as `b` and `#`.

## Try it

Set *Chord notation* to German in Settings, then open a song that is written with `B` and `Bb`: it shows `H` and `B`. Set it back to *As written* and the song looks as it was typed. Open a song with `Es` or `Fis` and see it as `Eb` or `F#`.

## Scope

- **Settings** (new screen, reached from the More menu on the Songs screen, below *Export all*). The first setting is *Chord notation*, with three values:
  - *As written* (the default): nothing is converted, the screen shows the text as it is stored;
  - *International*: `H` → `B`, `B` → `Bb`;
  - *German*: `B` → `H`, `Bb` → `B`.
- The setting is **global** and only changes the display. The stored text, the stored key and the stored notation of a song never change.
- Songs with notation `unknown` are shown as written, whatever the setting.
- The chord recognizer knows the German spelled names (`Es`, `As`, `Des`, `Ges`, `Cis`, `Fis`, `Gis`, `Dis`, `Ais`) in whole chord lines, and shows them as `b` and `#`. A line that is not only chords is still shown as lyrics.
- Later, not in this milestone: transposition (inbox), theme and accent colour (they will use the Settings screen).

## Key decisions

- Settings: global, one screen, reached from the More menu (CEO, 2026-12-02).
- Three values, default *As written* (CEO, 2026-12-02): the app does not change how existing songs look until the user chooses.
- Display only: the text, the key and the notation of a song are never rewritten by the setting.

## Tasks

Proposed with this outline (CEO, 2026-12-02). Order: each task in its own session and PR.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-087 | Settings screen: a *Settings…* item below *Export all* in the More menu of the Songs screen; the screen with the back button and one setting, *Chord notation* (As written, International, German), saved in the settings repository with the default *As written*. E2e of the menu, the choice, its saving and 320 px | hard — new screen and a global preference | `settings.md` (to be written with the milestone) | proposed | — |
| T-088 | Chord notation in the display: the converter (`H`/`B`, `B`/`Bb`, both directions, the bass note of a slash chord, the key field) as a pure module with unit tests; the Song view shows the chords of both formats in the chosen notation; songs with notation `unknown` stay as written | hard — shared chord model, the rules of the converter | [Song format](../../product/specs/songs.md#song-format-m4), [Chord lines](../../product/specs/songs.md#song-view-m3) | proposed | — |
| T-089 | German spelled names: `Es`, `As`, `Des`, `Ges`, `Cis`, `Fis`, `Gis`, `Dis`, `Ais` recognized in whole chord lines and shown as `b` and `#`; lines with other words stay lyrics; unit tests with false positives (words such as `As` at the start of a lyric line). Open question for its spec: a separate value in the setting, or always `b` and `#` | hard — changes what counts as a chord line in stored songs | [Chord lines](../../product/specs/songs.md#song-view-m3) | proposed | — |

## End-of-milestone architecture check

As for every milestone (see the [close-milestone](../../../.claude/skills/close-milestone/SKILL.md) skill).

## Out of scope

- Transposition of songs (a separate inbox idea, built on the same chord model).
- A stored conversion of songs (the text is never rewritten).
- Theme and accent colour settings (later, on the Settings screen).
