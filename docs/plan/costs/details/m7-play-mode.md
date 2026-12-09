# M007 — Play mode

- **Description:** Implementation of the play mode tasks T-058–T-063, the cleanup tasks T-029 and T-057, and the M007 close (rows for tasks whose PRs used leads).
- **PRs:** [#90](https://github.com/besnik/setlist/pull/90) (T-058), [#93](https://github.com/besnik/setlist/pull/93) (T-061), [#95](https://github.com/besnik/setlist/pull/95) (T-063), M007 close
- **Date:** 2026-11-29

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| T-058 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-058 QA with structure questions | qa-lead | standard | 41,664 | 0:33 | 5 | 0 blocking, 3 other (all fixed: a guidelines sentence reworded, the close action renamed to the neutral `close-stage`, the task status set to done with the PR) |
| T-059 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-059 QA with structure questions | qa-lead | standard | 46,510 | 0:37 | 5 | 0 blocking, 6 other (doc fixes applied: ARCHITECTURE.md styles list and a comma, the spec's Next color, a comment on a tap at a faded button; accepted: Safari's replaceState limit is caught and logged, the safe area without viewport-fit as the tab bar) |
| T-061 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-061 QA with structure questions | qa-lead | standard | 28,707 | 0:30 | 2 | 0 blocking, 4 other (fixed: a pen during a pinch no longer clears the fingers, a long comment line wrapped, Safari's edge Back gesture noted in tech-debt.md; accepted: a swipe lifted over a button is still a swipe) |
| T-062 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-062 QA with structure questions | qa-lead | standard | 38,117 | 1:45 | 7 | 1 blocking, 4 other (fixed: a blank search text kept in the field after closing, with a new e2e test; a typedef comment; accepted: Forward to an older play entry sets its search text, the search text is set in the queue's load also for a dropped request; already covered: a blank text adds no `?q=`) |
| T-063 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-063 QA with structure questions | qa-lead | standard | 36,015 | 0:50 | 3 | 0 blocking, 5 other (fixed: header comment wording, comments on the kept memory and the setlist `pick`, an e2e test for deleting the only matching song of the song list; noted in tech-debt.md: a duplicate Setlist entry after deleting a setlist's only song and a stale remembered place on Forward; accepted: Forward after a delete reaches the deleted song's form, which shows the Songs screen, as from the Song view) |
| M007 close: end-of-milestone architecture check | engineering-lead | strong | 67,587 | 1:30 | 15 | structure holds; 4 stale lines of ARCHITECTURE.md (fixed in the close PR), 0 tech debt, 0 cleanup tasks; notes for the M008 spec |
| M007 close: light QA of the compaction | qa-lead | standard | 43,865 | 0:35 | 10 | 1 blocking, 1 other (fixed: a dead link in the M006 file to the removed M007 notes; to the inbox: a check of links to headings in `docs/`; accepted: the modifier-key rule lives in `onKeys`, not in the play screen's header) |
