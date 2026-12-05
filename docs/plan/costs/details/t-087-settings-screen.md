# T-087 — Settings screen

- **Description:** Settings… as the last item of the More menu on the Songs and the Setlists screen; the Settings screen at `#/settings` with the back button, the heading and the Data section heading.
- **PR:** [#138](https://github.com/besnik/setlist/pull/138)
- **Date:** 2026-12-05

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| QA (light + structure questions, larger task: new screen) | qa-lead | standard | 36,876 | 1:45 | 9 | 1 blocking (fixed: spec index status), 3 other (0 applied) |
| **Total** | | | **36,876** | **1:45** | **9** | |

## What drove cost

- Little: the spec named every file and the closing rule; the screen copies the Export screens' pattern. Two e2e tests needed fixes: opening the More menu scrolls the list a little, and a typed address after a shown screen counts as opened from it.
