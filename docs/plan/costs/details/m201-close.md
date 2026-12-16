# M201 close — Polish the user interface

- **Description:** Close of M201: end-of-milestone architecture review, statuses, compaction of the M201 sections of the specs and of the milestone file.
- **PR:** [#251](https://github.com/besnik/setlist/pull/251)
- **Date:** 2026-12-16

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Statuses and compaction | GM | n/a | n/a | n/a | n/a | not measured |
| End-of-milestone architecture review | engineering-lead | strong | 59,890 | 1:33 | 17 | structure holds; 1 cheap fix (one `positionText`, done in the PR), 1 tech-debt entry and cleanup task T-159 proposed (split `styles/components.css`), 1 inbox idea (Export songs with the card list) |
| Light QA of the compaction | qa-lead | standard | 47,121 | 0:35 | 12 | 0 blocking, 2 other (the full screen keys added to ARCHITECTURE.md; "Play pill" kept — it is still a pill in the bottom bar) |
| **Total** | | | **107,011** | **2:08** | **29** | |

## What drove cost

- Five specs had M201 sections to compact (songs, setlists, settings, play mode, install and offline); the review read the whole M201 diff (94 files).
