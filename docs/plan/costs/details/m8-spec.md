# M8 spec — Import and export

- **Description:** The import and export spec (the More menu, the Setlist file, sending a file out, back up all, export of chosen songs, one song and a setlist, import with the matching cases A–E, conflicts, result), ADR 0010, the M8 components, tasks T-068–T-071, T-073, T-074, T-077 (T-072, T-075 rejected when the CEO simplified the exports), improvement T-076.
- **PR:** [#108](https://github.com/besnik/setlist/pull/108)
- **Date:** 2026-11-30

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Analysis, spec, design, tasks | GM | n/a | n/a | n/a | n/a | not measured; 4 CEO stops (the analysis questions, the matching of duplicates, the place of the menu, simpler exports after the PR, then Export songs back as its own screen), no prototype |
| Light QA of the spec | qa-lead | standard | 47,142 | 1:06 | 7 | 2 blocking, 8 other — all 10 addressed (one by stating it: a second import after Keep both adds another copy) |
| **Total** | | | **47,142** | **1:06** | **7** | |

## What drove cost

- Duplicates on import needed a discussion with the CEO (what makes two songs "the same"); the blocking findings were cases where two songs meet one song of the device, and damaged stored records with the same id. Import rules need the many-to-one cases, not only one file song against one device song.
