# T-121 — Unexpected errors

- **Description:** A dialog "Something went wrong" with Close and Reload when an error nothing caught happens, once per start; the update notice wins, moves the page down and gets an accent outline Reload. Started with a clickable prototype of three variants.
- **PR:** [#195](https://github.com/besnik/setlist/pull/195)
- **Date:** 2026-12-11

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Prototype, implementation, tests, docs | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA | qa-lead | `sonnet` | 34,855 | 0:27 | 5 | 0 blocking, 6 other (Back did not close the dialog and a timing wait in two tests: fixed; 4 noted) |
| **Total** | | | **34,855** | **0:27** | **5** | |

## What drove cost

- The prototype ran on a copy of the real app, so the variants used the real screens; it found that the notice bar covered the Songs screen's buttons, which changed the update notice too.
