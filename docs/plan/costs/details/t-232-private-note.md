# T-232 — Private note on a song

- **Description:** a new stored field of a song, shown below the artist row and folded after 5 lines; in the file, the backup and the sync, never in a live room.
- **PR:** [#371](https://github.com/besnik/setlist/pull/371)
- **Date:** 2026-12-23

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Prototype, spec, implementation, tests | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA + structure questions (stored data, more than ~5 code files) | qa-lead | standard | 130,900 | 3:46 | 28 | 1 blocking (fixed), 0 should-fix, 1 suggestion |
| **Total** | | | **130,900** | **3:46** | **28** | |

## What drove cost

- The field passes through storage, the file, import, sync and the live room, so the run read all of them. It found an error dialog when full screen changed the width of the note, which no other test had caught.
