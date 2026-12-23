# M105 — Keyboard and foot pedal on stage

- **Status:** done — spec and tasks in [#353](https://github.com/besnik/setlist/pull/353), more keys (T-239, T-240) in [#361](https://github.com/besnik/setlist/pull/361); T-234–T-237 and T-239–T-241 done (2026-12-23). **Phase 1** (the CEO's own use on gigs; [roadmap](../roadmap.md#phases)).
- **Spec:** [keyboard-and-pedal.md](../../product/specs/keyboard-and-pedal.md), the one place for all keys; the other specs link to it.
- **ADR:** none needed.

## Goal

A guitarist plays a whole gig with a foot pedal that sends keys: chooses a setlist, plays the next and the previous song, goes back to the setlist, chooses another song and starts it. No hands needed on the device.

## Try it

A keyboard is enough. Open the app and press B twice: the setlists show and one is marked. → or Page Down marks the next one, Enter opens it, Enter plays the marked song, Page Down plays the next song, B goes back to the setlist. On the Songs screen Enter opens the marked song and Page Down scrolls its text.

## Scope

- Four commands that mean the same everywhere — Previous, Next, Open, Back — on the Songs, Setlists and Setlist screens, in the Song view and in play mode; in a live room Open is also Follow; Back goes from tab to tab.
- The keys are fixed; the musician sets the pedal to them.
- A chapter of the user guide with the keys by screen.
- Not in this milestone: see [Out of scope](../../product/specs/keyboard-and-pedal.md#out-of-scope).

## Key decisions

Not recorded elsewhere (the rest is in the spec):

- The keys come first, not one pedal: every guitarist maps their own (CEO, 2026-12-23).
- Common pedals switch between preset modes: Page Up / Page Down, left / right, up / down, often Space / Enter and mouse clicks. So Page Up / Page Down and left / right work alike; Enter and Back need a programmable pedal (makers' and shops' pages, 2026-12-23).
- The CEO's pedal is an M-Vave Chocolate (the basic one, four buttons). Its app can switch it from MIDI to a keyboard with a key per button, but offers, by a user's write-up on the MOD Audio forum, no Escape and no Backspace: that is why Back has the letter B. With the buttons A to D set to B, Page Up, Page Down and Enter it works on Windows 11 (CEO, 2026-12-23).
- The look of the cursor chosen by the CEO in a prototype (T-235, 2026-12-23). Rejected: a thin solid ring (blends with the edge and tint of the song to continue with), dashed with square corners, a thick solid or a dashed ring in black or white, a row in inverted colors. On the song to continue with (T-238, 2026-12-23) rejected: the cursor in ink, in a stronger shade of the accent, and with a gap around the background.

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-234 | Keys of play mode: Page Up and Page Down, B and Backspace as Back in one press, a held key acts once (Escape on every screen too); the guide chapter *Keyboard and foot pedal*. Unit tests | hard — new module that the later tasks build on | [Keys](../../product/specs/keyboard-and-pedal.md#the-keys), [Play mode](../../product/specs/keyboard-and-pedal.md#play-mode) | done | [#354](https://github.com/besnik/setlist/pull/354) |
| T-235 | Choose a setlist and a song with the keys: the cursor and the start row. Prototype of the cursor, unit tests, one e2e test of a gig with keys only | hard — new module, and the router tells a screen what was shown before | [Choosing in a list](../../product/specs/keyboard-and-pedal.md#choosing-in-a-list) | done | [#355](https://github.com/besnik/setlist/pull/355) |
| T-236 | Live room: Enter is Follow, *Play* is marked after play mode closed with a key, B and Backspace on the room screen. Unit tests | standard — uses the modules of T-234 and T-235 | [Live room](../../product/specs/keyboard-and-pedal.md#live-room) | done | [#357](https://github.com/besnik/setlist/pull/357) |
| T-237 | A rehearsal with a real pedal and the guide read against the app. Closed with Windows 11 only; Android and iPhone are in [tech debt](../tech-debt.md) (CEO, 2026-12-23) | standard — checks, small fixes and texts | [Devices](../../product/specs/keyboard-and-pedal.md#devices) | done | [#358](https://github.com/besnik/setlist/pull/358) |
| T-239 | Back on the Setlists, Songs and Band screens goes to the tab on the left, around; Escape does not switch tabs (CEO, after trying it in the PR, 2026-12-23). Unit test, a step in the e2e test of T-235 | standard — uses the tab switch and `ui/keys.js` | [Back between the tabs](../../product/specs/keyboard-and-pedal.md#back-between-the-tabs) | done | [#362](https://github.com/besnik/setlist/pull/362) |
| T-240 | Keys on the Songs screen (cursor, Enter opens) and in the Song view (two scroll steps, Enter to the start, Back to the list); the steps confirmed by the CEO in the PR (2026-12-23). Unit tests, one e2e test of the songbook | hard — new behavior of two screens and a scroll step to tune | [Songs screen](../../product/specs/keyboard-and-pedal.md#songs-screen), [Song view](../../product/specs/keyboard-and-pedal.md#song-view) | done | [#363](https://github.com/besnik/setlist/pull/363) |
| T-241 | The guide chapter in a new form: a complete list of keys per screen, chosen by the CEO from a prototype with three variants (2026-12-23) | hard — open design choice | [Guide](../../product/specs/keyboard-and-pedal.md#the-user-guide) | done | [#364](https://github.com/besnik/setlist/pull/364) |

T-238 (the song being played stands out in the dark) is in [improvements.md](../improvements.md).

## Architecture review

Engineering lead, 2026-12-23: the structure is sound, no refactoring and no cleanup task. The keys have one home (`ui/keys.js`), the order of the tabs too, and the two new e2e tests are two separate flows. Fixed in the close PR: stale comments, gaps of `ARCHITECTURE.md`, one tech-debt entry. To [tech debt](../tech-debt.md): a second Back while the first one still loads.
