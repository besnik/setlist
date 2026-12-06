# T-101 — Chords the app cannot read

- **Description:** Unreadable chords (ambiguous `H` / `B#`, `Bb`, `Hb` by the notation; unknown `chordpro` brackets) are marked with a soft outline in the Song view and play mode; in the Song view a "⚠ N" chip after the key chip opens a panel with the list, a hint, Switch to German / International (when it fixes everything, saved at once) and Edit song. The open header panel is shared with the transpose panel (`startSongPart`). Unit and e2e tests.
- **PR:** [#153](https://github.com/besnik/setlist/pull/153)
- **Date:** 2026-12-06

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Design, code, tests | GM | n/a | n/a | n/a | n/a | not measured; strong-tier session, no Engineering lead; 0 CEO stops |
| QA (larger task: new component, controller and shared song-part state, more than 5 code files, stored data) | qa-lead | standard | 59,407 | 1:08 | 10 | 0 blocking, 3 other — 2 fixed (a transpose save dropped after a notation switch; the switch closed a transpose panel opened meanwhile), 1 recorded as tech debt (duplicated Escape handler, `startSongPart` placement) |
| **Total** | | | **59,407** | **1:08** | **10** | |

## What drove cost

- The spec and the prototype had settled the UI; the main work was moving the header state into one shared place (`startSongPart`) so the two panels never open together, and the e2e tests.
