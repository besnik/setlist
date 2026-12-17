# T-171 — Split `mergeLibraries`

- **Description:** `mergeLibraries` in `domain/sync-merge.js` split into three named phases (`decideAll`, `keepBothCopies`, `buildResult`) with no change of behavior; `sync-merge.test.js` unchanged.
- **PR:** [#271](https://github.com/besnik/setlist/pull/271)
- **Date:** 2026-12-17

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Refactoring | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA (risky area: sync) | qa-lead | standard | 26,608 | 0:16 | 3 | 0 blocking, 0 other (2 optional suggestions, left as they are) |
| **Total** | | | **26,608** | **0:16** | **3** | |

## What drove cost

- Small: one file moved into functions; the existing unit tests prove the behavior.
