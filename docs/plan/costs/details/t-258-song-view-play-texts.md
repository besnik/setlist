# T-258 — Texts of the Song view and play mode

- **Description:** The texts of the Song view and play mode (stage bar, transpose, unreadable chords, private note, video, print, Add to setlist) moved into the English dictionary.
- **PR:** [#388](https://github.com/besnik/setlist/pull/388)
- **Date:** 2026-12-25

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Implementation | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA with the structure questions | qa-lead | standard | 85,647 | 0:59 | 15 | 0 blocking, 1 should fix, 5 suggestions — all done |
| **Total** | | | **85,647** | **0:59** | **15** | |

## What drove cost

- QA read the diff; a script had compared the old and new HTML before, so QA did not repeat it.
