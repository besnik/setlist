# T-235 — Choosing in a list with the keys

- **Description:** the mark on the Setlists and the Setlist screen, the start rows, Back with a key; the new module `ui/list-keys.js`; the guide chapter gets both lists.
- **PR:** [#355](https://github.com/besnik/setlist/pull/355)
- **Date:** 2026-12-23

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Implementation, tests | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA + structure questions (larger task: new module, more than ~5 code files) | qa-lead | standard | 101,874 | 2:49 | 19 | 0 blocking, 1 should-fix, 5 suggestions |
| **Total** | | | **101,874** | **2:49** | **19** | |

## What drove cost

- The rules span the router, three screens and the key modules, and the QA run tried them in a browser with its own probe.
