# T-140 — The merge of a sync

- **Description:** `domain/sync-merge.js` joins this device's library with the cloud's using the sync base: one-side changes pass, conflicts go to the user's choice (Keep both, Keep mine, Keep the cloud's), a change beats a delete, an older cloud copy is not a cloud change, first-sync rules with untouched samples, deleted songs out of setlists, damaged local records left out; unit tests incl. a repeated sync that changes nothing.
- **PR:** [#227](https://github.com/besnik/setlist/pull/227)
- **Date:** 2026-12-14

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Implementation, tests, spec and architecture updates | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA (small task, stored data) | qa-lead | standard | 40,680 | 1:09 | 7 | 0 blocking, 1 should-fix (a mark the side never had counted as a change), 3 notes for T-141; all taken |
| **Total** | | | **40,680** | **1:09** | **7** | |

## What drove cost

- One short QA run without e2e (no UI change); the GM did the implementation itself (strong-tier session, no Engineering lead run).
