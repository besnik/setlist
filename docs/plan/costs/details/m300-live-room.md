# M300 — Live room

- **Mode:** big (task PRs, M300)
- **PRs:** [#314](https://github.com/besnik/setlist/pull/314) (T-200), [#316](https://github.com/besnik/setlist/pull/316) (T-201), [#319](https://github.com/besnik/setlist/pull/319) (T-203), [#320](https://github.com/besnik/setlist/pull/320); the file grows with each task PR that uses a lead
- **Date:** 2026-12-21 –

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| T-200 — server skeleton: implementation | GM | n/a | n/a | n/a | n/a | not measured |
| T-200 — QA (larger task: new part, deployment) | qa-lead | standard | 38,326 | 0:26 | 3 | 0 blocking, 1 other (fixed) |
| T-201 — trial of the options, tooling | GM | n/a | n/a | n/a | n/a | not measured |
| T-201 — light QA (CI, dev tooling) | qa-lead | standard | 39,615 | 0:01 | 4 | 0 blocking, 1 should-fix (fixed), 5 nits (1 fixed) |
| T-203 — Lobby PINs: implementation | GM | n/a | n/a | n/a | n/a | not measured |
| T-203 — light QA (stored data, deployment) | qa-lead | standard | 26,352 | 0:01 | 3 | 0 blocking, 2 should-fix (1 fixed, 1 checked by CI), 3 nits (1 fixed) |
| T-204 — band keys and limits: implementation | GM | n/a | n/a | n/a | n/a | not measured |
| T-204 — light QA (security, stored data) | qa-lead | standard | 32,985 | 0:01 | 6 | 0 blocking, 4 suggestions (notes for T-205, T-206, T-211) |
| **Total** | | | **137,278** | **0:29** | **16** | |

## What drove cost

- T-200: trying the Worker with `wrangler dev` found that the runtime refuses an entry module with exports other than handlers; the entry and the router were split, and a unit test guards it.
- T-201: one CEO stop for the new dependency. Miniflare 5's configuration is new and its README is out of date; the right shape was found in its types.
- T-203: the entry's new Durable Object export imports `cloudflare:workers`, which Node cannot load, so the handler moved to `router.js` and the PIN rules to a pure `pin.js`.
- T-204: two CEO stops before the code: the plan (limit values, UTC day, key required, lookup by hash), then questions on table growth and midnight, which set 800 days of statistics and dropped the setting *key required*. Filling the tables up to the global caps directly (Miniflare's `unsafeGetDurableObjectStorage`) keeps the runtime tests at about 3 s instead of 16 s.
