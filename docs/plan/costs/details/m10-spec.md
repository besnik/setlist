# M010 spec — Chord notation

- **Description:** Spec of the chord notation display setting (As written / International / German, only `B` and `H` converted, ambiguous and `unknown` as written, after transposition) and of German spelled names as chords (one chord pattern); the *Chords* section on the Settings screen; tasks T-091, T-088, T-089. No prototype (one existing component).
- **PR:** [#166](https://github.com/besnik/setlist/pull/166)
- **Date:** 2026-12-07

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Analysis, spec, design, tasks | GM | n/a | n/a | n/a | n/a | not measured; 0 CEO stops (outline agreed on 2026-12-02) |
| Light QA of the spec | qa-lead | standard | 62,871 | 1:25 | 10 | 1 blocking, 7 other — 7 addressed, 1 to the CEO |
| **Total** | | | **62,871** | **1:25** | **10** | |

## What drove cost

- The outline was already agreed, and the chord model and transposer existed, so the spec was mostly rules for the converter and rewriting older lines that M010 makes stale.
- The blocking QA finding was one of those older lines (list key chips "as written"): rewriting stale rules needs a search for every mention, not only the ones the milestone lists.
