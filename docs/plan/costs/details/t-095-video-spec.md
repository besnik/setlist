# T-095 spec — Embedded YouTube video

- **Description:** Short analysis (without a prototype: the CEO chose the place of the video in chat) and the spec of an optional YouTube video of a song: the *Video* field and its link rules, the tap-to-load player below the source line, the *Show videos in play mode* setting, the file and import compare, ADR P-0011; tasks T-102–T-104.
- **PR:** [#154](https://github.com/besnik/setlist/pull/154)
- **Date:** 2026-12-06

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Analysis, spec, design, ADR, tasks | GM | n/a | n/a | n/a | n/a | not measured; 1 CEO stop (five decisions in one answer) |
| Light QA of the spec | qa-lead | standard | 34,535 | 0:41 | 5 | 2 blocking, 5 other — all addressed (the *After* finding resolved by writing the order into the task texts) |
| **Total** | | | **34,535** | **0:41** | **5** | |

## What drove cost

- The CEO's notes from an AI chat already listed most technical points, so the analysis went to decisions quickly; no prototype was needed once the CEO picked the place below the source line.
- The QA findings were about what a builder would have to guess in the link parser (hosts per path, user name and port, fragment) and the service worker's file list.
