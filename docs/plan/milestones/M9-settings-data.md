# M9 — Settings and data

- **Status:** in-progress — spec ([settings.md](../../product/specs/settings.md)) and tasks approved by merging the spec PR [#137](https://github.com/besnik/setlist/pull/137).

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

Settled in the spec PR (recommendations, confirmed by merging it): the reset also forgets the remembered places of play mode (*Continue*, T-086); when storage is refused or full, nothing changes and a message says so; after a reset the Songs screen shows.

## Key decisions

- Settings: global, one screen, reached from the More menu of the Songs and the Setlists screen (CEO, 2026-11-30 and 2026-12-02).
- Settings and the reset come before chord notation, which moved to [M10](M10-chord-notation.md) (CEO, 2026-12-05): the CEO is testing songs and needs the reset now.
- No admin mode and no hidden page: the app has no accounts, every user owns their data, so the reset is an ordinary, visible action behind a confirmation (CEO, 2026-12-05, after an analysis in chat).
- One reset action, back to the sample data; no separate "delete everything, leave the app empty" (CEO, 2026-12-05).

## Tasks

Proposed with the outline (CEO, 2026-12-05) and the spec PR; approved by merging it (#137). Order: T-087, then T-090, each in its own session and PR.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-087 | Settings screen: a *Settings…* item as the last item of the More menu on the Songs and the Setlists screen (`ui/library-actions.js`); the screen at `#/settings` (`ui/routes.js`, `ui/screens/settings-screen.js`, `ui/views/settings-view.js`, `styles/settings-screen.css`) with the back button, the heading and the *Data* section heading ready for T-090; closing as in ARCHITECTURE.md (`back()` from the Songs or Setlists screen, else `replace('#/')`); ARCHITECTURE.md route list and closing rule. E2e of both menus, opening, back button, Escape, Back, a reload of `#/settings`, 320 px | hard — new screen and route | [Settings screen](../../product/specs/settings.md#settings-screen-m9), [UX](../../product/specs/settings.md#settings-screen) | done | [#138](https://github.com/besnik/setlist/pull/138) |
| T-090 | Reset data: the text and *Reset data…* in the *Data* section; the question (Cancel, Reset as danger, points to *Back up everything*); `resetLibrary()` in `data/library-repository.js` clears both stores and writes the samples in one transaction (`change()` gets `clear`; the sample writing shared with the first-start upgrade in `data/database.js`); `forgetResumes()` in `data/settings-repository.js` (storage and memory); the list screens' `forget()` wired in `main.js`; dialog markup in `ui/views/settings-view.js`; then the Songs screen with an empty search; the failure message; font size stays; ARCHITECTURE.md updated. Unit tests of the data layer (damaged records, refused storage); e2e of confirm, cancel, no Continue after reset, font size kept | hard — deletes stored data | [Reset data](../../product/specs/settings.md#reset-data-m9), [UX](../../product/specs/settings.md#reset-question-and-failure-message) | done | [#139](https://github.com/besnik/setlist/pull/139) |

## End-of-milestone architecture check

As for every milestone (see the [close-milestone](../../../.claude/skills/close-milestone/SKILL.md) skill).

## Out of scope

- The *Chord notation* setting ([M10](M10-chord-notation.md), T-091).
- Theme and accent colour settings, the app version on the Settings screen (inbox ideas, later).
- A restore that first deletes everything (the import always merges, [import-export.md](../../product/specs/import-export.md#out-of-scope)).
