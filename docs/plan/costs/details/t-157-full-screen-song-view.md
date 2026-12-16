# T-157 — Full screen in the Song view

- **Description:** The *Full screen* item in the Song view's More menu; `ui/full-screen.js`, the corner toggle (`components/full-screen-toggle.js`) and the shared styles serve both stage screens; the Song view's choice is stored under its own key; Escape leaves full screen first.
- **PR:** [#247](https://github.com/besnik/setlist/pull/247)
- **Date:** 2026-12-16

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Implementation and tests | GM | n/a | n/a | n/a | n/a | not measured; strong-tier session (task marked `hard`), no CEO stops |
| Light QA + structure questions | qa-lead | standard | 51,850 | 0:49 | 12 | 0 blocking, 2 should fix (a test comment pointing to a missing file, the task status), 2 suggestions (no change) |
| **Total (recorded)** | | | **51,850** | **0:49** | **12** | |

## What drove cost

- The print test step caught a real bug before QA: the full screen header padding leaked into the print; the rule moved under `@media screen`.
