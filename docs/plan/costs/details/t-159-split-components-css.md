# T-159 — Split the shared styles

- **Description:** `styles/components.css` (~1930 lines) split by area into `stage.css`, `forms.css`, `lists.css` and a smaller `components.css`; rules unchanged, loaded in their old order; `index.html`, the service worker, `ARCHITECTURE.md`, spec and comment references follow.
- **PR:** [#253](https://github.com/besnik/setlist/pull/253)
- **Date:** 2026-12-16

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Split, references, tests | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA (service worker touched) | qa-lead | standard | 25,227 | 0:15 | 3 | ready; 0 blocking, 1 should-fix (stale file names in screen style comments, fixed) |
| **Total** | | | **25,227** | **0:15** | **3** | |

## What drove cost

- Nothing notable: a mechanical move checked by a diff of the rules; one short light QA run because the service worker's file list changed.
