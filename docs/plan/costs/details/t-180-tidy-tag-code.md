# T-180 — Tidy the tag code

- **Description:** Start of M204 (scope agreed with the CEO: T-180 with the purity check, T-181, T-182) and its first cleanup task: `toggleTag` into the song search, the comma splitting into `domain/song-tags.js` (`addTypedTags`), `markTagOn` and `showAllTags` into `ui/tag-chips.js`, the Song view's row renamed to `components/tag-row.js`, one shared tag pill in `components.css`, `songRecord` reuses `songEntry`, the tag e2e tests 7 → 4, check rule 9 rejects page work in views and components. No change of behavior or look.
- **PR:** [#280](https://github.com/besnik/setlist/pull/280)
- **Date:** 2026-12-18

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Scope questions, implementation, tests, comparison of computed styles against `main` | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA + structure questions (larger task: more than ~5 code files) | qa-lead | standard | 46,480 | 0:54 | 8 | 0 blocking, 0 should-fix, 3 nits (a stray blank line: done; the check reads template text and the Song view test goes through the search: left as they are) |
| **Total** | | | **46,480** | **0:54** | **8** | |

## What drove cost

- A refactoring across 13 code files; the computed-style comparison replaced screenshots for the "no change of look" criterion.
