# T-261 — Texts of Band and the live room

- **Description:** The texts of the Band screen, the live room and the band access key moved into the English dictionary.
- **PR:** [#391](https://github.com/besnik/setlist/pull/391)
- **Date:** 2026-12-25

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Implementation | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA with the structure questions | qa-lead | standard | 112,837 | 1:03 | 16 | 0 blocking, 2 should fix, 2 suggestions — the should fix done; one suggestion belongs to T-262, one (tooltips of icon buttons) left as in the rest of the dictionary |
| **Total** | | | **112,837** | **1:03** | **16** | |

## What drove cost

- The biggest group of texts so far (17 files); QA thought through the grammar of Slovak and Czech for each. A script had compared the old and new HTML before, so QA did not repeat it.
