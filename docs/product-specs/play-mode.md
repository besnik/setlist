# Play mode

- **Status:** draft

## Purpose

Play a whole setlist (or the song list) on stage from start to end: one song full screen, the next one a single tap, swipe or key away, always knowing where you are and what comes next. It replaces the back-and-forth between a list and the Song view during a gig.

## Behavior

### Start *(M7)*

- Rule: the Setlist screen has a Play button. Tapping it starts play mode at the setlist's first song.
- Rule: given the setlist has no songs, then the Setlist screen shows no Play button.
- Rule: tapping a song row on the Setlist screen starts play mode at that song (CEO, 2026-11-29). This replaces the M6 rule that a row opens the Song view.
- Rule: the Songs screen has a Play button. Tapping it starts play mode at the first song of the list as it is shown: all songs, or only the songs matching the search text, in the list's order.
- Rule: given the shown list is empty (no songs at all, or a search with no match), then the Songs screen shows no Play button.
- Rule: tapping a song row on the Songs screen still opens the Song view (the list is mostly for browsing; CEO, 2026-11-29).
- Rule: play mode opens at the top of the song.

### The play queue

The songs played, in order, are the **queue**: the setlist's songs in the setlist's order, or the songs of the Songs screen that match the search text, sorted as the Songs screen sorts them.

- Rule: each place in play mode has its own address: `#/play/setlist/<setlist id>/<song id>` for a setlist, `#/play/songs/<song id>` for the song list, and `#/play/songs/<song id>?q=<search text>` for a filtered song list (ids and text encoded). Given that address is opened or reloaded, then play mode shows the same song at the same place of the same queue.
- Rule: given a setlist address whose setlist does not exist, then the Setlists screen shows (address `#/setlists`). Given a song that is not in the queue (deleted, removed from the setlist, or not matching the search), then the queue's own screen shows: the Setlist screen for a setlist, the Songs screen for the song list. (When the current song is deleted from play mode, see *Edit the current song*.)
- Rule: a song of a setlist that cannot be shown (a damaged record) is left out of the queue, as on the Setlist screen.
- Rule: given the setlist or a song is changed or deleted in another tab while play mode is open, then the shown song stays until the next move; each move uses the queue as it is saved then. Given the song to move to no longer exists, then the queue's own screen shows.

### Content

- Rule: play mode shows the current song as the Song view does: the title, the artist, the key chip and the song text by its format (see [Song view](songs.md#song-view-m3) and [Song format](songs.md#song-format-m4)), with the source line when the song has one.
- Rule: play mode shows the position in the queue, e.g. `3 / 12`, and the title of the next song, e.g. "Next: Hallelujah".
- Rule: given the current song is the last one, then instead of the next title it shows "End of setlist" (setlist) or "End of list" (song list).
- Rule: play mode has no Add to setlist button and no tab bar.

### Previous and next

- Rule: the Next button shows the next song of the queue, the Previous button the one before, each with one tap. The new song opens at the top.
- Rule: given the first song, then Previous is disabled (shown faded, a tap does nothing). Given the last song, then Next is disabled. A button that becomes disabled while it has the keyboard focus keeps it (so the arrow keys and Escape keep working). Nothing wraps around and play mode never closes by itself.
- Rule: given a queue of one song, then both are disabled and the position reads `1 / 1`.
- Rule: quick taps are never lost: three quick taps on Next move three songs further (and stop at the last song).
- Rule: given a keyboard, the Right arrow key acts as Next and the Left arrow key as Previous. A key pressed together with Alt, Ctrl, Meta or Shift does nothing in play mode (Alt + Left is the browser's Back).
- Rule: moving to another song does not add an entry to the browser's history: it replaces the current one (CEO, 2026-11-29). So Back always leaves play mode, however many songs were played.

### Swipe

- Rule: on a touch screen, a swipe to the left (the finger moves from right to left) acts as Next, a swipe to the right as Previous.
- Rule: a move counts as a swipe only when the finger moves at least 60 px sideways and more sideways than up or down (CEO, 2026-11-29), measured from where the finger touched to where it was lifted. Any other move scrolls the song text as usual and never changes the song.
- Rule: a second finger on the screen (e.g. a pinch) cancels the swipe. A move that starts on the top bar or the play bar is not a swipe.
- Rule: given the first or last song, a swipe in the direction with no song does nothing.
- Rule: swiping is an extra way, never the only one: everything a swipe does, the buttons do too (design principle *Nothing hidden that matters*).

### Close

- Rule: play mode has a close button (×). The close button, the browser's Back, the Android back gesture and the Escape key end play mode and return to the screen it was started from — the Setlist screen or the Songs screen — with that screen's scroll position (and, for the Songs screen, its search text).
- Rule: given a filtered song list address (`?q=`) opened directly or reloaded, when play mode ends, then the Songs screen shows with that text as its search text.
- Rule: given play mode was opened directly by its address (no screen of the app before it), when the user taps × or presses Escape, then the queue's own screen shows (the Setlist screen or the Songs screen); the app does not leave to the previous website.

### Font size and screen lock

- Rule: play mode has the A− and A+ buttons of the Song view, with the same steps and limits. The size is the same one the Song view uses: changed in play mode, it is changed for the Song view too, and it is remembered the same way.
- Rule: the font size stays when moving to another song.
- Rule: while play mode is shown, the screen does not turn off or lock by itself, by the same rules as the Song view (see *Screen stays on* in [songs.md](songs.md#song-view-m3)), also across moving between songs.

### Edit the current song

- Rule: play mode has an Edit button. It opens the song form of the current song, as from the Song view (see [Edit](songs.md#manage-songs-m5)).
- Rule: given play mode → Edit → Save (with or without changes), then play mode shows the same song at the same place, with the changes; the form is not left in the history, so ×, Back or Escape then end play mode as usual.
- Rule: given play mode → Edit → Cancel (or Back, Escape, after the discard question when there are changes), then play mode shows the same song again.
- Rule: given the song list is played with a search text, and the edit makes the song no longer match it, then play mode still shows the edited song; Previous and Next continue from its place in the title order among the matching songs. (Its address keeps working until the user moves on; after a reload, the rule for a song not in the queue applies.)
- Rule: given play mode → Edit → Delete song, then play mode shows the song that came after the deleted one, and the position counts without it (`3 / 12` becomes `3 / 11`). Given the deleted song was the last one, then the song before it shows. Given it was the only song, then play mode ends and the queue's own screen shows (the Setlist screen, now empty, or the Songs screen).
- Rule: after the delete, Back from play mode leads to where play mode was started from, as usual.

## UX and visual design

Play mode is a **stage screen** ([guidelines](../design/guidelines.md#principles)): the song first, few large controls in reach of the thumb. It reuses the Song view's stage top bar and stage buttons ([guidelines](../design/guidelines.md#components-m7)), song header and song sheet ([songs.md](songs.md#song-view-screen-m3)) and adds a **play bar** at the bottom.

Phone, 320 px wide (288 px column):

```
┌────────────────────────────────┐
│ ┌──┐ ┌──┐          ┌──┐  ┌──┐  │  stage top bar (as the Song view), sticky:
│ │× │ │✎ │          │A−│  │A+│  │  × and Edit left, A− and A+ right
│ └──┘ └──┘          └──┘  └──┘  │
├────────────────────────────────┤
│                                │
│ House of the Rising            │  song header and sheet, as the Song view
│ Sun                            │
│ Traditional  ┌──┐              │
│              │Am│              │
│              └──┘              │
│    Am      C        D          │
│ There is a house in New        │
│ Orleans                        │
│ …                              │  bottom padding: play bar height + 24 px
├────────────────────────────────┤  1 px --color-line
│ ┌──────┐    3 / 12   ┌────────┐│  play bar, fixed at the bottom:
│ │  ‹   │  Next: Hall…│   ›    ││  8 + 64 + 8 px + the bottom safe area
│ └──────┘             └────────┘│
└────────────────────────────────┘
   Previous 64 × 64     Next 96 × 64 (accent)
```

- **Play bar:** fixed at the bottom of the window, opaque `--color-bg` background with a 1 px `--color-line` top border (the sheet scrolls under it unseen), padding `--space-2` `--gutter` plus the bottom safe area (`env(safe-area-inset-bottom)`); in the 720 px column it spans the column, the background the full window width. One row: Previous on the left, the position block in the middle, Next on the right, `--space-2` apart.
- **Previous:** 64 × 64 px, `--radius-pill`, `--color-surface`, a drawn left chevron in ink; name "Previous song".
- **Next:** 96 × 64 px, `--radius-pill`, `--color-accent-fill` with a drawn right chevron in `--color-on-accent` (as every accent button); name "Next song". It is the wider and the only colored button: the one tapped most, by the right thumb.
- Both have pressed, keyboard focus and disabled (faded, as the stage button) states.
- **Position block:** centered, takes the remaining width (`min-width: 0`). Line 1: the position `3 / 12` in the `row` step (17 px, 600, ink, tabular figures). Line 2: "Next: <title>" or "End of setlist" / "End of list" in `small`, `--color-muted`, one line with an ellipsis (a long title is shortened here only; the stage title in the header still wraps).
- **Stage top bar:** exactly the Song view's (×, Edit, A−, A+). No setlist name in it: on a 320 px phone the four 56 px buttons leave no room, and the position block already says where you are (the prototype's "context" in the top bar is left out).
- **Song sheet:** the Song view's; its bottom padding grows by the play bar's height, so the last line can scroll above the bar.
- **Changing the song:** the new song replaces the old one at once, scrolled to the top; no animation.
- **Setlist screen:** a Play pill comes first in the row of pills under the heading: accent, a drawn ▶ and the text "Play". Add songs becomes a plain pill (one accent pill per row), Edit stays plain. No Play pill when the setlist is empty.

```
│ Friday gig                     │
│ 3 songs                        │
│ ┌────────┐ ┌────────────┐ ┌──────┐
│ │▶ Play  │ │+ Add songs │ │ Edit │   pills wrap onto a second line
│ └────────┘ └────────────┘ └──────┘   when the column is too narrow
```

- **Songs screen:** a round 44 px Play button (`--color-surface`, a drawn ▶ in ink; name "Play songs") left of the round Add button in the page header, `--space-2` apart; the Add button stays the only accent one. No Play button while the shown list is empty.

```
│ Songs              ┌──┐ ┌──┐   │  Play (plain) and Add (accent),
│ 7 songs            │▶ │ │+ │   │  round 44 px, centered on the header
│                    └──┘ └──┘   │
```

**Self-check** (every rule against the numbers):

- Stage touch sizes: × / Edit / A− / A+ 56 px, Previous and Next 64 px high (≥ 56 px, as the guidelines ask); Next 96 px wide on the thumb side.
- Phone portrait 320 × 568: top bar 73 px + play bar 81 px leave 414 px; minus the song header (about 100 px) about 13 lines of song at 16 px (line height 24 px) on the first screen.
- Phone landscape 568 × 320 (the smallest): 320 − 73 − 81 = 166 px, about 6 lines at 16 px once the header has scrolled away (2–3 lines on the first screen), 3 at 32 px. Cramped; the user scrolls. A later option (not in M7): hide the bars in a short landscape window.
- 320 px row of the play bar: 64 + 8 + 112 + 8 + 96 = 288 px; the position block gets 112 px, about 15 characters of "Next: …" at 14 px before the ellipsis. "End of setlist" fits.
- Swipe: 60 px is less than a third of the narrowest column (288 px), so a swipe fits on every screen; vertical scrolling stays the default for any other move.
- Setlist screen pills at 320 px: Play (~92 px) + Add songs (~128 px) + Edit (~68 px) + gaps 16 px ≈ 304 px > 288 px, so Edit wraps onto a second line on the smallest phone; from 360 px they fit in one row.
- Songs header at 320 px: two 44 px buttons + 8 px leave 192 px for "Songs" and the count — enough.
- Light and dark: only existing tokens (`--color-accent-fill` and `--color-on-accent`, surface, ink, muted, line, bg), whose contrast is checked in the guidelines.

## Notes for Design / Engineering

Working notes for M7 (from the M6 architecture check, [M7](../plan/milestones/M7-play-mode.md#notes-from-the-m6-architecture-check)):

- **Shared stage parts** (T-058, done): `components/stage-bar.js` (`stageBar({ editHash, fontSize })`: ×, Edit, A−, A+; the close action is `close-stage`, which each screen registers), `components/stage-song.js` (`stageSong(song, fontSize)`: the song header, the sheet chosen by format, the source line) and `ui/stage.js` (`startStage(root, fontSize)` → `{ fontSize(), stop() }`: the A− / A+ actions, applying the size in place, saving it, and the screen lock). Close, Edit and the keys stay with each screen. Their styles are in `styles/components.css`; the stage top bar and stage button are in the [design guidelines](../design/guidelines.md#components-m7).
- **Routes** (`ui/routes.js`): `#/play/setlist/<id>/<songId>`, `#/play/songs/<songId>` with an optional `?q=` inside the hash; the position is named by song id, never by index, so a reload and Back keep the place. The filtered queue is rebuilt with `searchSongs` (`domain/song-search.js`) — the one search rule. Built (T-062): one play screen for both queues (`createPlaySetlistScreen`, `createPlaySongsScreen` in `screens/play-screen.js`); a blank search text adds no `?q=`. Loading a song list address hands its search text to the Songs screen (`setSearch`), so closing shows it also after a reload or a direct address.
- **Play screen:** `screens/play-screen.js` + `views/play-view.js` (the play bar as a component, e.g. `components/play-bar.js`), styles in `styles/play-screen.css`. Next / Previous use `navigation.replace` (no history entry). Quick taps: the screen moves within its loaded queue and replaces the address; the router's drop of data for an older address must not lose a move.
- **Closing:** × and Escape go `back()` when `from` is the queue's screen (`setlist` or `songs`), else `replace` with that screen's address. Because moves replace the entry, `from` stays the screen play mode was started from.
- **Keys** through `onKeys`: `ArrowLeft`, `ArrowRight`, `Escape`, ignoring presses with modifiers.
- **Swipe** (T-061): a small module `ui/swipe.js` (pointer events, touch and pen only; `touch-action: pan-y` on the sheet, so the browser keeps vertical scrolling). Started and stopped by the play screen.
- **Edit and delete** (T-063, built): the song form goes `back()` after Save and Delete when `from` is `song`, `play-setlist` or `play-songs`. The play screen remembers the place it showed last (address, the queue's song ids, the index). Going back to that address after a Delete, its `missing` gives the song after the deleted one in the remembered queue, else the one before, else the queue's own screen; the router replaces the address, so Back still leaves play mode.
- **The edited song no longer matching the search** (T-063, built): at the remembered address the song stays in the song list's queue at its title-order place (the queue's `pick` with a kept song); each move steps from it, and the queue at the new place leaves it out. A reload forgets the place.
- **Wake lock:** reuse `ui/wake-lock.js`; keep it across song changes (do not release and request again on each move if avoidable).
- **CSP test:** add the play screen to `tests/app/e2e/csp.spec.js`.
- No new dependency, no ADR, no data change (database stays version 2).

## Out of scope

- Bluetooth page-turner pedals (PageUp / PageDown keys; in the [inbox](../plan/inbox.md)), auto-scroll, metronome, timers, song durations.
- Add to setlist from play mode; changing the setlist's order or songs from play mode.
- Wrapping around from the last song to the first; closing play mode by itself at the end.
- Hiding the bars (a "fullscreen" toggle) and the browser's own fullscreen API.
- Remembering where a setlist was left after play mode is closed (the address keeps the place while the entry exists).
- A swipe with a mouse.

## Open questions

None.
