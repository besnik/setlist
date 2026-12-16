# M202 spec — Import testing with real song files

- **Description:** Analysis of how songs from the wild enter the app (a probe of synthetic texts through the real readers), the spec of the fixes and known limits (songs.md, import-export.md), and tasks T-161–T-168.
- **PR:** [#252](https://github.com/besnik/setlist/pull/252)
- **Date:** 2026-12-16

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Analysis, probe, spec and tasks | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA of the spec | qa-lead | standard | 35,628 | 0:36 | 5 | 2 blocking (a damaged `.json` file would open as a song; open-ended chord-line labels), 9 other; all fixed in the PR |
| **Total** | | | **35,628** | **0:36** | **5** | |

## What drove cost

- The probe ran synthetic texts through the app's readers instead of collecting real files, so the analysis needed no lead.
