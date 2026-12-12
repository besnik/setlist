# M103 spec — Deploy and environments

- **Description:** Analysis of the M103 outline, ADR P-0013, the spec `environments.md` and tasks. First pass (two Cloudflare Pages apps, T-129–T-131); reworked with the CEO on the same day to Cloudflare Workers: a preview of every pull request, a parallel run next to GitHub Pages, search engines, the switch (T-129–T-133).
- **PR:** [#207](https://github.com/besnik/setlist/pull/207)
- **Date:** 2026-12-12

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Analysis, ADR, spec, tasks | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA of the spec | qa-lead | `sonnet` | 48,257 | 0:54 | 5 | 2 must-fix (main-only gate, T-129 file list), 4 should-fix (3 taken, the split of T-130 declined), 3 nits (2 taken) |
| Light QA of the rework | qa-lead | `sonnet` | 47,696 | 0:45 | 8 | 0 must-fix, 5 should-fix (4 taken: cost record, safe preview names, secrets of the preview job, rollback in the spec; the spec stays `draft` as the `new-feature` skill says), 3 nits taken |
| **Total** | | | **95,953** | **1:39** | **13** | |

## What drove cost

- Little: the outline from 2026-12-09 had already settled hosting and the workflow; the analysis only answered its questions. QA's most useful find was a hole in the release gate (a manual deploy from another branch), worth a line in every future review of a deploy workflow.
