# M009 spec — Settings and data

- **Description:** The Settings spec (`settings.md`: the Settings screen at `#/settings` from the More menu of the Songs and Setlists screens; Reset data… back to the sample songs and the sample setlist, forgetting play mode's places, keeping the font size), the edits in import-export.md, songs.md, setlists.md, play-mode.md, tasks T-087 and T-090.
- **PR:** [#137](https://github.com/besnik/setlist/pull/137)
- **Date:** 2026-12-05

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Spec, design, tasks | GM | n/a | n/a | n/a | n/a | not measured; 0 CEO stops (outline agreed in an earlier chat), no prototype |
| Light QA of the spec | qa-lead | standard | 44,595 | 0:55 | 5 | 2 blocking, 6 other — all 8 addressed |
| **Total** | | | **44,595** | **0:55** | **5** | |

## What drove cost

- The blocking findings came from the code, not the spec: the remembered places live in memory too (`resumesInMemory`), and a "…" rule in the More menu that a screen item broke. Engineering notes need a look at the module they name, not only at ARCHITECTURE.md.
