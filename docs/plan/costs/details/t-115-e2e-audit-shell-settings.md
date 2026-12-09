# T-115 — E2e audit, shell and settings

- **Description:** M012: the e2e audit applied to `app-shell`, `install`, `csp`, `settings`, `reset-data`, `ai-prompt`, `paste-from-clipboard` and `song-autofill`: 8 files from 55 tests to 18; the manifest and iPhone tag checks became `tests/app/unit/manifest.test.js`.
- **PR:** [#186](https://github.com/besnik/setlist/pull/186)
- **Date:** 2026-12-07

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Tests, docs | GM | n/a | n/a | n/a | n/a | not measured; standard-tier session, no Engineering lead; 0 CEO stops |
| Light QA (risky area: tests and CI) | qa-lead | standard | 52,927 | 0:32 | 11 | ready after 1 fix; 1 blocking (the "from text" marks lost their check; checks added to the date-of-import step), 4 other (1 taken: the drop step moved out of the Chromium-only test; 1 noted: the manifest content type is no longer checked) |
| **Total** | | | **52,927** | **0:32** | **11** | |

## What drove cost

- The audit tables were exact, so the work was mechanical; the one surprise was a "to unit" row whose unit test did not exist (date of import only from an autofilled source lives in UI code), so its check stayed as a step.
  - QA findings are taken from the QA lead's report.
