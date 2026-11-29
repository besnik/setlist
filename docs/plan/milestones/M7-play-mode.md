# M7 — Play mode

- **Status:** in-progress — spec and tasks proposed in the spec PR [#89](https://github.com/besnik/setlist/pull/89)

## Goal

Play a whole setlist from start to end: move from song to song with one tap, a swipe or a key, always seeing what comes next.

## Try it

Start "Friday gig" on the tablet, play through all songs with the big next button, go back one song by swiping.

## Scope

- Play a setlist from the start or from a chosen song; play the (filtered) song list in order.
- Previous / next: big buttons in thumb reach, swipe left / right, keyboard arrows (laptop).
- Position (`3 / 12`) and the next song's title; Escape and a close button end play mode.
- Font size controls from M3; edit the current song.
- **One tap on stage** applies to every control.

## Spec

[play-mode.md](../../product-specs/play-mode.md); the Play buttons and the changed row tap on the Setlist screen in [setlists.md](../../product-specs/setlists.md#setlist) and [songs.md](../../product-specs/songs.md#song-list). No ADR, no new dependency, no data change.

## Key decisions

The CEO's agreements in chat (2026-11-29) are spec rules now: a Play button on the Setlist and Songs screens, a setlist row starts play mode (a Songs row still opens the Song view), Next and Previous replace the history entry, nothing wraps at the end, a swipe needs 60 px and more sideways than up or down, a deleted current song moves on to the next one. No prototype (the Song view already exists; only the bottom bar is new).

## Tasks

Build in this order: T-058 → T-059 → T-060, T-061 and T-062 (any order, all after T-059) → T-063 (after T-062: its Delete rule covers the song list queue). T-029 and T-057 do not depend on play mode: any time in M7.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-058 | Shared stage parts: move the stage top bar, the song header with the sheet chosen by format (`views/song-view.js`) and applying the font size, its buttons and the screen lock (`screens/song-screen.js`) into shared modules both the Song view and play mode use; the stage top bar and stage button move from songs.md into the design guidelines' components. No visible change; the Song view's unit and e2e tests stay green | hard — refactoring and a shared contract | [Play mode — UX](../../product-specs/play-mode.md#ux-and-visual-design) | done | [#90](https://github.com/besnik/setlist/pull/90) |
| T-059 | The play screen for a setlist, opened by its address: the route `#/play/setlist/<id>/<songId>` (`ui/routes.js`), `screens/play-screen.js`, `views/play-view.js`, `components/play-bar.js`, `styles/play-screen.css`; Previous / Next (replace, quick taps, focus), the arrow keys, position and next title, close rules, unknown setlist or song, changes in another tab, font size and screen lock; the play bar added to the design guidelines' components; the play screen in the CSP test. E2e for each rule | hard — new screen and a routing change | [Queue](../../product-specs/play-mode.md#the-play-queue), [Content](../../product-specs/play-mode.md#content), [Previous and next](../../product-specs/play-mode.md#previous-and-next), [Close](../../product-specs/play-mode.md#close), [Font size](../../product-specs/play-mode.md#font-size-and-screen-lock) | done | [#91](https://github.com/besnik/setlist/pull/91) |
| T-060 | Start play mode from a setlist: the Play pill (Add songs becomes plain) and the row tap starting play mode on the Setlist screen (`screens/setlist-screen.js`, `views/setlist-view.js`, `styles/setlist-screen.css`); closing returns with the scroll position. E2e for the pill, an empty setlist and the row tap | standard — two changes on an existing screen | [Start](../../product-specs/play-mode.md#start-m7), [Setlist](../../product-specs/setlists.md#setlist) | done | [#92](https://github.com/besnik/setlist/pull/92) |
| T-061 | Swipe: `ui/swipe.js` (pointer events, touch and pen, 60 px and more sideways than up or down, a second finger cancels, not from the bars), used by the play screen; vertical scrolling unchanged. Unit tests of the swipe decision; e2e with touch emulation | hard — new module | [Swipe](../../product-specs/play-mode.md#swipe) | done | [#93](https://github.com/besnik/setlist/pull/93) |
| T-062 | Play the song list: the Play button on the Songs screen (`screens/songs-screen.js`, `views/songs-view.js`, `styles/songs-screen.css`), the routes `#/play/songs/<songId>` with an optional `?q=`, the queue rebuilt with `searchSongs`, closing back to the Songs screen with its search text and scroll (also after a reload). E2e for all songs, a filtered list, a reload and a song not matching | hard — second queue, routing change | [Start](../../product-specs/play-mode.md#start-m7), [Queue](../../product-specs/play-mode.md#the-play-queue), [Close](../../product-specs/play-mode.md#close) | done | [#94](https://github.com/besnik/setlist/pull/94) |
| T-063 | Edit the current song from play mode: Save and Cancel back to the same song (`screens/song-form-screen.js` closing rule adds `play`), an edited song no longer matching the search, Delete moving on to the next song (or the one before, or closing at the only one). E2e for each rule | hard — changes the song form's closing contract | [Edit the current song](../../product-specs/play-mode.md#edit-the-current-song), [Close](../../product-specs/play-mode.md#close) | done | [#95](https://github.com/besnik/setlist/pull/95) |

T-059, T-061, T-062 and T-063 are larger tasks: each gets the one QA run with the structure questions ([Reviews](../../company/operating-model.md#reviews)).

## Cleanup carried over

From the M3 end-of-milestone architecture check, approved by the CEO in chat (2026-11-26); moved to M6 (CEO, 2026-11-29) and on to M7 with the M6 close — its last move: built in M7 or rejected (CEO, 2026-11-29). T-057 from the M6 architecture check, approved by the CEO in chat (2026-11-29). Both are built in M7, before or alongside the play-mode tasks.

| ID | Task | Spec | Status | PR |
|---|---|---|---|---|
| T-029 | `tools/check.js`: one shared helper that strips comments from source, instead of the same two regexes copied in 7 places (6 JS rules, 1 CSS rule); tests in `tests/tools` stay green | — | done | [#96](https://github.com/besnik/setlist/pull/96) |
| T-057 | One shared failure message component (e.g. `ui/components/failure-message.js`, its text and `role="alert"`) instead of the same text "Could not save the change. …" copied in four places (`components/name-dialog.js`, `views/setlist-edit-view.js`, `views/song-view.js`, `views/song-picker-view.js`); also update the stale header comment of `components/dialog.js`. Before play mode adds a fifth copy. Standard — a small refactor of pure views, the existing e2e tests cover it | — | done | [#97](https://github.com/besnik/setlist/pull/97) |

## Notes from the M6 architecture check

For the M7 spec (Engineering lead, 2026-11-29):

- Share the Song view's parts with play mode instead of copying them: the sheet chosen by format and the font size buttons (`views/song-view.js`), applying the font size and resize (`screens/song-screen.js`) — moved in the first M7 task (`hard`: new screen, routing change, shared parts).
- The play queue in the address (e.g. `#/play/setlist/<id>/<songId>`, `#/play/songs/<songId>?q=<text>`), the position named by song id, not index; the filtered list rebuilt with `searchSongs`. A reload and Back keep the place.
- Spec choice for the CEO: does Next add a history entry? The lead recommends `replace`, so Back leaves play mode.
- Editing the current song: `song-form-screen.js` goes `back()` only when `from` is `song` — add play mode; define what play mode shows when the current song is deleted.
- Swipe needs a small new module (`ui/swipe.js`, pointer events); the arrow keys go through `onKeys`; the screen lock reuses `ui/wake-lock.js`; styles in their own `play-screen.css`.

## Out of scope

Bluetooth page-turner pedals (inbox), auto-scroll, metronome, timers.
