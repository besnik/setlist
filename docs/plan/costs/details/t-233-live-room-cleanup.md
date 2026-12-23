# T-233 — Cleanup of the live room in the app

- **Description:** Cleanup task of the M300 architecture review: one check of a setlist with its songs, one row of a person in the room, one wording of the connection's state, `ui/play-rooms.js` renamed to `ui/play-room-link.js`. No change of behavior.
- **PR:** [#350](https://github.com/besnik/setlist/pull/350)
- **Date:** 2026-12-23

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Implementation, tests | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA + structure questions (larger task: more than ~5 code files) | qa-lead | standard | 53,142 | 0:33 | 7 | 0 blocking, 0 should-fix, 0 to fix |
| **Total** | | | **53,142** | **0:33** | **7** | |

## What drove cost

- A small refactoring that touches 12 code files, so it needed the QA run of a larger task.
