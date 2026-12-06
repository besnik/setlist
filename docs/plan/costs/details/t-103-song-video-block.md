# T-103 — Video in the Song view

- **Description:** Part 2 of the video (spec of T-095, ADR P-0011): `ui/components/video-block.js` (pure) — the 16:9 box that is one play button and the *Open in YouTube* link, built from the video id only, and the player's `<iframe>` on `youtube-nocookie.com`; `ui/video.js` — the tap loads the player and focuses it, the button follows `navigator.onLine` and the `online` / `offline` events. The Song view places the block after its song part, outside it, so a transposition or a notation switch leaves a playing video alone. CSP `frame-src https://www.youtube-nocookie.com`, the new files in the service worker, README privacy line. Unit and e2e tests (YouTube requests intercepted).
- **PR:** [#156](https://github.com/besnik/setlist/pull/156)
- **Date:** 2026-12-06

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Code, tests | GM | n/a | n/a | n/a | n/a | not measured; strong-tier session, no Engineering lead; 0 CEO stops |
| QA (larger task in a risky area: CSP, a third-party frame, service worker) | qa-lead | standard | 29,091 | 0:39 | 5 | 0 blocking, 2 suggestions — not taken (a live announcement of the offline state; a harmless re-render check) |
| **Total** | | | **29,091** | **0:39** | **5** | |

## What drove cost

- The spec had settled the look, the attributes and the offline rules, so the work was two small modules and the tests.
- One full e2e run was lost: the GM stopped the shared dev server during a screenshot check while the suite ran.
