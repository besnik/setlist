# T-108 — Where a screen closes to

- **Description:** Q3 of the e2e test audit (M012): one pure decision in `ui/routes.js` (`closeTo`, `goneTo`, `missingTo`) for where the close or back button, Cancel, Escape and a gone record lead and which screen a missing record shows; the router follows it (`navigation.close`, `navigation.closeGone`); 9 screens rewired; a table-driven unit test replaces 18 e2e tests. No change of behavior.
- **PR:** [#177](https://github.com/besnik/setlist/pull/177)
- **Date:** 2026-12-07

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Code, tests | GM | n/a | n/a | n/a | n/a | not measured; strong-tier session, no Engineering lead; 0 CEO stops |
| QA (larger task: shared contract, 9 screens) | qa-lead | standard | 48,088 | 1:25 | 10 | ready, 0 blocking, 2 suggestions — both taken (one `test.step` for an unknown address, so the router's missing-record path keeps an e2e; a clearer comment in `follow`) |
| **Total** | | | **48,088** | **1:25** | **10** | |

## What drove cost

- The audit had named every test to remove; the work was one table per kind of leaving and mechanical rewiring of the screens.
