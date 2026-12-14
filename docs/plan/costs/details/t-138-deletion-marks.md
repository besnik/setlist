# T-138 — Deletion marks and change times

- **Description:** Database version 3 with the stores `deleted` (a deletion mark written with every delete of a song or setlist) and `syncBase`; a new change time is always later than the stored one (`domain/change-time.js`); Reset data forgets the marks and the sync base; the samples are saved at the fixed old time 2000-01-01.
- **PR:** [#224](https://github.com/besnik/setlist/pull/224)
- **Date:** 2026-12-14

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Implementation, tests, spec and ADR updates | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA plus the structure questions (larger task, stored data) | qa-lead | standard | 68,931 | 4:53 | 10 | 0 blocking, 1 should-fix (5 new e2e tests → 1), 2 nits; all taken |
| **Total** | | | **68,931** | **4:53** | **10** | |

## What drove cost

- The QA run with the full e2e suite; the GM did the implementation itself (strong-tier session, no Engineering lead run).
