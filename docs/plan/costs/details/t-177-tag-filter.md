# T-177 — Song tags: filter and search

- **Description:** Part 2 of M203: one row of tag chips that scrolls sideways below the search field on the Songs screen and in the song picker (variant A of a 3-variant prototype), `SongQuery.tag` in `domain/song-search.js`, the search also matches tags, the count and the no-match texts, the placeholder "Search title, artist, tag".
- **PR:** [#275](https://github.com/besnik/setlist/pull/275)
- **Date:** 2026-12-18
- **Note:** this file was missing from PR #275 (only the README row was committed); written at the M203 close from the README row and the PR description. The tool uses of the QA run were not recorded.

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Prototype (variants A, B, C), implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA + structure questions (larger task: new component) | qa-lead | standard | 42,000 | 0:46 | n/a | 0 blocking, 1 should-fix (an e2e test of a songbook without tags, covered by a unit test: removed), nits (1 fixed: order in `sw.js`) |
| **Total** | | | **42,000** | **0:46** | | |

## What drove cost

- A prototype of three variants for the CEO, a new component used on two screens, and a change of two layout tests for the taller top bar.
