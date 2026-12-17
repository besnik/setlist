# M203 spec — Song tags

- **Description:** Analysis and spec of song tags: several free-text tags per song (at most 10 of 30 characters, one tag regardless of letter case and accents, sorted), the form field with suggestions, a tag filter on the Songs screen and in the song picker, search by tag, the tag row of the Song view, tags in files, backup and sync (`dbVersion` 4, `syncVersion` 2, `jsonVersion` unchanged), tagged sample songs; tasks T-176–T-179. No prototype in the planning session: the filter row and the form field get one in their task sessions.
- **PR:** [#273](https://github.com/besnik/setlist/pull/273)
- **Date:** 2026-12-17

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Analysis, spec, design notes, tasks | GM | n/a | n/a | n/a | n/a | not measured; 1 CEO stop (12 recommendations accepted in one answer, one question on `jsonVersion`) |
| Light QA of the spec | qa-lead | standard | 41,035 | 0:31 | 8 | 0 blocking, 3 other — all addressed |
| **Total** | | | **41,035** | **0:31** | **8** | |

## What drove cost

- The milestone outline already listed the analysis questions and the code places (from the M202 architecture review), so the CEO could accept all recommendations in one answer.
- The QA findings were consistency items: the kept Songs state in setlists.md, the search placeholder in every mockup, and the real file of the conflict version box.
