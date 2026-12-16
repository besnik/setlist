# T-170 — Versioning and migration of stored data

- **Description:** upgrade steps in `data/migrations.js` (dbVersion = number of steps), a shared old-database helper for the e2e tests and a unit test per step, check rule 17 with the snapshot `tools/stored-shape.json`, ADR P-0015 (`dbVersion`, `jsonVersion`, `syncVersion`; `fileVersion` renamed).
- **PR:** [#263](https://github.com/besnik/setlist/pull/263)
- **Date:** 2026-12-16

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Plan, steps, helper, check, ADR, rename | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA (stored data) | qa-lead | standard | 34,383 | 0:36 | 5 | ready; 0 blocking, 1 should-fix (misplaced doc comment, fixed), weak spots of the shape comparison to tech-debt |
| **Total** | | | **34,383** | **0:36** | **5** | |

## What drove cost

- Two CEO stops: the plan, then the rename of `fileVersion` (keep the old name readable or a clean rename).
