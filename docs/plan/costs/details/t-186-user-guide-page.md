# T-186 — The user guide page

- **Description:** The user guide page `app/guide/index.html` (head, back link, contents, chapter *Install Setlist*) and `guide.css` in the look chosen from a prototype (B — chapter cards); the service worker finds a page at every form of its address by one rule; the dev server follows it; the preview strip on every page.
- **PR:** [#289](https://github.com/besnik/setlist/pull/289)
- **Date:** 2026-12-19

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Prototype (3 variants), implementation, tests | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA | qa-lead | standard | 35,938 | 0:01 | 6 | 0 blocking, 3 other (the strip in print, the redirect status — fixed; `.html` form served in place — kept) |
| **Total** | | | **35,938** | **0:01** | **6** | |

## What drove cost

- One CEO stop: the choice of the look from the prototype (and a sentence about addresses dropped from chapter 1).
- The address rule of the service worker had to match Cloudflare's, including the redirect of a folder without its slash, so the page's relative links resolve offline.
