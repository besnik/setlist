# M105 — Keyboard and foot pedal on stage

- **Status:** in-progress — spec and tasks approved with the spec PR [#353](https://github.com/besnik/setlist/pull/353) (2026-12-23). T-239 and T-240 specified in [#361](https://github.com/besnik/setlist/pull/361). **Phase 1** (the CEO's own use on gigs; [roadmap](../roadmap.md#phases)).
- **Spec:** [keyboard-and-pedal.md](../../product/specs/keyboard-and-pedal.md), the one place for all keys; [play-mode.md](../../product/specs/play-mode.md), [setlists.md](../../product/specs/setlists.md) and [live-room.md](../../product/specs/live-room.md) link to it.
- **ADR:** none needed.

## Goal

A guitarist plays a whole gig with a foot pedal that sends keys: chooses a setlist, plays the next and the previous song, goes back to the setlist, chooses another song and starts it. No hands needed on the device.

## Scope

- Four commands that mean the same everywhere — Previous, Next, Open, Back — on the Setlists screen, the Setlist screen and in play mode; in a live room Open is also Follow.
- After the rehearsal (CEO, 2026-12-23): Back goes from tab to tab (T-239), and the keys work on the Songs screen and in the Song view (T-240).
- The keys are fixed; the musician sets the pedal to them.
- A chapter of the user guide with the keys by screen.
- Not in this milestone: see [Out of scope](../../product/specs/keyboard-and-pedal.md#out-of-scope).

## Findings

- Common pedals switch between preset modes: Page Up / Page Down, left / right, up / down, often Space / Enter and mouse clicks. The programmable ones, usually with four buttons, can send other keys too (makers' and shops' pages, 2026-12-23).
- So Page Up / Page Down and left / right have to work alike; Enter and Back need a programmable pedal.
- The CEO's pedal is an M-Vave Chocolate (the basic one, four buttons). By a user's write-up on the MOD Audio forum its app can switch it from MIDI to a keyboard with a key of choice per button: A to Z, arrows, Page Up, Page Down, Space, Enter — no Escape and no Backspace. Tried by the CEO with this pedal on Windows 11 (2026-12-23; not yet on Android or an iPhone): with the buttons A to D set to B, Page Up, Page Down and Enter it works. It is why Back has the letter B next to Backspace.
- The keys come first, not one pedal: every guitarist maps their own (CEO, 2026-12-23).

## Tasks

In this order. A keyboard is enough to try each task; a real pedal comes in T-237.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-234 | Keys of play mode: Page Down and Page Up as Next and Previous, B and Backspace as Back in one press (also in full screen), a held key acts once (`onKeys` too, for Escape on every screen), a handled key does nothing else, Enter never presses a tapped button, no keys under an open question; the keys in one new module `ui/keys.js`; the new guide chapter *Keyboard and foot pedal* with play mode and the pedal's modes | hard — new module that the later tasks build on | [Keys](../../product/specs/keyboard-and-pedal.md#the-keys), [Play mode](../../product/specs/keyboard-and-pedal.md#play-mode-t-234), [Guide](../../product/specs/keyboard-and-pedal.md#the-user-guide) | done | [#354](https://github.com/besnik/setlist/pull/354) |
| T-235 | Choose a setlist and a song with the keys: the mark, the start row (the song just played, else Continue, else the first), B and Backspace on the Setlist screen; an Enter held while the setlist opens does not start a song; new module `ui/list-keys.js`; one e2e test of a gig with keys only; the guide chapter gets both lists. The look of the cursor chosen by the CEO in a prototype (dashed, rounded, around the whole card) | hard — new module, and the router tells a screen what was shown before | [Choosing in a list](../../product/specs/keyboard-and-pedal.md#choosing-in-a-list-t-235) | done | [#355](https://github.com/besnik/setlist/pull/355) |
| T-236 | Live room: Enter follows the room again when *Follow* shows; after closing play mode with a key, *Play* on the Band screen or the room screen is marked; B and Backspace on the room screen; the guide chapter gets the live room | standard — uses the modules of T-234 and T-235 | [Live room](../../product/specs/keyboard-and-pedal.md#live-room-t-236) | done | [#357](https://github.com/besnik/setlist/pull/357) |
| T-237 | A rehearsal with a real pedal (the CEO's is enough) on Android and, when at hand, an iPhone or iPad: B, Backspace and Escape go back once, Enter starts the song; fix what it finds; read the guide chapter against the app and add what the setup of the pedal taught us; a line in *Before a gig* | standard — checks, small fixes and texts | [Devices](../../product/specs/keyboard-and-pedal.md#devices), [Guide](../../product/specs/keyboard-and-pedal.md#the-user-guide) | done | [#358](https://github.com/besnik/setlist/pull/358) |
| T-239 | Back on the Setlists, Songs and Band screens goes to the tab on the left, around: Setlists → Songs → Band → Setlists, as Back points left (CEO, 2026-12-23); Escape does not switch tabs (CEO, after trying it in the PR); Escape in the search field only leaves the field; the order of the tabs read from `components/tab-bar.js`, the action in `ui/tabs.js`; spec and guide chapter | standard — uses the tab switch and `ui/keys.js` | [Back between the tabs](../../product/specs/keyboard-and-pedal.md#back-between-the-tabs-t-239) | done | [#362](https://github.com/besnik/setlist/pull/362) |
| T-240 | Keys on the Songs screen and in the song view: Previous and Next mark a row of the shown (searched, filtered) list, Open opens the song; in the song view Page Up and Page Down scroll the text by about a third of the screen and the arrows by a smaller step of a few lines, to be tried by the CEO (the steps in a new module `ui/scroll-keys.js`); Open goes back to the start of the song; Back returns to the list (CEO, 2026-12-23); spec and guide chapter | hard — new behavior of two screens and a scroll step to tune | [Songs screen](../../product/specs/keyboard-and-pedal.md#songs-screen-t-240), [Song view](../../product/specs/keyboard-and-pedal.md#song-view-t-240) | done | [#363](https://github.com/besnik/setlist/pull/363) |
| T-241 | The user guide shows clearly, for every view, what the keys do there (CEO, 2026-12-23): the chapter *Keyboard and foot pedal* gets a new form in place of its growing lists. After T-239 and T-240, so it describes the final keys. The form is specified in this task — prototype first (2–3 variants); chosen: B, a list of keys per screen | hard — open design choice | [Guide](../../product/specs/keyboard-and-pedal.md#the-user-guide) | done | [#364](https://github.com/besnik/setlist/pull/364) |

T-237 was closed with the rehearsal on Windows 11 only; Android and iPhone are in [tech debt](../tech-debt.md) (CEO, 2026-12-23).
