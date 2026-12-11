# T-123 — Theme setting

- **Description:** Automatic / Light / Dark in the Settings screen. A stored Light or Dark is applied before the first picture by `app/theme-start.js` (a classic script, as the CSP forbids inline scripts); `ui/theme.js` applies a change at once and again at start-up; the browser's bar follows the app through the media of the `theme-color` metas.
- **PR:** [#198](https://github.com/besnik/setlist/pull/198)
- **Date:** 2026-12-11

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Implementation, tests, docs | GM | n/a | n/a | n/a | n/a | not measured; no prototype (decided in the spec) |
| Light QA and structure questions | qa-lead | `sonnet` | 40,917 | 1:09 | 8 | ready: 0 blocking, 0 should-fix, 3 nits (no action) |
| **Total** | | | **40,917** | **1:09** | **8** | |

## What drove cost

- Nothing unusual: the spec had already decided the mechanism (attribute, repeated dark values, a start script), so no CEO stop was needed.
- The new e2e tests were cut from four to two before QA (testing.md, *New e2e tests*).
