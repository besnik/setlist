# T-249 — Response headers of the app's files

- **Description:** a `_headers` file for prod and previews: no other page shows the app in a frame, no guessing of file types.
- **PR:** [#375](https://github.com/besnik/setlist/pull/375)
- **Date:** 2026-12-23

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Analysis, implementation, tests | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA (security, deployment) | qa-lead | standard | 48,154 | 0:34 | 5 | 0 blocking, 0 should-fix, 3 suggestions (a comment fixed, a check on the preview, the kind of the task kept as `fix`) |
| **Total** | | | **48,154** | **0:34** | **5** | |

## What drove cost

- A short run: the GM's checks on a local server were in the brief and were not repeated.
