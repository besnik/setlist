# T-139 — The sync file

- **Description:** `domain/sync-file.js` writes and reads the sync file: the Setlist file of version 1 with `syncVersion` and the deletion marks; a newer version is refused, anything unusable makes the file damaged; a unit test pins the record fields to the version.
- **PR:** [#225](https://github.com/besnik/setlist/pull/225)
- **Date:** 2026-12-14

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Implementation, tests, spec and architecture updates | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA (small task, shared stored data format) | qa-lead | standard | 35,787 | 0:44 | 6 | 0 blocking, 1 should-fix (new allowed values raise `syncVersion`), 2 nits; all taken |
| **Total** | | | **35,787** | **0:44** | **6** | |

## What drove cost

- One short QA run without e2e (no UI change); the GM did the implementation itself (strong-tier session, no Engineering lead run).
