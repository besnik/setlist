# T-100 — Transpose in the Song view and play mode

- **Description:** Part 2 of transposition (spec of T-098): the `transpose` field of a song (stored, in the file, in the *same content* compare, kept by the song form), the key chip as a button and the transpose panel (−1, +1, Reset, Done) inline in the song header of the Song view and play mode, saved at every tap; the sheets show the transposed chords; lists keep the key as written. Unit and e2e tests.
- **PR:** [#152](https://github.com/besnik/setlist/pull/152)
- **Date:** 2026-12-06

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Design, code, tests | GM | n/a | n/a | n/a | n/a | not measured; strong-tier session, no Engineering lead; 0 CEO stops |
| QA (larger task: new component and controller, more than 5 code files) | qa-lead | standard | 40,947 | 0:49 | 7 | 1 blocking (the missing PR link, expected before the PR), 5 other — 2 fixed (a queued tap after a song change in play mode; Done during a save reopened the panel), 1 test added (quick taps), 2 accepted (a stale queue entry that the next move reloads; no e2e round trip of export and import, covered by unit tests) |
| **Total** | | | **40,947** | **0:49** | **7** | |

## What drove cost

- The spec and the prototype had settled the UI, so the code needed no CEO stop; the main work was the shared controller (saves one after another, focus, Escape inside the panel) and the e2e tests.
