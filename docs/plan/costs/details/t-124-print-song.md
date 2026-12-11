# T-124 — Print a song

- **Description:** *Print song* in the Song view's More menu and `app/styles/print.css`: only the song, dark on white, 10 pt in two columns filled one after the other (the compact layout chosen in a prototype of three layouts).
- **PR:** [#199](https://github.com/besnik/setlist/pull/199)
- **Date:** 2026-12-11

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Prototype (3 layouts), implementation, tests, docs | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA (risky area: the service worker's file list) | qa-lead | `sonnet` | 40,329 | 0:45 | 8 | ready: 0 blocking, 1 should-fix (an e2e test folded into another), 2 nits (1 fixed) |
| **Total** | | | **40,329** | **0:45** | **8** | |

## What drove cost

- One CEO stop beyond the pick: whether the print should follow the screen's columns (answered with a measurement: at 12 pt two columns do not fit A4, so the CEO chose the compact layout instead).
- `column-fill: auto` gave the "one column for a short song, two for a long one" behavior of the prototype without a script.
