# M005 — Manage songs

- **Description:** Implementation of the manage songs tasks T-039–T-049 and the M005 close (rows for tasks whose PRs used leads).
- **PRs:** [#64](https://github.com/besnik/setlist/pull/64) (T-039), [#65](https://github.com/besnik/setlist/pull/65) (T-040), [#66](https://github.com/besnik/setlist/pull/66) (T-041), [#67](https://github.com/besnik/setlist/pull/67) (T-042), [#70](https://github.com/besnik/setlist/pull/70) (T-045), [#71](https://github.com/besnik/setlist/pull/71) (T-046), [#73](https://github.com/besnik/setlist/pull/73) (T-047), [#74](https://github.com/besnik/setlist/pull/74) (T-048), M005 close
- **Date:** 2026-11-28

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| T-039 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-039 light QA with structure questions | qa-lead | standard | 40,845 | 0:52 | 4 | 0 blocking, 3 other (2 fixed, 1 left to T-042 / T-046) |
| T-040 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-040 light QA | qa-lead | standard | 26,513 | 0:14 | 3 | 0 blocking, 2 other (1 fixed in ARCHITECTURE.md, 1 left to T-042 / T-047) |
| T-041 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-041 light QA with structure questions | qa-lead | standard | 38,231 | 1:00 | 5 | 0 blocking, 9 other (4 fixed, 1 for the CEO, 4 accepted or left to T-042 / T-045) |
| T-042 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-042 QA with structure questions | qa-lead | standard | 52,673 | 1:17 | 8 | 0 blocking, 8 other (5 fixed, 1 documented, 2 accepted) |
| T-045 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-045 QA with structure questions | qa-lead | standard | 40,572 | 1:20 | 5 | 0 blocking, 3 other (1 fixed with a test, 1 fixed after CI: late or dropped history moves, 1 left to CI: WebKit) |
| T-046 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-046 light QA | qa-lead | standard | 30,936 | 0:26 | 3 | 0 blocking, 4 other (2 fixed: alert role, tech-debt note; 2 accepted) |
| T-047 tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-047 light QA | qa-lead | standard | 25,911 | 0:28 | 6 | 1 blocking (fixed: element check on every screen, not only the last), 2 other (accepted) |
| T-048 fix and test | GM | n/a | n/a | n/a | n/a | not measured |
| T-048 light QA | qa-lead | standard | 23,200 | 0:25 | 3 | 0 blocking, 3 other (accepted; WebKit checked in CI) |
| M005 close: architecture check | engineering-lead | strong | 71,446 | 1:55 | 13 | 0 new cleanup tasks; 3 docs fixes, 1 tech-debt entry, 5 notes for the M006 spec, leave-guard estimate |
| M005 close: light QA of the compaction | qa-lead | standard | 54,922 | 0:34 | 8 | 0 blocking, 2 other (accepted) |
| **Total** | | | **405,249** | **8:31** | **58** | |

## What drove cost

- One QA run for a larger task in a risky area (stored data); the GM implemented it in a strong-tier session.
- T-041: a larger task (new shared components and the dialog mechanism), so one QA run with the structure questions; the GM implemented it.
- T-042: a larger task (new screen, router change), so one QA run with the structure questions; the GM implemented it.
- T-040: a small change in a risky area (security), so one light QA run; the GM implemented it.
- T-045: a larger task (a new cross-cutting mechanism in the router), so one QA run with the structure questions; the GM implemented it.
- T-046: a small change in a risky area (offline and updates, stored data), so one light QA run; the GM implemented it.
- T-047: tests only, but in a risky area (security and escaping), so one light QA run; the GM wrote the tests.
- T-048: a small fix of the shared dialogs (a flaky CI test), so one light QA run; the GM found the cause and fixed it.
- M005 close: a short brief (M005 files, look ahead to M006, the CEO's leave-guard question) kept the architecture check small.
