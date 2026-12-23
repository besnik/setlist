# T-246 — Limits of open connections in a live room

- **Description:** connections of a room limited by who they are, a closed connection not listened to, refusals written at most once a minute.
- **PR:** [#372](https://github.com/besnik/setlist/pull/372)
- **Date:** 2026-12-23

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Analysis, implementation, tests | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA (security) | qa-lead | standard | 73,918 | 1:31 | 9 | 0 blocking, 2 should-fix (fixed), 3 suggestions (2 done) |
| **Total** | | | **73,918** | **1:31** | **9** | |

## What drove cost

- The run read the room, its tests and the app's connection. It found that many tabs of one person would push each other out every second; the app now waits longer.
