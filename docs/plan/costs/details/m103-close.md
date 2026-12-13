# M103 close — Deploy and environments

- **Description:** Close of M103: end-of-milestone architecture check, statuses, compaction of the `environments.md` spec and the milestone notes.
- **PR:** [#217](https://github.com/besnik/setlist/pull/217)
- **Date:** 2026-12-13

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Statuses and compaction | GM | n/a | n/a | n/a | n/a | not measured |
| End-of-milestone architecture check | engineering-lead | strong | 73,513 | 1:32 | 15 | structure holds; 9 cheap fixes (stale GitHub Pages wording, two `preview` blocks merged, notes moved to `ci.yml` and `ARCHITECTURE.md`), 1 cleanup task (T-135) with a tech-debt entry, 2 questions for M104 |
| Light QA of the compaction | qa-lead | standard | 52,658 | 0:45 | 10 | ready: 0 blocking, 1 should-fix (Purpose line said GitHub Pages was switched off; fixed) |
| **Total** | | | **126,171** | **2:17** | **25** | |

## What drove cost

- The spec's engineering notes were long; the architecture check had to place each fact in code comments, `ARCHITECTURE.md` or the ADR before they could go.
