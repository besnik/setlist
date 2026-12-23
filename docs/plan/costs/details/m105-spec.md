# M105 spec — Keyboard and foot pedal

- **Mode:** big (spec PR, M105)
- **PR:** [#353](https://github.com/besnik/setlist/pull/353)
- **Date:** 2026-12-23

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Analysis, spec, tasks | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA (spec PR) | qa-lead | standard | 86,118 | 1:01 | 12 | 2 blocking, 6 other — all fixed |
| **Total** | | | **86,118** | **1:01** | **12** | |

## What drove cost

- QA read the code of nine screens and modules to check the spec's claims; it found that Enter presses a button tapped before, which changed the design of Follow.
