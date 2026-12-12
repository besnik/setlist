# M103 spec — Deploy and environments

- **Description:** Analysis of the M103 outline, ADR P-0013 (test and prod apps on Cloudflare Pages), the spec `environments.md` (two apps, publishing, the marks of the test app, the old address) and tasks T-129–T-131.
- **PR:** [#207](https://github.com/besnik/setlist/pull/207)
- **Date:** 2026-12-12

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Analysis, ADR, spec, tasks | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA of the spec | qa-lead | `sonnet` | 48,257 | 0:54 | 5 | 2 must-fix (main-only gate, T-129 file list), 4 should-fix (3 taken, the split of T-130 declined), 3 nits (2 taken) |
| **Total** | | | **48,257** | **0:54** | **5** | |

## What drove cost

- Little: the outline from 2026-12-09 had already settled hosting and the workflow; the analysis only answered its questions. QA's most useful find was a hole in the release gate (a manual deploy from another branch), worth a line in every future review of a deploy workflow.
