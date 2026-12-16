# T-157 spec — Full screen in the Song view

- **Description:** Analysis (Song view vs. play mode: what each has, why columns seemed missing in play mode) and the spec of full screen in the Song view: the *Full screen* item in the More menu, only the corner toggle in full screen, Escape leaves it first, a choice remembered apart from play mode's; task T-157.
- **PR:** [#246](https://github.com/besnik/setlist/pull/246)
- **Date:** 2026-12-16

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Analysis and spec | GM | n/a | n/a | n/a | n/a | not measured; 2 CEO stops (the request narrowed from columns to full screen; More menu and a separate stored choice chosen) |
| Light QA of the spec | qa-lead | standard | 40,521 | 0:40 | 6 | 0 blocking, 6 should fix (Reset data and the guidelines, the Escape and focus rules, the engineering notes on `song-view.js`, `library-actions.js`, the focus target and the Escape order after a panel), 3 nits (2 fixed, 1 a note) |
| **Total (recorded)** | | | **40,521** | **0:40** | **6** | |

## What drove cost

- The first question (columns in play mode) turned out to be a missing song length, not a gap; a quick check in the browser answered it before any spec was written.
