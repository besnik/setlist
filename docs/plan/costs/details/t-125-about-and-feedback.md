# T-125 — About and feedback

- **Description:** *About Setlist* in the More menus opens the About screen `#/about` in the business card layout chosen in a prototype of three layouts: the icon, the name, one line and the version (moved from the Songs screen); Help and feedback (one line, the placeholder address as a mailto link with the version and the browser, Copy address); Links (Source code now, Homepage and Documentation once they exist); a note on license and privacy.
- **PR:** [#200](https://github.com/besnik/setlist/pull/200)
- **Date:** 2026-12-11

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Prototype (3 layouts), implementation, tests, docs | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA plus the structure questions (larger task: a new screen) | qa-lead | `sonnet` | 43,911 | 1:22 | 8 | ready: 0 blocking, 2 should-fix (two e2e tests folded into others — fixed; copy-status duplication — tech debt), 2 nits (1 fixed, 1 tech debt) |
| **Total** | | | **43,911** | **1:22** | **8** | |

## What drove cost

- Two CEO rounds after the pick: one feedback row instead of three and About as a More menu item, then the feedback merged into one block and the Links section kept (with Source code, the only page that exists today).
