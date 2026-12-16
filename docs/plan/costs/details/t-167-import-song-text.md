# T-167 — Import file takes a song text

- **Description:** Import file tells a Setlist file from one song text by its content; a song text (UTF-8, checked) opens the New song form filled as by a paste.
- **PR:** [#262](https://github.com/besnik/setlist/pull/262)
- **Date:** 2026-12-16

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Implementation | GM | n/a | n/a | n/a | n/a | not measured |
| QA run (larger task, risky area) | qa-lead | standard | 44,753 | 1:34 | 7 | ready; 0 blocking, 2 minor suggestions left as they are (a handed text left in memory if the form never opens; no test of the screen left while reading) |
| **Total** | | | **44,753** | **1:34** | **7** | |

## What drove cost

- The full e2e suite run by the QA lead (about 1.5 minutes).
