# T-122 — Backup reminder

- **Description:** A card on the Songs screen when the songs changed and the last backup is 30 days old or older, with *Not now* (puts it off for 7 days) and *Back up*; every saved write marks the change in one place (`data/database.js`). Started with a clickable prototype of three variants.
- **PR:** [#197](https://github.com/besnik/setlist/pull/197)
- **Date:** 2026-12-11

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Prototype, implementation, tests, docs | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA and structure questions | qa-lead | `sonnet` | 43,910 | 1:33 | 10 | 0 blocking, 6 other (3 e2e tests merged into existing ones, tests added for a closed share menu and an import that saved nothing, a long comment line: fixed; 1 noted) |
| **Total** | | | **43,910** | **1:33** | **10** | |

## What drove cost

- The open question of *Not now* (until the next start or a fixed delay) came up after the prototype; one more CEO stop, no rework of code.
- QA found the new e2e tests out of proportion (5 new): three became steps of existing tests.
