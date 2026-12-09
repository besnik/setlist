# T-098 spec — Transposition

- **Description:** Analysis, a clickable throwaway prototype (variants A, A2, B, C; the CEO chose A2 with parts of C) and the spec of song transposition (`songs.md`: *Transpose*, *What transposing changes*, the transposition field, the *Transpose panel* design; edits in import-export.md, play-mode.md and the M010 plan), tasks T-099 and T-100.
- **PR:** [#150](https://github.com/besnik/setlist/pull/150)
- **Date:** 2026-12-06

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Analysis, prototype, spec, design, tasks | GM | n/a | n/a | n/a | n/a | not measured; 5 CEO stops (decisions, prototype choice, A2 changes) |
| Light QA of the spec | qa-lead | standard | 37,837 | 1:20 | 5 | 0 blocking, 10 other — all addressed |
| **Total** | | | **37,837** | **1:20** | **5** | |

## What drove cost

- The first round sent the prototype to a separate CEO session with a kickoff prompt; the CEO found it hard to follow, so the GM built the prototype in the session (now the default, PR #149).
- The QA findings were all about music details a builder would have had to guess: one name per key, German `H`/`B` in sharp keys, minor detection, the order with the chord notation of M010.
