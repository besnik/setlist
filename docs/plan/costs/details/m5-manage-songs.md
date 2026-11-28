# M5 — Manage songs

- **Description:** Implementation of the manage songs tasks T-039–T-047 (rows for tasks whose PRs used leads).
- **PRs:** [#64](https://github.com/besnik/setlist/pull/64) (T-039), [#65](https://github.com/besnik/setlist/pull/65) (T-040)
- **Date:** 2026-11-28

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| T-039 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-039 light QA with structure questions | qa-lead | standard | 40,845 | 0:52 | 4 | 0 blocking, 3 other (2 fixed, 1 left to T-042 / T-046) |
| T-040 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-040 light QA | qa-lead | standard | 26,513 | 0:14 | 3 | 0 blocking, 2 other (1 fixed in ARCHITECTURE.md, 1 left to T-042 / T-047) |
| **Total** | | | **67,358** | **1:06** | **7** | |

## What drove cost

- One QA run for a larger task in a risky area (stored data); the GM implemented it in a strong-tier session.
- T-040: a small change in a risky area (security), so one light QA run; the GM implemented it.
