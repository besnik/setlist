# M8 — Import and export

- **Description:** Tasks of M8 (rows for tasks whose PRs used leads). So far T-064, a change asked before the M8 spec, and T-070.
- **PRs:** [#99](https://github.com/besnik/setlist/pull/99) (T-064), [#110](https://github.com/besnik/setlist/pull/110) (T-070)
- **Date:** 2026-11-30

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| T-064 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-064 QA with structure questions | qa-lead | standard | 27,568 | 0:25 | 2 | 0 blocking, 3 other (fixed: two stale lines in the spec index and the prototype reference; accepted: the play bar keeps its `endLabel` argument) |
| T-070 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-070 light QA | qa-lead | standard | 41,938 | 0:45 | 12 | 0 blocking, 2 other (accepted: a non-text argument of `readLibraryFile` is outside its contract; Windows device names such as `CON` are not in the spec); 1 test added |
