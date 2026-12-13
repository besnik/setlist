# M104 spec — Sync

- **Description:** Technical analysis of sync between devices (sign-in in a browser app, Google project types, conditional writes, previews), ADR P-0014 (proposed), the spec `sync.md` (draft) and tasks T-137–T-144.
- **PR:** see the M104 spec row in the [costs table](../README.md)
- **Date:** 2026-12-13

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Analysis (web sources, answers to the milestone's questions, tasks, decisions) | engineering-lead | strong | 91,064 | 5:18 | 27 | 8 decisions for the CEO, 7 tasks proposed |
| ADR, spec, tasks | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA of the spec | qa-lead | standard | 42,457 | 0:53 | 5 | 3 blocking (deleted songs in setlists, Reset and deletion marks, tie rule only in notes), 13 other; all blocking and most others taken, T-143 split into prototype and build |
| **Total** | | | **133,521** | **6:11** | **32** | |

## What drove cost

- Checking the sign-in facts of three providers against primary sources took most of the analysis.
