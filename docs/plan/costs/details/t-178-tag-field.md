# T-178 — Song tags: the field of the song form

- **Description:** Part 3 of M203: the Tags field of the song form after Key — the song's tags as chips with ×, an input with an Add button, the songbook's tags suggested as chips (variant A with an Add button, from a prototype of 4 variants); `addTag` in `domain/song-tags.js`, `components/tag-field.js`, `ui/tag-entry.js`; Save adds a typed tag first; tags in unsaved changes and the draft.
- **PR:** [#276](https://github.com/besnik/setlist/pull/276)
- **Date:** 2026-12-18

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Prototype (variants A, B, C; then A with Add and D), implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA + structure questions (larger task: new component) | qa-lead | standard | 55,917 | 0:57 | 7 | 0 blocking, 1 should-fix (a separate e2e test folded into a step: done), 4 nits (2 done, 2 left: the full song list read on form open, the suggestion handler is fine as is) |
| **Total** | | | **55,917** | **0:57** | **7** | |

## What drove cost

- An open design: a clickable prototype with three variants and a second round (the Add button the CEO asked for, and an A + C variant), before any code.
