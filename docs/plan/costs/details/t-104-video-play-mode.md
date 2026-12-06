# T-104 — Videos in play mode

- **Description:** Part 3 of the video (spec of T-095): the *Play mode* section of the Settings screen with the checkbox row *Show videos in play mode* (`setlist.playVideo`, default off, kept by Reset data); play mode shows the video block of T-103 in a place of its own after the song part when the setting is on, a move shows the new song's box (with the current connection), transposing keeps a loaded player. Unit and e2e tests (YouTube requests intercepted).
- **PR:** [#157](https://github.com/besnik/setlist/pull/157)
- **Date:** 2026-12-06

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Code, tests | GM | n/a | n/a | n/a | n/a | not measured; strong-tier session, no Engineering lead; 0 CEO stops |
| QA (small task in a risky area: stored data) | qa-lead | standard | 40,062 | 0:33 | 5 | ready, 0 blocking, 3 suggestions — 1 taken (a comment rewrapped); not taken: a `.catch` on saving the setting (only a bug can reject it, and golden principle 20 says not to hide it), a test of transposing with a loaded player (already in the e2e) |
| **Total** | | | **40,062** | **0:33** | **5** | |

## What drove cost

- The spec and T-103 had settled everything; the work was a preference, one settings row and a place in the play view.
- A screenshot script's route pattern also caught the app's own `domain/youtube.js`, which cost two short reruns.
