# M007 — Play mode

- **Status:** done — spec and tasks approved ([#89](https://github.com/besnik/setlist/pull/89), CEO 2026-11-29); T-058–T-063, T-029 and T-057 done

## Goal

Play a whole setlist from start to end: move from song to song with one tap, a swipe or a key, always seeing what comes next.

## Try it

Start "Friday gig" on the tablet, play through all songs with the big next button, go back one song by swiping.

## Scope

Play a setlist from the start or from a chosen song, or the (filtered) song list in order (removed after M007 by T-064, CEO 2026-11-30); Previous / Next by buttons in thumb reach, a swipe or the arrow keys; position and the next song's title; close by ×, Back or Escape; font size and screen lock as in the Song view; edit or delete the current song. Spec: [play-mode.md](../../product/specs/play-mode.md), with the Play buttons in [setlists.md](../../product/specs/setlists.md#setlist) and [songs.md](../../product/specs/songs.md#song-list); components: [design guidelines — Components (M007)](../../product/design/guidelines.md#components-m007). No ADR, no new dependency, no data change.

## Key decisions

The CEO's agreements in chat (2026-11-29) are spec rules now: a Play button on the Setlist and Songs screens (the Songs one removed later, T-064 in [M008](M008-import-export.md)), a setlist row starts play mode (a Songs row still opens the Song view), Next and Previous replace the history entry, nothing wraps at the end, a swipe needs 60 px and more sideways than up or down, a deleted current song moves on to the next one. No prototype (the Song view already exists; only the bottom bar is new).

## Tasks

Approved by the CEO with the spec PR [#89](https://github.com/besnik/setlist/pull/89) (2026-11-29). Each `hard` task got one QA run with the structure questions.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-058 | Shared stage parts: the stage top bar, the stage song (header, sheet by format, source line) and the stage behavior (font size, screen lock) moved out of the Song view into shared modules; the stage top bar and button moved into the design guidelines. No visible change; the Song view's tests stayed green | hard — refactoring and a shared contract | [Play mode — UX](../../product/specs/play-mode.md#ux-and-visual-design) | done | [#90](https://github.com/besnik/setlist/pull/90) |
| T-059 | The play screen for a setlist at its own address: Previous / Next (replacing the history entry, quick taps, focus), the arrow keys, position and next title, close rules, unknown setlist or song, changes in another tab, font size and screen lock; the play bar in the guidelines. E2e for each rule, the screen in the CSP test | hard — new screen and a routing change | [Queue](../../product/specs/play-mode.md#the-play-queue), [Content](../../product/specs/play-mode.md#content), [Previous and next](../../product/specs/play-mode.md#previous-and-next), [Close](../../product/specs/play-mode.md#close), [Font size](../../product/specs/play-mode.md#font-size-and-screen-lock) | done | [#91](https://github.com/besnik/setlist/pull/91) |
| T-060 | Start play mode from a setlist: the Play pill and the row tap on the Setlist screen; closing returns with the scroll position. E2e for the pill, an empty setlist and the row tap | standard — two changes on an existing screen | [Start](../../product/specs/play-mode.md#start-m007), [Setlist](../../product/specs/setlists.md#setlist) | done | [#92](https://github.com/besnik/setlist/pull/92) |
| T-061 | Swipe as its own module (pointer events, touch and pen, the 60 px rule, a second finger cancels, not from the bars); vertical scrolling unchanged. Unit tests of the swipe decision, e2e with touch emulation | hard — new module | [Swipe](../../product/specs/play-mode.md#swipe) | done | [#93](https://github.com/besnik/setlist/pull/93) |
| T-062 | Play the song list: the Play button on the Songs screen, the song list addresses with an optional search text, the queue rebuilt with the song search, closing to the Songs screen with its search text and scroll (also after a reload). E2e for all songs, a filtered list, a reload and a song not matching | hard — second queue, routing change | [Start](../../product/specs/play-mode.md#start-m007), [Queue](../../product/specs/play-mode.md#the-play-queue), [Close](../../product/specs/play-mode.md#close) | done | [#94](https://github.com/besnik/setlist/pull/94) |
| T-063 | Edit the current song from play mode: Save and Cancel back to the same song, an edited song no longer matching the search, Delete moving on to the next song (or the one before, or closing at the only one). E2e for each rule | hard — changes the song form's closing contract | [Edit the current song](../../product/specs/play-mode.md#edit-the-current-song), [Close](../../product/specs/play-mode.md#close) | done | [#95](https://github.com/besnik/setlist/pull/95) |

## Cleanup carried over

Built in M007: T-029 from the M003 architecture check (CEO, 2026-11-26; its last move, CEO 2026-11-29) and T-057 from the M006 architecture check (CEO, 2026-11-29).

| ID | Task | Spec | Status | PR |
|---|---|---|---|---|
| T-029 | `tools/check.js`: one shared helper that strips comments from source instead of the same regexes copied in 7 rules; the check's tests stayed green | — | done | [#96](https://github.com/besnik/setlist/pull/96) |
| T-057 | One shared failure message component instead of the same text copied in four places; the stale header comment of the dialog component updated. Standard — a small refactor of pure views, covered by the existing e2e tests | — | done | [#97](https://github.com/besnik/setlist/pull/97) |

## End-of-milestone architecture check

Engineering lead, 2026-11-29: the structure holds; no new tech debt and no new cleanup task. Stale lines of `ARCHITECTURE.md` (the domain's `songs.js` and `font-size.js`, the play routes, the play bar, the song form's closing from play mode) fixed in the close PR. Its notes for the M008 spec (where the file reader goes, one transaction for an import, the questions to decide, sharing a file on iPhone, a song picker independent of setlists) were settled in [M008](M008-import-export.md) and now live in [ARCHITECTURE.md — Import and export](../../../ARCHITECTURE.md#import-and-export) and the [spec](../../product/specs/import-export.md).

## Out of scope

Bluetooth page-turner pedals (inbox), auto-scroll, metronome, timers.
