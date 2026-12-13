# T-129 — The app at the root

- **Description:** The dev server serves `app/` at `/`; Playwright's `baseURL` is the root and the e2e specs use paths relative to it; the `site/` redirect check became a unit test (`tests/site/`).
- **PR:** [#210](https://github.com/besnik/setlist/pull/210)
- **Date:** 2026-12-13

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Dev server, tests, docs | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA (small task, risky area: the dev server) | qa-lead | `sonnet` | 27,673 | 0:19 | 4 | ready: 0 must-fix, 1 should-fix (taken), 0 nits |
| **Total** | | | **27,673** | **0:19** | **4** | |

## What drove cost

- Little: a mechanical move. Resolving the in-page imports against `document.baseURI` kept the base path out of the specs without a helper.
