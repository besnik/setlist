# M006 — Setlists

- **Description:** Implementation of the setlists tasks T-050–T-056 and the M006 close (rows for tasks whose PRs used leads).
- **PRs:** [#81](https://github.com/besnik/setlist/pull/81) (T-050), [#82](https://github.com/besnik/setlist/pull/82) (T-051), [#83](https://github.com/besnik/setlist/pull/83) (T-052), [#84](https://github.com/besnik/setlist/pull/84) (T-053), [#85](https://github.com/besnik/setlist/pull/85) (T-054), [#86](https://github.com/besnik/setlist/pull/86) (T-055), [#87](https://github.com/besnik/setlist/pull/87) (T-056)
- **Date:** 2026-11-29

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| T-050 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-050 QA with structure questions | qa-lead | standard | 59,633 | 1:08 | 7 | 0 blocking, 3 other (1 test added, 2 noted for T-052–T-056, 1 accepted) |
| T-051 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-051 QA with structure questions | qa-lead | standard | 31,515 | 0:54 | 5 | 0 blocking, 3 other (1 JSDoc line added, 2 accepted) |
| T-052 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-052 QA with structure questions | qa-lead | standard | 41,923 | 1:13 | 12 | 0 blocking, 3 other (2 fixed, 1 accepted); 1 test added |
| T-053 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-053 QA with structure questions | qa-lead | standard | 30,980 | 1:04 | 4 | 0 blocking, 2 other (both accepted) |
| T-054 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-054 QA with structure questions | qa-lead | standard | 53,368 | 0:55 | 7 | 1 blocking (a test that relied on click focus, which WebKit does not give: fixed), 4 other (3 fixed, 1 noted in the PR) |
| T-055 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-055 QA with structure questions | qa-lead | standard | 43,813 | 0:44 | 6 | 0 blocking, 4 other (3 fixed: Cancel and Escape ignored while Done saves, the plus icon moved to a component, a comment re-wrapped; 1 accepted: no unit tests of the two small components) |
| T-056 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-056 light QA (stored data) | qa-lead | standard | 30,612 | 0:24 | 5 | 0 blocking, 3 other (1 test added: a setlist deleted while the question is open; 1 accepted: a setlist filled in another tab is skipped without a hint, as the spec says; 1 no change: duplicate ids are rejected by validateSetlist) |
| M006 close: architecture check | engineering-lead | strong | 54,448 | 1:11 | 10 | structure holds; 2 docs fixes made, 1 cleanup task proposed (T-057), notes for the M007 spec |
| M006 close: light QA of the compaction | qa-lead | standard | 35,500 | 0:27 | 8 | READY, 0 blocking, 2 other (1 link checked: fine; 1 accepted: the Edit setlist header budget is covered by the 320 px e2e test) |
