# M9 — Settings and data

- **Status:** not started — outline agreed in chat with the CEO (2026-12-05). The spec (`settings.md`, and the More menu rows in `import-export.md`) and the UX of the Settings screen are written in a spec PR when the milestone starts; the two tasks below are proposed until the CEO approves that PR.

## Goal

Give the app a global Settings screen and, as its first content, a way to reset the data to the state of the very first start — the CEO tests songs and setlists and needs to start again from the sample data without clearing the browser's data by hand.

## Try it

Open the More menu (⋯) on the Songs screen and choose *Settings…*. In the *Data* section choose *Reset data…* and confirm: the songs and setlists you added are gone, and the seven sample songs and the sample setlist are back, as on the very first start. The font size stays as it was. Cancel the question instead and nothing changes.

## Scope

- **Settings** (new screen). A *Settings…* item is the last item of the More menu on both the Songs and the Setlists screen (CEO, 2026-11-30, see [import-export.md](../../product/specs/import-export.md#the-more-menu)); the screen has a back button and, in this milestone, one section: *Data*.
- **Reset data…** in the *Data* section (name chosen by the CEO, 2026-12-05: plain and direct). After a confirmation question it deletes all songs and all setlists and saves the sample songs and the sample setlist again, as on the very first start ([songs.md — Saved on the device](../../product/specs/songs.md#manage-songs-m5), [setlists.md — Sample setlist](../../product/specs/setlists.md#sample-setlist)).
- The question says plainly that all songs and setlists will be deleted and recommends *Back up everything* first; the confirm button is a danger button. No typing of a word to confirm.
- Preferences of the device (font size) are not reset.
- **Spec texts that stop being true** are rewritten in the spec PR: in [import-export.md](../../product/specs/import-export.md) the note that a Settings item joins the menus later; in [songs.md](../../product/specs/songs.md) and [setlists.md](../../product/specs/setlists.md) the rules that the sample songs and the sample setlist "never come back by themselves" (they still never come back by themselves, but *Reset data…* brings them back).

Open for the spec PR: whether the reset also forgets the remembered places of play mode (*Continue*, T-086), and what the screen does when storage is refused.

## Key decisions

- Settings: global, one screen, reached from the More menu of the Songs and the Setlists screen (CEO, 2026-11-30 and 2026-12-02).
- Settings and the reset come before chord notation, which moved to [M10](M10-chord-notation.md) (CEO, 2026-12-05): the CEO is testing songs and needs the reset now.
- No admin mode and no hidden page: the app has no accounts, every user owns their data, so the reset is an ordinary, visible action behind a confirmation (CEO, 2026-12-05, after an analysis in chat).
- One reset action, back to the sample data; no separate "delete everything, leave the app empty" (CEO, 2026-12-05).

## Tasks

Proposed with this outline (CEO, 2026-12-05); approved with the spec PR. Order: each task in its own session and PR.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-087 | Settings screen: a *Settings…* item as the last item of the More menu on the Songs and the Setlists screen; the screen (its own address) with the back button and an empty *Data* section ready for T-090. E2e of both menus, opening and leaving the screen, and 320 px | hard — new screen and route | `settings.md` (written in the spec PR) | proposed | — |
| T-090 | Reset data: *Reset data…* in the *Data* section of Settings; a confirmation question (danger button, recommends a backup); in one transaction deletes all songs and setlists and saves the sample songs and the sample setlist again; preferences stay. Unit tests of the data layer, e2e of confirm and cancel | hard — deletes stored data | `settings.md` (written in the spec PR) | proposed | — |

## End-of-milestone architecture check

As for every milestone (see the [close-milestone](../../../.claude/skills/close-milestone/SKILL.md) skill).

## Out of scope

- The *Chord notation* setting ([M10](M10-chord-notation.md), T-091).
- Theme and accent colour settings, the app version on the Settings screen (inbox ideas, later).
- A restore that first deletes everything (the import always merges, [import-export.md](../../product/specs/import-export.md#out-of-scope)).
