# M007 spec — Play mode

- **Description:** The play mode spec (start from a setlist or the song list, the play queue and its addresses, previous / next, swipe, close, font size and screen lock, edit and delete of the current song), its design (the play bar, Play buttons), tasks T-058–T-063.
- **PR:** [#89](https://github.com/besnik/setlist/pull/89)
- **Date:** 2026-11-29

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Analysis, spec, design, tasks | GM | n/a | n/a | n/a | n/a | not measured; 1 CEO stop (7 questions answered at once), no prototype |
| Light QA of the spec | qa-lead | standard | 45,965 | 1:00 | 4 | 3 blocking, 10 other — 12 addressed, 1 accepted (`from` names the screen, not which setlist — as elsewhere in the app) |
| **Total** | | | **45,965** | **1:00** | **4** | |

## What drove cost

- The blocking findings: files not named for the screen changes, one task too big (split into T-059 and T-060), and the search text after a reload. Addresses that carry state (`?q=`) need a rule for a reload and a direct open, not only for the in-app path.
