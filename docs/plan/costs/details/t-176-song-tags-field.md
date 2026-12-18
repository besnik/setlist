# T-176 — Song tags: field, storage, files and sync

- **Description:** Part 1 of M203: `domain/song-tags.js` (the tag rules), the optional `tags` field of a song (checks, form fields, repository), dbVersion 4, tags in the Setlist file and the import's *same content*, `syncVersion` 2 and the tags line of the sync conflict step, tagged sample songs. No new screen.
- **PR:** [#274](https://github.com/besnik/setlist/pull/274)
- **Date:** 2026-12-18

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA + structure questions (larger task, risky area: stored data, sync) | qa-lead | standard | 61,644 | 1:11 | 11 | 0 blocking, 1 should-fix (an e2e test moved to a unit test), 3 suggestions (1 done, 1 left by choice, 1 already covered) |
| **Total** | | | **61,644** | **1:11** | **11** | |

## What drove cost

- A shared contract touched in many places (stored shape, file, import, sync, form); the full e2e suite run once to catch side effects (it found the Undo paste path).
