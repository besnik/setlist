# T-088 — Chord notation in the display

- **Description:** Part of M010: the chord notation converter (`domain/chord-notation.js`), shown in the song text of both formats, the key chip and the transpose panel of the Song view and play mode, and the key chip of every list; the conversion after the transposition; one column helper shared with the transposer.
- **PR:** [#168](https://github.com/besnik/setlist/pull/168)
- **Date:** 2026-12-07

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Design, code, tests | GM | n/a | n/a | n/a | n/a | not measured; strong-tier session (task `hard`), no Engineering lead; 0 CEO stops |
| QA (larger task: more than 5 code files, one setting read by many screens) | qa-lead | standard | 46,632 | 0:49 | 10 | 0 blocking, 2 other — both accepted with no change (the shrinking and tab cases were already unit-tested; T-089 keeps the spelled-name tests) |
| **Total** | | | **46,632** | **0:49** | **10** | |

## What drove cost

- Many signatures across views and screens to pass the setting down; the e2e of every list screen. The unreadable marks had to move before the conversion (a converted `B` → `Bb` would otherwise read as ambiguous in a `german` song).
