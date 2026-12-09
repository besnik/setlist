# T-109 — Layout sweep

- **Description:** Q1 of the e2e test audit (M012): one `layout.spec.js` checks every screen, dialog and panel on a 320 px phone and the centered column on a wide screen; 26 per-screen size and exact-pixel tests removed. The sweep found a bug on the Export setlists screen (T-117), fixed in the same PR.
- **PR:** [#178](https://github.com/besnik/setlist/pull/178)
- **Date:** 2026-12-07

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Code, tests | GM | n/a | n/a | n/a | n/a | not measured; strong-tier session, no Engineering lead; 0 CEO stops |
| QA (larger task: a shared test across all screens, ~25 test files) | qa-lead | standard | 50,037 | 0:57 | 6 | ready, 0 blocking; WebKit robustness suggestions taken (polled layout reads, Escape checked); exact sizes and CSS values not restored (the audit drops them) |
| **Total** | | | **50,037** | **0:57** | **6** | |

## What drove cost

- The audit had named every test to remove; the work was one sweep built from the 22 removed tests, then a debug of one real bug the sweep found.
