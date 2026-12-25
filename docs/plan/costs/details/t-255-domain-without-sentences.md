# T-255 — The domain without sentences

- **Description:** The domain returns codes and values; the words, dates and times are in `ui/wording/` and the English dictionary.
- **PR:** [#385](https://github.com/besnik/setlist/pull/385)
- **Date:** 2026-12-25

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Implementation | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA with the structure questions | qa-lead | standard | 102,836 | 1:06 | 16 | 0 blocking, 2 should fix, 1 suggestion — all addressed |
| **Total** | | | **102,836** | **1:06** | **16** | |

## What drove cost

- The change touches about 40 files of the app, and QA compared every old text and date with the new one.
