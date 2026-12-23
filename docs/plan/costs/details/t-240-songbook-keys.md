# T-240 — Keys in the songbook

- **Description:** the cursor on the Songs screen, scrolling and Back with the keys in the Song view; the new module `ui/scroll-keys.js`; the guide chapter gets both.
- **PR:** [#363](https://github.com/besnik/setlist/pull/363)
- **Date:** 2026-12-23

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Implementation, tests | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA + structure questions (larger task: new module, more than ~5 code files) | qa-lead | standard | 108,113 | 2:04 | 18 | 0 blocking, 2 should-fix, 3 suggestions |
| **Total** | | | **108,113** | **2:04** | **18** | |

## What drove cost

- The rules span two screens and three key modules, and the QA run tried the kept scroll target in a browser with its own probe.
