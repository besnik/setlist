# T-152 — Setlists screens polish

- **Description:** Audit and prototype of the Setlists screens; the layout of variant B with the look of C (setlist cards with Play, sticky top bars without a line, the card list, a bottom bar with Add songs and Play, ↑ ↓ side by side). After the CEO tried the PR, a second prototype (D, D2, E, E2): the card list and the bottom bar kept, the key chip back, 90 px rows and a position column sized to the setlist.
- **PR:** [#242](https://github.com/besnik/setlist/pull/242)
- **Date:** 2026-12-15

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Audit, prototype, spec, build | GM | n/a | n/a | n/a | n/a | not measured; 1 CEO stop (variant B with the look of C) |
| Light QA and structure questions (first version) | qa-lead | standard | n/a | n/a | n/a | not recorded in that session; 0 blocking, 2 should fix (both fixed), 1 nit |
| Second prototype, revision | GM | n/a | n/a | n/a | n/a | not measured; 3 CEO stops (D2 with the auto scroll; the position number; the column sized to the setlist) |
| Light QA of the revision | qa-lead | standard | 34,693 | 0:35 | 6 | 0 blocking, 0 should fix, 2 nits — both addressed (the key chip on the tinted Continue row; a comment's wrapping) |
| **Total (recorded)** | | | **34,693** | **0:35** | **6** | |

## What drove cost

- Two rounds of prototypes in the task session: the CEO changed the look after trying the finished PR.
- The second prototype found a layout bug outside the request: a fixed 24 px position column did not fit "100" (a setlist holds up to 500 songs).
