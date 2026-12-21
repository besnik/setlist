# M300 — Live room

- **Mode:** big (task PRs, M300)
- **PRs:** [#314](https://github.com/besnik/setlist/pull/314) (T-200); the file grows with each task PR that uses a lead
- **Date:** 2026-12-21 –

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| T-200 — server skeleton: implementation | GM | n/a | n/a | n/a | n/a | not measured |
| T-200 — QA (larger task: new part, deployment) | qa-lead | standard | 38,326 | 0:26 | 3 | 0 blocking, 1 other (fixed) |
| **Total** | | | **38,326** | **0:26** | **3** | |

## What drove cost

- T-200: trying the Worker with `wrangler dev` found that the runtime refuses an entry module with exports other than handlers; the entry and the router were split, and a unit test guards it.
