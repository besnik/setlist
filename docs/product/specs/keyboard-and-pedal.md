# Keyboard and foot pedal

- **Status:** draft

<!-- The one place that says which key does what on which screen (M105). The other specs link here
     instead of repeating the keys. Everything marked (planned) is built in M105. -->

## Purpose

A guitarist runs a whole gig without touching the device: picks a setlist, plays it song by song, goes back to the list and starts another song. A Bluetooth foot pedal is a keyboard with a few big keys, so the app offers a small, fixed set of keys, and the musician sets the pedal's buttons to them (in the pedal's own app or by its mode switch). A keyboard of a computer or a tablet works the same way.

## Behavior

### The keys

There are four commands — **Previous, Next, Open, Back** — and they mean the same everywhere. A pedal with four buttons can do everything here; a pedal with two (Previous and Next) plays a setlist from start to end.

| Command | Keys | Setlists screen | Setlist screen | Play mode |
|---|---|---|---|---|
| **Next** | → or Page Down | next setlist | next song in the list | plays the next song |
| **Previous** | ← or Page Up | previous setlist | previous song in the list | plays the previous song |
| | ↓ / ↑ | as Next / Previous | as Next / Previous | scrolls the song text (the browser's own) |
| **Open** | Enter | opens the marked setlist | plays from the marked song | in a live room: Follow, when it shows; else nothing |
| **Back** | B or Backspace | — (the top of the way) | to the Setlists screen | to the setlist, in one press |
| | Escape | — | to the Setlists screen | to the setlist; in full screen it turns full screen off first |

What works today: ← and → in play mode, Escape, and Enter on a row reached with Tab. The rest is *(planned)*.

- Rule *(planned)*: the keys are fixed; the app has no screen to change them. Every guitarist sets their own pedal to them, and the app is not fitted to one model (CEO, 2026-12-23).
- Rule *(planned)*: a command may have more than one key, so that different pedals fit (CEO, 2026-12-23); all keys of one row of the table do exactly the same. Every command has at least one key that simple programmable pedals can send: letters, arrows, Page Up, Page Down, Space and Enter. So Back has a letter next to Backspace. Open has only Enter, which these pedals send; Space stays the browser's (it scrolls the text and presses buttons). The letter works also with Caps Lock on.
- Rule: a key pressed together with Alt, Ctrl, Meta or Shift does nothing of the above; it is the browser's.
- Rule *(planned)*: while a question, a menu or the room panel is open, only its own keys work (Escape closes it, Tab and Enter choose). The keys of the screen under it do nothing. In a text field all keys type.
- Rule *(planned)*: a key that does something in the app does nothing else: Escape never goes back two screens. In play mode and in the lists, → ← Page Down and Page Up never scroll the page, also at the first and the last song or row and while held (the same for ↓ and ↑ in the lists).
- Rule *(planned)*: a held key acts once, also when the screen changes under it (a foot resting on the pedal never skips songs, never opens a setlist and its song at once, and never goes back two screens). The one exception: in a list, held Next and Previous go on row by row. A held Escape acts once on every screen of the app: closing a question with it never closes the screen below.
- Rule *(planned)*: quick separate presses are never lost, as quick taps in play mode.

### Choosing in a list *(planned)*

On the Setlists screen and the Setlist screen, one row can be **marked for the keys**. The mark is the keyboard focus, not a new kind of selection, so it shows as the app's focus ring.

- Rule: Next marks the row below, Previous the row above. At the last or first row the mark stays: nothing wraps around.
- Rule: the marked row is always fully in view, not under the top bar, the bottom bar or the tab bar. This holds for the start row too: the list scrolls from the kept scroll position only as far as needed.
- Rule: on the Setlists screen the keys go from setlist to setlist and skip the Play buttons in the rows (Tab still reaches them). Enter opens the setlist.
- Rule: given the Setlist screen was opened, or returned to, with a key, then its start row is marked at once, so Enter works right away. The same for the Setlists screen.
- Rule: given no row is marked (e.g. the screen was opened with a tap), then the first Next or Previous marks the start row and does not move past it. Before that Enter starts nothing in the list (it still presses a button that has the focus).
- Rule: the **start row** of the Setlist screen is:
  1. after play mode of this setlist: the song it showed last, also when it is the first or the last one;
  2. else the song to continue with ([Continue](play-mode.md#continue));
  3. else the first song. So a setlist played to its end at the sound check starts from the top at the gig.
- Rule: the start row of the Setlists screen is the setlist opened or played last since the app was started; else, or when it is gone, the first one.
- Rule: given the setlist has no songs, or there are no setlists, then Next, Previous and Enter do nothing.
- Rule: a user who only taps sees no difference: no row gets a ring and the scroll positions stay as they are ([Setlist](setlists.md#setlist)).

### Play mode *(planned, except the arrows)*

- Rule: Next and Previous do what the buttons do, by the rules of [Previous and next](play-mode.md#previous-and-next).
- Rule: B and Backspace close play mode in one press, also in full screen, and full screen stays on for the next song that is opened. Escape keeps its two steps ([Full screen](play-mode.md#full-screen-m201)): on a computer it is expected to leave full screen first.
- Rule: Enter never presses a button that got the focus from a tap or a click, so a pedal cannot skip a song or close play mode by accident after the screen was touched. A button reached with Tab is still pressed by Enter.
- Rule: while the player of a video has the keyboard focus, the keys belong to the player ([Content](play-mode.md#content)); a tap on the song outside the player gives them back. The guide says so.

### Live room *(planned)*

- Rule: given the **Follow** button shows in play mode, then Enter does what a tap on it does ([Following in play mode](live-room.md#following-in-play-mode)), unless another button was reached with Tab. Given it does not show, Enter does nothing.
- Rule: given play mode of a live room or of the guest setlist was closed with a key, then *Play* (or *Continue*) of that setlist is marked and in view on the screen that shows (the Band screen or the leader's room screen), so Enter leads back to play mode.
- Rule: on the leader's room screen B and Backspace do what Escape does.

### Devices

- Rule *(planned)*: the keys work in the installed app and in the browser, on Android, on an iPhone and iPad and on a computer, with a Bluetooth keyboard or a pedal that presents itself as one.

### The user guide *(planned)*

- Rule: the [user guide](user-guide.md) has a chapter **Keyboard and foot pedal** (anchor `#keyboard`), between *Live room* and *Before a gig*. It says how to pair and set up a pedal, which modes fit (Page Up / Page Down, or left / right arrows; the up / down mode only scrolls in play mode), what two and four buttons can do, and which key does what on which screen. It is readable on a 320 px phone.
- Rule: every change of the keys changes the table above and the chapter in the same pull request.

## UX and visual design

No new element and no change of layout: the mark is the focus ring the rows already have (2 px, accent, inside the card). The song to continue with keeps its own mark (tint and accent edge); a row can have both.

```
┌────────────────────────────────┐
│  1  Amazing Grace           G  │
├────────────────────────────────┤
│▌ 2  House of the Rising…   Am  │  ▌ tint: Continue (as today)
├────────────────────────────────┤
│┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓│
│┃ 3  Scarborough Fair       Em ┃│  ring: marked for the keys
│┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛│
└────────────────────────────────┘
```

Whether the ring is strong enough from a standing player's distance is tried on the preview of T-235 (see *Open questions*).

## Notes for Design / Engineering

Working notes for M105.

- **Fits the architecture**; no ADR and no dependency. No stored data changes.
- **`ui/keys.js`** (new, T-234): the only place in the code that names the keys of the commands. It turns Previous, Next, Open and Back into the actions a screen gives it, on top of `onKeys` (`ui/events.js`); it calls `preventDefault` for its keys (also for a repeated one: `event.repeat`, which includes an Enter held while the screen changed, as the browser would press the newly focused row) and stays silent while a `<dialog>` or a menu is open. Screens and forms that use only Escape stay on `onKeys`, which ignores a repeated key and prevents its default.
- **`ui/list-keys.js`** (new, T-235): moves the focus over the row links of a list, marks the start row, keeps it in view (`scroll-margin` for the sticky bars). The screen gives the selector of the row links and the start row.
- **Start row after play mode:** the screen must know that play mode was shown just before. `navigation.from` does not say it (it belongs to the history entry). The router already holds the screen shown last; passing it to `show` is the small way. The place itself is the stored one (`getResume`), which also covers the first and the last song.
- **"With a key":** `element.focus()` from a script shows the ring in Chromium when the last input was a key and hides it after a tap, but shows it on a fresh start (checked 2026-12-23). So remember the kind of the last input (`keydown` / `pointerdown`) rather than rely on the browser.
- **Enter in play mode:** whether the focus came from Tab or from a tap has to be known (the last input before the focus moved), as `ui/full-screen.js` and a tap leave the focus on buttons.
- **Escape on Android:** the system turns an Escape that the app did not handle into Back. Without `preventDefault` one press could go back twice. To check on a real phone.
- **Enter on iPhone:** not certain that Safari follows a focused link on Enter from a Bluetooth keyboard; if not, `list-keys.js` clicks the marked row itself. To check on a real device.
- **Service worker:** new modules go into the list of files in `app/sw.js`.
- **Tests:** unit tests for the key and start row logic; one e2e flow of a gig with keys only (setlists → setlist → play → back → another song).

## Out of scope

- Changing the keys in the app, and a screen that shows which key a pedal sends.
- Long presses, double presses and combinations; many pedals turn those into keys of their own.
- Pedals that send mouse clicks, media keys or MIDI (Web MIDI would be a new layer).
- Keys on the other screens (the Songs screen, the Song view, the tabs, forms): the app opens on Songs, so the Setlists tab is opened by hand before the gig.
- Font size, transposing, full screen on and off, and the room panel by a pedal.
- Going to the next page of a long song before the next song.

## Open questions

Merging the spec PR accepts the recommendations of 1–3.

1. **Page Down in play mode** is the next song; today it scrolls the text by a page (a side effect of the browser). *Recommendation:* the next song — it is what most pedals send, and ↓ and Space still scroll.
2. **Back in full screen:** Escape takes two presses and leaves full screen off. *Recommendation:* keep Escape as decided on 2026-12-16 and add B and Backspace as a Back in one press. Two keys, because some pedals can send only letters, arrows, Page Up, Page Down, Space and Enter. The other way: Escape closes at once too, as B and Backspace do.
3. **Follow** in a live room on Enter, or on a key of its own (e.g. F). *Recommendation:* Enter: it has no other job in play mode, and a pedal with four buttons is enough.
4. **Is the focus ring visible enough on stage?** Decided by the CEO on the preview of T-235. If not, the candidates are a thicker ring, or a filled row.
