# T-111 — E2e audit, setlists

- **Description:** The e2e audit (M012) applied to `setlist`, `setlists`, `edit-setlist`, `song-picker` and `add-to-setlist`: the five files go from 50 test definitions to 13; the "nothing changed" rule of the song picker is a unit case.
- **PR:** [#181](https://github.com/besnik/setlist/pull/181)
- **Date:** 2026-12-07

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Code, tests | GM | n/a | n/a | n/a | n/a | not measured; no Engineering lead; 0 CEO stops |
| QA (light, test change) | qa-lead | standard | 59,729 | 0:49 | 12 | ready, 0 blocking; one duplicate assertion removed; the queue unit case left to T-112 |
| **Total** | | | **59,729** | **0:49** | **12** | |
