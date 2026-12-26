# T-285 — German text in songs

- **Description:** `ß` counts as `ss` in the search, the tags and the same name in import and sync; German names of song parts are labels of chord lines.
- **PR:** [#419](https://github.com/besnik/setlist/pull/419)
- **Date:** 2026-12-26

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Implementation, unit tests | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA | qa-lead | standard | 82,152 | 0:57 | 12 | ready; 1 suggestion, moved to the inbox |
| **Total** | | | **82,152** | **0:57** | **12** | |

## What drove cost

- Reading the paths of stored data (read, import, sync), because the rule of the search also decides which tags are the same.
