# Keyboard and foot pedal

- **Status:** approved

<!-- The one place that says which key does what on which screen (M105). The other specs link here
     instead of repeating the keys. -->

## Purpose

A guitarist runs a whole gig without touching the device: picks a setlist, plays it song by song, goes back to the list and starts another song. At a rehearsal or at home the same keys find a song in the songbook and scroll its text. A Bluetooth foot pedal is a keyboard with a few big keys, so the app offers a small, fixed set of keys, and the musician sets the pedal's buttons to them (in the pedal's own app or by its mode switch). A keyboard of a computer or a tablet works the same way.

## Behavior

### The keys

There are four commands — **Previous, Next, Open, Back** — and they mean the same everywhere. A pedal with four buttons can do everything here; a pedal with two (Previous and Next) plays a setlist from start to end.

| Command | Keys | Songs and Setlists screens | Setlist screen | Play mode | Song view |
|---|---|---|---|---|---|
| **Next** | → or Page Down | next song or setlist | next song in the list | plays the next song | scrolls the text down: Page Down by a third of the screen, → by a few lines |
| **Previous** | ← or Page Up | previous song or setlist | previous song in the list | plays the previous song | the same up |
| | ↓ / ↑ | as Next / Previous | as Next / Previous | scrolls the song text (the browser's own) | as → / ← |
| **Open** | Enter | opens the marked song or setlist | plays from the marked song | in a live room: Follow, when it shows; else nothing | back to the start of the song |
| **Back** | B or Backspace | to the tab on the left | to the Setlists screen | to the setlist, in one press | to the screen the song was opened from, in one press |
| | Escape | nothing | to the Setlists screen | to the setlist; in full screen it turns full screen off first | as B; in full screen it turns full screen off first (works today) |

Everything in the table works (T-234, T-235, T-236, T-239, T-240). The Band screen and the leader's room screen have fewer keys: [Live room](#live-room-t-236); on the Band screen Back goes to the tab on the left too.

- Rule: the keys are fixed; the app has no screen to change them. Every guitarist sets their own pedal to them, and the app is not fitted to one model (CEO, 2026-12-23).
- Rule: a command may have more than one key, so that different pedals fit (CEO, 2026-12-23); all keys of one row of the table do exactly the same, except in the Song view, where the arrows and the Page keys scroll by a different step. Every command has at least one key that simple programmable pedals can send: letters, arrows, Page Up, Page Down, Space and Enter. So Back has a letter next to Backspace. Open has only Enter, which these pedals send; Space stays the browser's (it scrolls the text and presses buttons). The letter works also with Caps Lock on.
- Rule: a key pressed together with Alt, Ctrl, Meta or Shift does nothing of the above; it is the browser's.
- Rule: while a question, a menu or the room panel is open, only its own keys work (Escape closes it, Tab and Enter choose). The keys of the screen under it do nothing. In a text field all keys type; the search field of the Songs screen has a few exceptions (Escape: [T-239](#back-between-the-tabs-t-239); ↓, ↑ and the Page keys: [T-240](#songs-screen-t-240)).
- Rule: a key that does something in the app does nothing else: Escape never goes back two screens. In play mode and in the lists, → ← Page Down and Page Up never scroll the page, also at the first and the last song or row and while held (in the lists ↓ and ↑ too).
- Rule: a held key acts once, also when the screen changes under it (a foot resting on the pedal never skips songs, never opens a setlist and its song at once, and never goes back two screens). The one exception: in a list, held Next and Previous go on row by row. A held Escape acts once on every screen of the app: closing a question with it never closes the screen below.
- Rule: quick separate presses are never lost, as quick taps in play mode.

### Choosing in a list *(T-235)*

On the Setlists screen and the Setlist screen (and the [Songs screen](#songs-screen-t-240)), one row can be **marked for the keys**. The mark is the keyboard focus, not a new kind of selection, so it shows as the focus ring of the row ([the cursor](#ux-and-visual-design)).

- Rule: Next marks the row below, Previous the row above. At the last or first row the mark stays: nothing wraps around.
- Rule: the marked row is always fully in view, not under the top bar, the bottom bar or the tab bar. This holds for the start row too: the list scrolls from the kept scroll position only as far as needed.
- Rule: on the Setlists screen the keys go from setlist to setlist and skip the Play buttons in the rows (Tab still reaches them). Enter opens the setlist.
- Rule: given the Setlist screen was opened, or returned to, with a key, then its start row is marked at once, so Enter works right away. The same for the Setlists and the Songs screen, except after a screen opened from their top bar (Settings, About, Add song, the exports): then nothing is marked and the list stays as it was scrolled ([Settings](settings.md)).
- Rule: given no row is marked (e.g. the screen was opened with a tap), then the first Next or Previous marks the start row and does not move past it. Before that Enter starts nothing in the list (it still presses a button that has the focus).
- Rule: the **start row** of the Setlist screen is:
  1. after play mode of this setlist: the song it showed last, also when it is the first or the last one;
  2. else the song to continue with ([Continue](play-mode.md#continue));
  3. else the first song. So a setlist played to its end at the sound check starts from the top at the gig.
- Rule: the start row of the Setlists screen is the setlist opened or played last since the app was started; else, or when it is gone, the first one.
- Rule: given the setlist has no songs, or there are no setlists, then Next, Previous and Enter do nothing.
- Rule: a user who only taps sees no difference: no row gets a ring and the scroll positions stay as they are ([Setlist](setlists.md#setlist)).

### Back between the tabs *(T-239)*

- Rule: on the Songs, Setlists and Band screens Back (B and Backspace) shows the tab on the left in the tab bar; from the first tab it goes around to the last: Setlists → Songs → Band → Setlists (CEO, 2026-12-23). So a pedal reaches every tab, and from the start of the app (Songs) two presses lead to the setlists.
- Rule: it is the same switch as a tap on the tab ([Navigation](setlists.md#navigation-m006)): it adds nothing to the history, and each screen keeps its state (search text, tag filter, scroll position). The browser's own Back and Android's back gesture stay as they are: after a tap on a tag in the Song view they return to the song, while the key Back goes to the tab on the left.
- Rule: given a tab was shown by a key, then the start row of the Setlists screen (and of the Songs screen, T-240) is marked at once. On the Band screen nothing is marked, so Enter does nothing there.
- Rule: one press goes one step. A held key never runs through the tabs, also when it was pressed on a setlist, in a song or on the room screen; two quick presses are two steps.
- Rule: Escape does not switch tabs: it closes things, and on these screens there is nothing to close (CEO, 2026-12-23, after trying it in the pull request). Given an open question or menu, then Escape closes that.
- Rule: given the search field of the Songs screen has the focus, then B and Backspace type, and Escape only leaves the field: the text and the filtered list stay. The next Escape does nothing.

### Songs screen *(T-240)*

The rules of [Choosing in a list](#choosing-in-a-list-t-235) hold for the Songs screen too, with the same cursor. What is special here:

- Rule: the keys go over the rows that are shown: with a search text or a tag filter only over the songs that match. They skip the search field, the tag chips, the backup reminder and the buttons (Tab still reaches them). Enter opens the Song view of the marked song.
- Rule: the **start row** is the song whose Song view was opened last since the app was started, so after Back the cursor is on the song just read. Given that song is not in the shown list, or the user changed the search text or the tag filter after opening it, then it is the first row shown.
- Rule: given a change of the search text or the tag filter, then no row is marked; the next Next or Previous marks the first row shown.
- Rule: given the search field has the focus, then ↓, ↑, Page Down and Page Up leave the field and mark the start row (they have no use in a field of one line). All other keys stay the field's, also ← and →, which move in the text. So after typing a search by hand, the pedal in the Page Up / Page Down mode takes over at once; in the left / right mode the musician first taps outside the field.
- Rule: given no song is shown (an empty songbook, no match), then Next and Previous do nothing, and in the search field the focus stays in the field. With the focus outside the field Back still switches the tab.

### Song view *(T-240)*

The song is read here, not played in a row of songs, so Next and Previous move the text and never change the song.

- Rule: Page Down and Page Up scroll the text by **a third** of the height it has on the screen: from the stage top bar to the bottom of the window, in full screen the whole window. The reader keeps two thirds of what was on the screen.
- Rule: the arrows (→ ↓ down, ← ↑ up) scroll by a **small step** of four lines at the current font size, which is two lines of lyrics with their chords, but never by more than half of the big step (a phone on its side, a big font).
- Both steps were confirmed by the CEO in the pull request of T-240 (2026-12-23).
- Rule: the text moves smoothly, so the eye can follow it; given the device asks for less motion (`prefers-reduced-motion`), then it jumps.
- Rule: quick presses add up: two quick presses move the text by two steps.
- Rule: at the end and at the start of the page a key moves the text only as far as it goes, then does nothing. It never opens another song and never closes the song.
- Rule: a held key scrolls by one step, as everywhere; it does not run on. Space, the mouse wheel and a finger scroll as before.
- Rule: B and Backspace close the Song view in one press, also in full screen, and full screen stays on for the next song. Escape works as today: it leaves full screen first ([Full screen](songs.md#song-view-m003)). All three lead where × leads ([Open and close](songs.md#song-view-m003)).
- Rule: Enter scrolls back to the start of the page, with the title and the first line, to play the song again from the top (CEO, 2026-12-23). It moves as the steps do (smoothly, or a jump with less motion); at the start it does nothing. An Enter held since the song was opened does nothing.
- Rule: a button reached with Tab is still pressed by Enter. As in play mode, Enter never presses a button that got the focus from a tap, or from turning full screen on.
- Rule: the keys of a video that has the focus belong to its player, as in play mode.
- Rule: with an open transpose or unreadable chords panel the keys work as in play mode: Escape inside the panel closes only the panel, the other keys are the screen's.

### Play mode *(T-234)*

- Rule: Next and Previous do what the buttons do, by the rules of [Previous and next](play-mode.md#previous-and-next).
- Rule: B and Backspace close play mode in one press, also in full screen, and full screen stays on for the next song that is opened. Escape keeps its two steps ([Full screen](play-mode.md#full-screen-m201)): on a computer it is expected to leave full screen first.
- Rule: Enter never presses a button that got the focus from a tap or a click, so a pedal cannot skip a song or close play mode by accident after the screen was touched. A button reached with Tab is still pressed by Enter.
- Rule: while the player of a video has the keyboard focus, the keys belong to the player ([Content](play-mode.md#content)); a tap on the song outside the player gives them back. The guide says so.

### Live room *(T-236)*

- Rule: given the **Follow** button shows in play mode, then Enter does what a tap on it does ([Following in play mode](live-room.md#following-in-play-mode)), unless another button was reached with Tab. Given it does not show, Enter does nothing.
- Rule: given play mode of a live room or of the guest setlist was closed with a key, then *Play* (or *Continue*) of that setlist is marked and in view on the screen that shows (the Band screen or the leader's room screen), so Enter leads back to play mode. Closed with a tap, nothing is marked.
- Rule: given *Play* is marked on the Band screen when the member's room ends, then the mark goes with it to the card of the guest setlist, so Enter still plays.
- Rule: on the leader's room screen B and Backspace do what Escape does. On the Band screen B and Backspace go to the tab on the left ([Back between the tabs](#back-between-the-tabs-t-239)).
- Rule: on both screens Next and Previous stay the browser's (they scroll), and an Enter held since play mode opens nothing.

### Devices

- Rule: the keys work in the installed app and in the browser, on Android, on an iPhone and iPad and on a computer, with a Bluetooth keyboard or a pedal that presents itself as one.
- Tried with a real pedal (M-Vave Chocolate) on Windows 11 only; Android, iPhone and iPad are not verified (T-237, CEO, 2026-12-23).

### The user guide

The chapter covers play mode and the setup of a pedal *(T-234)*, the lists *(T-235)*, the live room *(T-236)*, the way from tab to tab *(T-239)* and the form of it all *(T-241)*.

- Rule: the [user guide](user-guide.md) has a chapter **Keyboard and foot pedal** (anchor `#keyboard`), between *Live room* and *Before a gig*. It says how to pair and set up a pedal, which modes fit (Page Up / Page Down, or left / right arrows; the up / down mode only scrolls in play mode), what two and four buttons can do, and which key does what on which screen. It is readable on a 320 px phone.
- Rule *(T-239)*: the chapter says that B and Backspace go from tab to tab, and how to get to the setlists from the start of the app with the pedal.
- Rule *(T-240)*: the chapter covers the list of songs and the Song view, and says that the up / down mode of a pedal scrolls there too, by a small step.
- Rule *(T-241)*: after the setup of a pedal the chapter goes screen by screen: Songs, Setlists, a setlist, play mode, a song, Band, a room you lead. Each has its name, one line saying what it is, and a list with one row per action: all its keys on the left, drawn as keycaps, what they do on the right. So the part of one screen is complete by itself.
- Rule *(T-241)*: what does not fit a row (Escape, the search field, a video) is a short text right under the list of its screen; what holds everywhere (a held key, the dashed frame) stands once, before the first screen.
- Chosen by the CEO from a prototype with three variants (T-241, 2026-12-23): **B — keys**. Rejected: **A — pedal** (the keys once at the top, then the same four buttons on every screen: shorter, but the reader has to look up the key) and **C — pictures** (B with a small drawing of each screen: the longest, and the drawings get old with every change of the look).
- Rule: every change of the keys changes the table above and the chapter in the same pull request.

## UX and visual design

No new element and no change of layout: the mark is the keyboard focus of the row, drawn as **the cursor**: a 3 px dashed accent outline with rounded corners (`--radius-card`), just inside the row. On the Setlists screen it goes around the whole card, with the Play button. The song to continue with keeps its own mark (`--color-now` and an accent edge); a row can have both: it keeps the background, and the cursor, in the accent as everywhere, takes the place of the edge (CEO, T-238; rejected: the cursor in ink, in a stronger shade of the accent, and with a gap around the background). The song rows of the Songs screen show the same cursor, reached with the keys or with Tab. A marked *Play* of a live room shows the focus ring of every pill button.

Chosen by the CEO in a prototype (T-235, 2026-12-23): a thin solid ring blended with the edge and tint of the song to continue with. Rejected: dashed with square corners, a thick solid or a dashed ring in black or white, a row in inverted colors.

```
┌────────────────────────────────┐
│  1  Amazing Grace           G  │
├────────────────────────────────┤
│▌ 2  House of the Rising…   Am  │  ▌ colored: Continue
├────────────────────────────────┤
│╭╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╮│
│╎ 3  Scarborough Fair       Em ╎│  dashed: the cursor
│╰╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╯│
└────────────────────────────────┘
```

## Notes for Design / Engineering

Working notes for M105.

- **Fits the architecture**; no ADR and no dependency. No stored data changes.
- **`ui/keys.js`** (built in T-234): the only place in the code that names the keys of the commands; its header comment says how it works. A screen that gives Open an action (play mode: Follow, T-236) gets every Enter that is not the press of a button reached with Tab; on the others (the lists, the Band and the room screen) Enter is the browser's own.
- **`ui/list-keys.js`** (built in T-235): moves the focus over the row links of a list, marks the start row, keeps it in view between the bars (measured, so the notice bar and a long heading count too). The screen gives the selector of the row links and the address of the start row. `markPlayedLink` (T-236) marks *Play* after play mode of a live room.
- **Start row after play mode:** the screen must know that play mode was shown just before. `navigation.from` does not say it (it belongs to the history entry). The router passes the route shown last to `show` (`navigation.shownBefore`, T-235). The place itself is the stored one (`getResume`), which also covers the first and the last song.
- **"With a key":** `element.focus()` from a script shows the ring in Chromium when the last input was a key and hides it after a tap, but shows it on a fresh start (checked 2026-12-23). So `followLastInput` of `ui/keys.js` remembers the kind of the last input, and the router tells the screen (`navigation.byKey`, T-235). Typing in a form field does not count: a phone's own keyboard sends keys too.
- **Escape on Android:** the system turns an Escape that the app did not handle into Back. Without `preventDefault` one press could go back twice, so every Escape the app handles calls it (T-234). To check on a real phone.
- **Enter on iPhone:** not certain that Safari follows a focused link on Enter from a Bluetooth keyboard; if not, `list-keys.js` clicks the marked row itself. To check on a real device.
- **Service worker:** new modules go into the list of files in `app/sw.js`.
- **Tests:** unit tests for the key and start row logic; one e2e flow of a gig with keys only (setlists → setlist → play → back → another song).

**T-239 and T-240:**

- **Tab on the left** (T-239): the order of the tabs lives only in `components/tab-bar.js` (`TABS`); it gives the address of the tab before the active one, and the action sits next to `tabActions` in `ui/tabs.js` (`navigation.replace`). No screen names its neighbor. The active tab is taken from the address, not from the shown screen: the router changes the address at once but keeps the old screen and its keys until the data load, so a second quick press would be lost. Built as `tabOnLeft` and `tabCommands`. The Songs screen has `startListKeys` like the Setlists screen (T-240).
- **Search field:** `onCommands` treats every key but Escape in a field as the field's, and Escape there only leaves the field, on every screen with commands (T-239; Chromium's own Escape empties a search field, so it is prevented). In a list the four keys that leave the field work in it too (`through: 'list'` of `ui/keys.js`, T-240).
- **Start row** (T-240): the Songs screen has `setLast` and drops it in `forget()` like the Setlists screen, and also on every change of the query (typing, a chip, `filterBy`, Clear search). The Song view reports the shown song by an `onOpen` option wired in `main.js`. The start address is read on each press, because it changes while the screen is shown (`startHref` of `startListKeys` is a function).
- **Scrolling** (T-240): `ui/scroll-keys.js`: the steps as a pure function (height, line height → big and small step, unit tested) and the scroll itself. `onCommands` tells the action whether a Page key was pressed (`byPage`). A smooth `scrollBy` started while another runs counts from the place on the way and loses a part of the step: the target is kept and scrolled to; a scroll by hand resets the target. The target never leaves the page, else presses at the end pile up and the first press back seems to do nothing.
- **Enter in the Song view:** `open` is the scroll to the top, through the same kept target as the steps (a Page Down right after it counts from the top). With an action for `open`, `ui/keys.js` also stops the Enter of a tapped button.
- **Checked against the numbers:** a phone 360 × 640 with 16 px text: about 190 px and 95 px (four lines are 96 px); on its side, 360 px high: about 100 px and 50 px; a tablet 1024 px high: about 320 px and 96 px. The small step is never the bigger one, also at 32 px. A `chordpro` song has other line heights than a `plain` one: a line here is 1.5 × the font size for both.
- **Tests:** unit tests for the tab on the left, the start row and the steps; the e2e flow of T-235 gets a step for the tabs (T-239); one e2e flow of the songbook (T-240): search, Next, Enter, scroll, Enter to the top, Back to the marked row.

## Out of scope

- Changing the keys in the app, and a screen that shows which key a pedal sends.
- Long presses, double presses and combinations; many pedals turn those into keys of their own.
- Pedals that send mouse clicks, media keys or MIDI (Web MIDI would be a new layer).
- Keys on the other screens (the song picker, Edit setlist, Settings, forms), and Next and Previous on the Band screen.
- Marking *Play* on the Band screen when a key only switched to that tab; joining or starting a room by a pedal.
- A key to the tab on the right: with three tabs, two presses of Back do it.
- Scrolling by itself (autoscroll), and the next song from the end of the text in the Song view.
- Font size, transposing, full screen on and off, and the room panel by a pedal.
- Going to the next page of a long song before the next song.

## Open questions

Questions 1–4 were settled with the first spec PR and T-235; merging the spec PR of T-239 and T-240 accepts the recommendations of 5–7.

1. **Page Down in play mode** is the next song; today it scrolls the text by a page (a side effect of the browser). *Recommendation:* the next song — it is what most pedals send, and ↓ and Space still scroll.
2. **Back in full screen:** Escape takes two presses and leaves full screen off. *Recommendation:* keep Escape as decided on 2026-12-16 and add B and Backspace as a Back in one press. Two keys, because some pedals can send only letters, arrows, Page Up, Page Down, Space and Enter. The other way: Escape closes at once too, as B and Backspace do.
3. **Follow** in a live room on Enter, or on a key of its own (e.g. F). *Recommendation:* Enter: it has no other job in play mode, and a pedal with four buttons is enough.
4. **Is the focus ring visible enough on stage?** Decided (CEO, 2026-12-23): the dashed cursor, see *UX and visual design*; tried in a prototype at a reduced size, a real stage comes with T-237.
5. **A held key in the Song view:** one step, or scrolling on? Today a held ↓ scrolls on (the browser's own). *Recommendation:* one step, as everywhere: a foot resting on the pedal would run to the end of the song. The other way: the arrows go on while held, the Page keys do not.
6. **From the search field to the list:** ↓, ↑, Page Down and Page Up leave the field and mark a row. *Recommendation:* yes: a song is searched by hand and then opened by foot, without another tap.
7. **Escape in the search field:** leaves the field and keeps the text; Chrome empties the field today. *Recommendation:* leave and keep, the same in every browser; the text is cleared by deleting it, or by the field's × where the browser shows one.
