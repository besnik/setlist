# M310 spec — Slovak and Czech

- **Description:** Analysis and spec of the translation of the app, ADR P-0017, tasks T-254–T-269.
- **PR:** [#PRNUM](https://github.com/besnik/setlist/pull/PRNUM)
- **Date:** 2026-12-25

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Analysis, spec, ADR, tasks | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA of the spec | qa-lead | standard | 82,489 | 1:01 | 14 | 2 blocking, 5 should fix, 7 nits — all addressed |
| **Total** | | | **82,489** | **1:01** | **14** | |

## What drove cost

- The claims about the code were checked across many files (every place with a text). Both blocking findings were about the time between tasks: what is checked and shown while a language is written but not offered yet.
