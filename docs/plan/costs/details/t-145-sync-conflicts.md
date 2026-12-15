# T-145 — Conflicts of a sync in the UI

- **Description:** The conflict questions of a sync: the summary question, the steps one by one (versions with time, key, lines), Keep both, Keep mine, Keep the cloud's, *Do the same for the remaining*, Back and Cancel, the cloud changed meanwhile; `ui/components/sync-conflicts.js`, `ui/sync-conflicts.js`; Reset data guard and the `pageshow` reset from tech debt; unit tests and one e2e test.
- **PR:** [#233](https://github.com/besnik/setlist/pull/233)
- **Date:** 2026-12-15

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Implementation, tests, spec and architecture updates | GM | n/a | n/a | n/a | n/a | not measured |
| QA plus structure questions (larger task) | qa-lead | standard | 47,398 | 1:01 | 8 | 0 blocking, 0 should-fix, 3 suggestions (none taken: a keyless transposed song shows its shift, focus after the last choice, a disabled Reset button) |
| **Total** | | | **47,398** | **1:01** | **8** | |

## What drove cost

- One QA run; the GM did the implementation itself (strong-tier session, no Engineering lead run).
