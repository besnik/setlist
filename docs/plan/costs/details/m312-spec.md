# M312 spec — Setlist in German

- **Description:** Analysis of what German needs in the app, spec of the German rules and vocabulary, tasks T-285–T-291.
- **PR:** [#418](https://github.com/besnik/setlist/pull/418)
- **Date:** 2026-12-26

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Analysis, spec, tasks | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA of the spec | qa-lead | standard | 101,834 | 1:23 | 16 | 1 blocking, 5 should fix, 3 nits — all addressed |
| **Total** | | | **101,834** | **1:23** | **16** | |

## What drove cost

- The claims of the analysis were checked against the code, and the tasks against the recipe *How to add a language* and the unit tests. Found: the rule of the search also decides the same name in import and sync, and two unit tests use `de` as a language without a page.
