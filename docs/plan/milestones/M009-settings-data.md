# M009 — Settings and data

- **Status:** done — spec and tasks approved with the spec PR [#137](https://github.com/besnik/setlist/pull/137) (CEO, 2026-12-05); T-087 and T-090 done

## Goal

Give the app a global Settings screen and, as its first content, a way to reset the data to the state of the very first start — the CEO tests songs and setlists and needs to start again from the sample data without clearing the browser's data by hand.

## Try it

Open the More menu (⋯) on the Songs screen and choose *Settings…*. In the *Data* section choose *Reset data…* and confirm: the songs and setlists you added are gone, and the seven sample songs and the sample setlist are back, as on the very first start. The font size stays as it was. Cancel the question instead and nothing changes.

## Scope

Spec: [settings.md](../../product/specs/settings.md). No ADR, no new dependency; the database stays version 2.

- **Settings** (new screen, `#/settings`): the last item of the More menu on the Songs and the Setlists screen; a back button and one section, *Data*.
- **Reset data…** in the *Data* section: after a question (danger button, points to *Back up everything*, nothing to type) all songs and setlists are deleted and the sample songs and the sample setlist saved again, as on the very first start. It also forgets play mode's places (*Continue*); the font size stays.

## Key decisions

- Settings: global, one screen, reached from the More menu of the Songs and the Setlists screen (CEO, 2026-11-30 and 2026-12-02).
- Settings and the reset come before chord notation, which moved to [M010](M010-chord-notation.md) (CEO, 2026-12-05): the CEO is testing songs and needs the reset now.
- No admin mode and no hidden page: the app has no accounts, every user owns their data, so the reset is an ordinary, visible action behind a confirmation (CEO, 2026-12-05, after an analysis in chat).
- One reset action, back to the sample data; no separate "delete everything, leave the app empty" (CEO, 2026-12-05).
- The name *Reset data…* (CEO, 2026-12-05: plain and direct). The reset forgets play mode's places, a refused or full storage changes nothing and shows a message, after a reset the Songs screen shows (recommendations confirmed with the spec PR #137).

## Tasks

Approved with the spec PR [#137](https://github.com/besnik/setlist/pull/137) (CEO, 2026-12-05). Each `hard` task got one QA run.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-087 | Settings screen: *Settings…* as the last item of the Songs and Setlists More menus, the screen at `#/settings` with the back button, the heading and the *Data* section; closing goes back to the list screen it was opened from, else to the Songs screen. E2e of both menus, the back button, Escape, Back, a reload and 320 px | hard — new screen and route | [Settings screen](../../product/specs/settings.md#settings-screen-m009) | done | [#138](https://github.com/besnik/setlist/pull/138) |
| T-090 | Reset data: the button, the question and the failure message; the reset clears both stores and writes the samples in one transaction (the sample writing shared with the first start), forgets play mode's places and the list screens' search and scroll, then shows the Songs screen. Browser tests of the data layer (damaged records, refused storage), unit tests of forgetting the places; e2e of confirm, cancel, no Continue after a reset, font size kept | hard — deletes stored data | [Reset data](../../product/specs/settings.md#reset-data-m009) | done | [#139](https://github.com/besnik/setlist/pull/139) |

## End-of-milestone architecture check

Engineering lead, 2026-12-05: the structure holds; no new tech debt and no cleanup task. Two stale lines of `ARCHITECTURE.md` (the More menus' items: *Back up everything*, *Settings…*) fixed in the close PR (the header comment of `ui/library-actions.js` still reads "import and export": a comment-only change would need a new app version, left for the next code change there). For M010: T-091 adds one keyed preference helper to `settings-repository.js` instead of copying the font-size code (noted in its row); T-088 picks one way to pass the notation to the pure views.

## Out of scope

- The *Chord notation* setting ([M010](M010-chord-notation.md), T-091).
- Theme and accent colour settings, the app version on the Settings screen (ideas in the [inbox](../inbox.md)).
- A restore that first deletes everything (the import always merges, [import-export.md](../../product/specs/import-export.md#out-of-scope)).
