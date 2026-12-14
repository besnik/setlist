# T-141 — Connector contract, registry and the Sync now run

- **Description:** `data/sync/connectors.js` (contract, errors, registry), `sync-state.js` (connection and last sync in localStorage), `sync-run.js` (the steps of Sync now with retries, conflicts and outcomes), `readSyncInput` / `applySync` in `library-repository.js`; unit tests with a fake connector and one e2e test of the save.
- **PR:** [#228](https://github.com/besnik/setlist/pull/228)
- **Date:** 2026-12-14

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Implementation, tests, spec and architecture updates | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA plus structure questions (larger task) | qa-lead | standard | 59,508 | 1:17 | 11 | 0 blocking, 1 should-fix (received summed over tries not pinned by a test), 7 notes; should-fix and the error-code note taken, the wording note recorded for T-144 |
| **Total** | | | **59,508** | **1:17** | **11** | |

## What drove cost

- One QA run without UI; the GM did the implementation itself (strong-tier session, no Engineering lead run).
