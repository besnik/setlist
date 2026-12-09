# T-116 — Faster CI

- **Description:** M012: the e2e tests in two parallel jobs (Chromium, WebKit) with 4 workers in the Playwright Docker image, its version read from `package.json`; a newer push cancels the older pull request run; the flaky AI prompt copy test fixed (an installed clock kept running in real time).
- **PR:** [#179](https://github.com/besnik/setlist/pull/179)
- **Date:** 2026-12-07

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Code, tests, docs | GM | n/a | n/a | n/a | n/a | not measured; strong-tier session, no Engineering lead; 0 CEO stops |
| Light QA (risky area: CI and deployment) | qa-lead | standard | 25,382 | 0:46 | 4 | ready, 0 blocking; 1 suggestion taken (comment on no `npm ci` in the check job) |
| **Total** | | | **25,382** | **0:46** | **4** | |

## What drove cost

- The trial PR #173 had already settled the workflow, and its CI log pointed straight at the failing line; the flaky test's cause was reproduced locally in Chromium with an added real delay.
