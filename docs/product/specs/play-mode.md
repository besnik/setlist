# Play mode

- **Status:** draft — M201 adds *Full screen*

## Purpose

Play a whole setlist on stage from start to end: one song full screen, the next one a single tap, swipe or key away, always knowing where you are and what comes next. It replaces the back-and-forth between a list and the Song view during a gig.

## Behavior

### Start *(M007)*

- Rule: the Setlist screen has a Play button. Tapping it starts play mode at the setlist's first song. Each setlist with songs has the same Play button on the Setlists screen too (T-152, [setlists.md](setlists.md#setlists-screen)).
- Rule: given the setlist has no songs, then the Setlist screen (and its row on the Setlists screen) shows no Play button.
- Rule: tapping a song row on the Setlist screen starts play mode at that song (CEO, 2026-11-29).
- Rule: only a setlist is played. The Songs screen has no Play button, and tapping a song row there opens the Song view: the list is for finding and managing songs, and its order (by title) means nothing on stage (CEO, 2026-11-30, T-064).
- Rule: play mode opens at the top of the song.

### Continue

During a gig the musician leaves play mode (×) to see where they are, and then wants to go back to the same song. The device remembers the place for them (CEO, 2026-12-01).

- Rule: every song that play mode shows (also the first one, also after Previous, Next, a swipe or an Edit) is remembered as the place of its setlist: the song and the time. Each setlist has one place; a new one replaces it.
- Rule: the place is saved on the device ([Saved on the device](setlists.md#saved-on-the-device)) like the font size, so it survives closing the app, a restart of the phone and an update. It lives for 12 hours from the last move; after that it is forgotten. Moving to another song starts the 12 hours again.
- Rule: given a setlist has a place, then the Setlist screen shows the Play pill as **Continue**: it opens play mode at the remembered song. The song's row is marked, and the list is scrolled so the row is in view (in place of the scroll position kept for closing play mode, see [Setlist](setlists.md#setlist)). A tap on any row still starts play mode at that song and moves the place there.
- Rule: given the place is on the **first** song, then there is no Continue: the pill reads Play and no row is marked (Continue would do what Play does).
- Rule: given the place is on the **last** song, then there is no Continue: the setlist was played to its end, so the pill reads Play and no row is marked. (A place is never cleared by playing; it just stops counting. Only *Reset data…* in [Settings](settings.md#reset-data-m009) forgets all places.)
- Rule: given the remembered song is no longer in the setlist (removed or deleted), or the setlist was deleted, then there is no Continue.
- Rule: given the browser does not allow storage, then the place is kept in memory while the app is open (as the font size). Given the stored value is damaged, then there is no place and no error.
- Rule: there is no separate "from the start" button: a tap on the first row starts from the beginning (and that place is the first song, so Play shows again).

### The play queue

The songs played, in order, are the **queue**: the setlist's songs in the setlist's order.

- Rule: each place in play mode has its own address: `#/play/setlist/<setlist id>/<song id>` (ids encoded). Given that address is opened or reloaded, then play mode shows the same song at the same place of the same queue.
- Rule: given a setlist address whose setlist does not exist, then the Setlists screen shows (address `#/setlists`). Given a song that is not in the queue (deleted or removed from the setlist), then the Setlist screen shows. (When the current song is deleted from play mode, see *Edit the current song*.)
- Rule: a song of a setlist that cannot be shown (a damaged record) is left out of the queue, as on the Setlist screen.
- Rule: given the setlist or a song is changed or deleted in another tab while play mode is open, then the shown song stays until the next move; each move uses the queue as it is saved then. Given the song to move to no longer exists, then the Setlist screen shows.

### Content

- Rule: play mode shows the current song as the Song view does: the title, the artist, the key chip and the song text by its format (see [Song view](songs.md#song-view-m003) and [Song format](songs.md#song-format-m004)), with the source line when the song has one.
- Rule: play mode shows the position in the queue, e.g. `3 / 12`, and the title of the next song, e.g. "Next: Hallelujah".
- Rule: given the current song is the last one, then instead of the next title it shows "End of setlist".
- Rule: play mode has no Add to setlist button and no tab bar.
- Rule *(T-095)*: given *Show videos in play mode* is on ([settings.md](settings.md#play-mode-t-095)), then a song with a video shows the video block at its end, below the source line, by the rules of the Song view ([Video](songs.md#song-view-m003)). Given it is off (the default), then play mode shows nothing of the video. A move to another song (Previous, Next, a swipe, an Edit) shows the new song's block with the box again, so a playing video stops; transposing the song leaves a loaded player alone, as in the Song view. A swipe that starts on a loaded player does not change the song (the player takes the touch; the buttons still work), and the arrow keys go to the player while it has the keyboard focus (both are how a frame from another site behaves; checked by hand, not by an automated test).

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

- Rule: play mode has a close button (×). The close button, the browser's Back, the Android back gesture and the Escape key (in full screen: a second Escape, see *Full screen*) end play mode and return to the Setlist screen it was started from, with that screen's scroll position.
- Rule: given play mode was opened directly by its address (no screen of the app before it), when the user taps × or presses Escape, then the Setlist screen shows; the app does not leave to the previous website.

### Font size and screen lock

- Rule: play mode has the A− and A+ buttons of the Song view, with the same steps and limits. The size is the same one the Song view uses: changed in play mode, it is changed for the Song view too, and it is remembered the same way.
- Rule: the font size stays when moving to another song.
- Rule *(T-093)*: on a wide screen play mode has the Columns button of the Song view, by the same rules ([Columns on a wide screen](songs.md#song-view-m003)). The choice is the same one the Song view uses and stays when moving to another song; whether the button shows and how many columns fit is decided again for each song.
- Rule *(T-098)*: play mode has the key chip and the transpose panel of the Song view, by the same rules ([Transpose](songs.md#song-view-m003)); the transposition is the song's own, so a song transposed in the Song view is transposed in play mode and the other way round. The panel closes when another song shows.
- Rule *(T-101)*: play mode marks unreadable chords as the Song view does, but has no warning chip and no panel ([Chords the app cannot read](songs.md#song-view-m003)).
- Rule: while play mode is shown, the screen does not turn off or lock by itself, by the same rules as the Song view (see *Screen stays on* in [songs.md](songs.md#song-view-m003)), also across moving between songs.

### Edit the current song

- Rule: play mode has an Edit button. It opens the song form of the current song, as from the Song view (see [Edit](songs.md#manage-songs-m005)).
- Rule: given play mode → Edit → Save (with or without changes), then play mode shows the same song at the same place, with the changes; the form is not left in the history, so ×, Back or Escape then end play mode as usual.
- Rule: given play mode → Edit → Cancel (or Back, Escape, after the discard question when there are changes), then play mode shows the same song again.
- Rule: given play mode → Edit → Delete song, then play mode shows the song that came after the deleted one, and the position counts without it (`3 / 12` becomes `3 / 11`). Given the deleted song was the last one, then the song before it shows. Given it was the only song, then play mode ends and the Setlist screen shows, now empty.
- Rule: after the delete, Back from play mode leads to where play mode was started from, as usual.

### Full screen *(M201)*

A phone on its side shows only about 2–3 lines of the song, because the stage top bar and the play bar take most of the short window (CEO, 2026-12-15). Full screen hides the bars in any window, so the song gets the whole screen: on its side, upright, on a tablet or a laptop. It is turned on by the player, not by the size of the window (CEO's choice of prototype variant D, 2026-12-15).

- Rule: the stage top bar of play mode has a **Full screen** button (a toggle). The Song view has none.
- Rule: given full screen is off, when the user taps Full screen, then the stage top bar and the play bar are hidden and the song text uses the whole height of the window. Instead of the bars, play mode shows only a small **position** (`3 / 12`) and a **Leave full screen** button in the top right corner, and two small round **Previous** and **Next** buttons in the bottom left and bottom right corners, over the song text.
- Rule: given full screen is on, when the user taps the song (anywhere that is not a button, a link or an open panel), then both bars show again over the song text, and the corner buttons and the position hide. They hide by themselves 2 seconds after the last tap on the song, a button of the bars or a move of the mouse (CEO, 2026-12-16: 4 s was too long to see what happens); a second tap on the song hides them at once.
- Rule: a tap on **Leave full screen** turns full screen off at once: the bars come back, as without full screen (CEO, 2026-12-16: full screen must show plainly how to leave it).
- Rule: given full screen is on, when the mouse moves over the screen, then the bars show as after a tap and hide by themselves in the same way; a click on the song then keeps them shown (a computer has no finger to tap with, CEO 2026-12-16).
- Rule: while the bars are shown in full screen, the Full screen button is shown as pressed, with the icon of leaving (the corners turned inwards). A tap on it turns full screen off: the bars stay, as without full screen.
- Rule: in full screen every action stays reachable: Previous and Next with one tap (the corner buttons, at the thumbs), the key chip and Leave full screen with one tap, close, Edit, A− and A+ with two (a tap on the song, then the button). The swipe and the arrow keys work as without full screen; a swipe that starts on a corner button is not a swipe.
- Rule: given full screen is on, when the user presses Escape, then full screen turns off (as Leave full screen) and play mode stays; a second Escape closes play mode as usual (CEO, 2026-12-16: on a computer Escape is expected to leave full screen first).
- Rule: given the keyboard focus moves into a hidden bar (Tab), then the bars show and stay while the focus is in them.
- Rule: moving to another song keeps full screen on.
- Rule: the choice is remembered on the device, like the font size: play mode opens in full screen the next time when it was on when it was left, also after closing the app, a restart and an update. *Reset data…* does not change it. Given the browser does not allow storage, the choice is kept while the app is open; given the stored value is damaged, full screen is off.
- Rule: full screen hides only the app's own bars; the browser's own bars and the browser's fullscreen mode are not changed (an installed app has no address bar anyway).

## UX and visual design

Play mode is a **stage screen** ([guidelines](../design/guidelines.md#principles)): the song first, few large controls in reach of the thumb. It reuses the Song view's stage top bar and stage buttons ([guidelines](../design/guidelines.md#components-m007)), song header and song sheet ([songs.md](songs.md#song-view-screen-m003)) and adds a **play bar** at the bottom.

Phone, 320 px wide (288 px column):

```
┌────────────────────────────────┐
│                    ┌────────┐  │  stage top bar (as the Song view), sticky:
│  ×    ✎            │ A− │ A+│  │  × and Edit left (plain icons), the
│                    └────────┘  │  font size group right (T-151)
├────────────────────────────────┤
│                                │
│ House of the Rising            │  song header and sheet, as the Song view
│ Sun                            │
│ Traditional · ┌────┐           │
│               │Am ⌄│           │
│               └────┘           │
│    Am      C        D          │
│ There is a house in New        │
│ Orleans                        │
│ …                              │
├────────────────────────────────┤
│ ┌──────┐    3 / 12   ┌────────┐│  play bar, fixed at the bottom
│ │  ‹   │  Next: Hall…│   ›    ││
│ └──────┘             └────────┘│
└────────────────────────────────┘
   Previous             Next (accent)
```

Sizes, colors and states of the play bar, the stage top bar and the stage button are in the [design guidelines](../design/guidelines.md#components-m007); the code holds the exact values.

- **Play bar:** fixed at the bottom; Previous on the left, the position block in the middle, Next on the right. Next is the wider and the only colored button: the one tapped most, by the right thumb.
- **Position block:** the position, then "Next: <title>" or the end label on one line with an ellipsis (a long title is shortened here only; the stage title in the header still wraps).
- **Stage top bar:** the Song view's without the More button (×, Edit, the A− / A+ group; on a wide screen also the Columns button, see [songs.md](songs.md#columns-on-a-wide-screen-t-093); from 480 px the song's title while the header is scrolled away, T-151). No setlist name in it: on a 320 px phone there is no room, and the position block already says where you are.
- **Song sheet:** the Song view's; the last line can scroll above the play bar.
- **Changing the song:** the new song replaces the old one at once, scrolled to the top; no animation.
- **Full screen (T-153):** the Full screen button is a stage button in the stage top bar, after the Columns button and before the font size group (a drawn frame of four corners); pressed (accent) while full screen is on, its icon then the four corners turned inwards (leave). In full screen the column has no top padding and the song header starts `--space-2` from the top, with 96 px free on its right for the position and Leave full screen. The bars slide over the song when they show (no slide with reduced motion), with a soft shadow at their inner edge. The corner buttons are 56 px round, `--space-3` from the edges and the safe areas, at 70 % opacity: Previous `--color-surface` with an ink chevron, Next `--color-accent-fill` with an `--color-on-accent` chevron; faded further (25 %) with no song in that direction. The position is a small pill (`small`, `--color-muted` on `--color-surface`, tabular figures); after it, `--space-2` apart, **Leave full screen**: a 44 px round `--color-surface` button at 70 % opacity (full on hover and press) with the corners-inwards icon (20 px); both `--space-2` from the top right corner. The bottom padding of the column leaves room for the corner buttons, so the last line can scroll above them.

```
┌──────────────────────────────────────────────┐
│ House of the Rising Sun          3 / 12 (⤓)  │  phone on its side, full screen
│ Traditional · ┌────┐                         │
│               │Am ⌄│                         │
│    Am      C        D          F             │
│ There is a house in New Orleans              │
│    Am       C         E                      │
│ They call the Rising Sun                     │
│      Am       C        D        F            │
│ And it's been the ruin of many a poor boy    │
│ ( ‹ )   Am      E        Am            ( › ) │  corner buttons over the text
└──────────────────────────────────────────────┘
  a tap on the song: both bars slide in over the text for 2 s
```

Based on a prototype of four variants (T-153, 2026-12-15). Not chosen: **A** — one compact bar at the bottom with all the buttons (always shown, but still takes a strip of the short window); **B** — the same hiding as D, turned on by itself in a short window on its side (≤ 500 px high and wider than high; the CEO preferred a choice that works in any window); **C** — the bars moved to the left and right sides in a short window (the screen changes its look when turned).

- **Setlist screen:** a Play pill comes first in the row of pills under the heading: accent, a drawn ▶ and the text "Play". Add songs becomes a plain pill (one accent pill per row), Edit stays plain. No Play pill when the setlist is empty.

```
│ Friday gig                     │
│ 3 songs                        │
│ ┌────────┐ ┌────────────┐ ┌──────┐
│ │▶ Play  │ │+ Add songs │ │ Edit │   pills wrap onto a second line
│ └────────┘ └────────────┘ └──────┘   when the column is too narrow
```

## Notes for Design / Engineering

The play screen, its queue and remembered place, the routes, the stage parts and the swipe are described in [ARCHITECTURE.md](../../../ARCHITECTURE.md) and in the header comments of `screens/play-screen.js`, `ui/stage.js` and `ui/swipe.js`.

## Out of scope

- Bluetooth page-turner pedals (PageUp / PageDown keys; in the [inbox](../../plan/inbox.md)), auto-scroll, metronome, timers, song durations.
- Add to setlist from play mode; changing the setlist's order or songs from play mode.
- Wrapping around from the last song to the first; closing play mode by itself at the end.
- The browser's own fullscreen API; hiding the bars by the size or the orientation of the window (a full screen that turns on by itself on a phone on its side was prototyped and not chosen, T-153).
- Full screen in the Song view.
- Remembering several places per setlist, or the scroll position inside a song; a "from the start" button next to Continue.
- A swipe with a mouse.
- A video that keeps playing across songs, or a video control in the play bar (T-095).
- Playing the song list or a search's matches (built in M007, removed by the CEO on 2026-11-30, T-064): only a setlist has an order worth playing.

## Open questions

None.
