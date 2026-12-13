# T-131 — The strip of a preview

- **Description:** the spec of the preview's marks simplified with the CEO to one strip `Preview - GitHub PR-<number>` (white on red, 44 px high, the first line of the page, scrolls away, a link to the pull request); no prototype, no other marks. `tools/build.js preview --pr <number>`, the preview job passes the number; unit tests; docs.
- **PR:** [#212](https://github.com/besnik/setlist/pull/212)
- **Date:** 2026-12-13

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Spec with the CEO, build, tests, docs, a screenshot check at 320 px | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA (risky area: CI, a file the service worker caches) | qa-lead | `sonnet` | 31,199 | 0:17 | 5 | ok: 0 blocking, 2 suggestions (1 taken: the superseded design note in M103 marked) |
| **Total** | | | **31,199** | **0:17** | **5** | |

## What drove cost

- Simplifying the spec before any code (three short rounds with the CEO) removed the prototype of 2–3 variants, the test icons and the test colour, so the task went from `hard` to `standard`.
