# CI: check only on markdown-only pull requests

- **Description:** A pull request that changes only markdown files runs only the check in CI; the deploy always runs everything (ADR 0005 amended).
- **PR:** [#122](https://github.com/besnik/setlist/pull/122)
- **Date:** 2026-12-01

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Change of the workflow, ADR and inbox | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA | qa-lead | standard | 18,979 | 0:24 | 2 | 0 blocking, 1 other (renames hid the old path — fixed with `--no-renames`) |
| **Total** | | | **18,979** | **0:24** | **2** | |

## What drove cost

- Little: a clear instruction from the CEO in the inbox and a one-file change; QA read only the diff.
