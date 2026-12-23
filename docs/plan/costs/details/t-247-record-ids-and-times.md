# T-247 — Check of the ids and times of songs and setlists

- **Description:** one check of an id for songs, setlists and deletion marks; the times of a file's records leave room for later changes.
- **PR:** [#373](https://github.com/besnik/setlist/pull/373)
- **Date:** 2026-12-23

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Analysis, implementation, tests | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA (stored data) | qa-lead | standard | 72,513 | 0:44 | 10 | 0 blocking, 1 should-fix (the task row, added), 2 suggestions (accepted as they are) |
| **Total** | | | **72,513** | **0:44** | **10** | |

## What drove cost

- The run followed every way an id or a time enters the app: files, sync, live room, storage.
