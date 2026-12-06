# T-093 — Columns on a wide screen

- **Description:** The Song view and play mode show the song in several columns side by side on a wide screen; a Columns toggle in the stage top bar, the number of columns from the window width, the font size and the longest line; a block is never split.
- **PR:** [#146](https://github.com/besnik/setlist/pull/146)
- **Date:** 2026-12-06

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Prototype screenshots, spec, design, implementation, tests and test songs | GM | n/a | n/a | n/a | n/a | not measured |
| QA (light QA and the structure questions, larger task) | qa-lead | standard | 43,645 | 2:26 | 12 | 0 blocking, 3 other (1 applied: one measurement instead of two); added 2 tests |
| **Total** | | | **43,645** | **2:26** | **12** | |

## What drove cost

- Moderate: one CEO stop for the switch's look (four variants as screenshots of the real app with injected CSS, cheaper than a separate prototype session), one for the spec. CSS multi-column layout did the balancing and kept blocks whole, so the code is mostly the measurement in `ui/stage.js` and grouping lines into blocks.
