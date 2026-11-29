# M7 — Play mode

- **Status:** not started — spec and tasks are written when M6 is done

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

## Cleanup carried over

From the M3 end-of-milestone architecture check, approved by the CEO in chat (2026-11-26); moved to M6 (CEO, 2026-11-29) and on to M7 with the M6 close — its last move: built in M7 or rejected (CEO, 2026-11-29). T-057 from the M6 architecture check, approved by the CEO in chat (2026-11-29). Both are built in M7, before or alongside the play-mode tasks.

| ID | Task | Spec | Status | PR |
|---|---|---|---|---|
| T-029 | `tools/check.js`: one shared helper that strips comments from source, instead of the same two regexes copied in 7 places (6 JS rules, 1 CSS rule); tests in `tests/tools` stay green | — | approved | — |
| T-057 | One shared failure message component (e.g. `ui/components/failure-message.js`, its text and `role="alert"`) instead of the same text "Could not save the change. …" copied in four places (`components/name-dialog.js`, `views/setlist-edit-view.js`, `views/song-view.js`, `views/song-picker-view.js`); also update the stale header comment of `components/dialog.js`. Before play mode adds a fifth copy. Standard — a small refactor of pure views, the existing e2e tests cover it | — | approved | — |

## Notes from the M6 architecture check

For the M7 spec (Engineering lead, 2026-11-29):

- Share the Song view's parts with play mode instead of copying them: the sheet chosen by format and the font size buttons (`views/song-view.js`), applying the font size and resize (`screens/song-screen.js`) — moved in the first M7 task (`hard`: new screen, routing change, shared parts).
- The play queue in the address (e.g. `#/play/setlist/<id>/<songId>`, `#/play/songs/<songId>?q=<text>`), the position named by song id, not index; the filtered list rebuilt with `searchSongs`. A reload and Back keep the place.
- Spec choice for the CEO: does Next add a history entry? The lead recommends `replace`, so Back leaves play mode.
- Editing the current song: `song-form-screen.js` goes `back()` only when `from` is `song` — add play mode; define what play mode shows when the current song is deleted.
- Swipe needs a small new module (`ui/swipe.js`, pointer events); the arrow keys go through `onKeys`; the screen lock reuses `ui/wake-lock.js`; styles in their own `play-screen.css`.

## Out of scope

Bluetooth page-turner pedals (inbox), auto-scroll, metronome, timers.
