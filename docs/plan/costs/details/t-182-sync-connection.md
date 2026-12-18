# T-182 — Sync connection out of the Sync section

- **Description:** `forgetSyncConnection` and `isSyncConnected` moved from `ui/sync-flow.js` into the new `data/sync/sync-connection.js` (the address comes in as a parameter); Reset data and the flow import them from there; a unit test of the module. No change of behavior.
- **PR:** [#PRNUM](https://github.com/besnik/setlist/pull/PRNUM)
- **Date:** 2026-12-18

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Implementation, tests, docs | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA (risky area: stored data, sync) | qa-lead | standard | 25,961 | 0:13 | 2 | 0 blocking, 0 should-fix, 2 nits (spec headings checked: exist; a file name instead of a function name in a comment: done) |
| **Total** | | | **25,961** | **0:13** | **2** | |

## What drove cost

- A move of two small functions; the review read the diff only.
