# T-250 — Nicknames compared by what is seen, private notes dropped by the server

- **Description:** two nicknames of a live room that look the same are the same; the server leaves the private notes out of an upload itself.
- **PR:** [#376](https://github.com/besnik/setlist/pull/376)
- **Date:** 2026-12-23

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Analysis, implementation, tests | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA (security) | qa-lead | standard | 50,668 | 0:35 | 8 | 0 blocking, 1 should-fix (Hangul fillers are drawn as a space: fixed), 2 suggestions (no change) |
| **Total** | | | **50,668** | **0:35** | **8** | |

## What drove cost

- A short run: the tests that had passed were in the brief and were not repeated.
