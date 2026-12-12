# T-128 — Function length

- **Description:** A new rule of `npm run check`: no function in `app/` and `tools/` longer than 150 lines without a marker with a reason; a small scanner instead of a parser. Three functions split by their jobs (`startSongStart`, `createSetlistEditScreen`, `createSongFormScreen`).
- **PR:** [#205](https://github.com/besnik/setlist/pull/205)
- **Date:** 2026-12-12

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Check rule, unit tests, refactoring of three modules, docs | GM | n/a | n/a | n/a | n/a | not measured |
| QA plus the structure questions (larger task: a new check mechanism, refactoring of three modules) | qa-lead | `sonnet` | 36,852 | 0:37 | 6 | ready: 0 blocking, 0 should-fix, 2 nits (1 fixed, 1 left) |
| **Total** | | | **36,852** | **0:37** | **6** | |

## What drove cost

- Little: the GM's measurement before the task made the targets known. The scanner's one bug (emoji shifted the positions) was found by checking that every file of the repository has balanced braces after masking — a cheap self-test worth repeating for any text scanner.
