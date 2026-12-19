# M211 spec — User guide

- **Description:** Spec of the user guide inside the app (`user-guide.md`): one static page per language, in the folder `app/guide/` (`…/guide/`, later `…/guide/sk`), offline at every form of its address, opened in the same window from the About screen, seven chapters, ready for translations; tasks T-186–T-188.
- **PR:** [#288](https://github.com/besnik/setlist/pull/288)
- **Date:** 2026-12-19

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Analysis, spec, tasks | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA of the spec PR | qa-lead | standard | 49,391 | 0:45 | 10 | 0 blocking, 5 other (same-window link row, Documentation test, preview strip insertion point, query on the guide address, update test) — all fixed |
| **Total** | | | **49,391** | **0:45** | **10** | |

## What drove cost

- One CEO stop after the spec: the address of later languages; the guide moved into the folder `app/guide/`.

- Checking the service worker, the build and Cloudflare's redirect of `.html` addresses, so the offline rules hold at the real address.
