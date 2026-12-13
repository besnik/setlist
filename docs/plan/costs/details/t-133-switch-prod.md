# T-133 — The switch of prod to Cloudflare

- **Description:** prod is the Cloudflare Worker `setlist` (`setlist.halitestudios.workers.dev`, no own domain yet); the GitHub Pages jobs of `deploy.yml`, `site/` and its test, and `--noindex` of the prod build removed; the canonical link, README, specs, `ARCHITECTURE.md` and the CEO guide updated.
- **PR:** [#214](https://github.com/besnik/setlist/pull/214)
- **Date:** 2026-12-13

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Discussion of what the switch turns off, build, tests, docs | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA (risky area: deployment) | qa-lead | `sonnet` | 30,197 | 0:13 | 3 | ok: 0 blocking, 2 stale comments (taken) |
| **Total** | | | **30,197** | **0:13** | **3** | |

## What drove cost

- The switch is mostly removals; the work was in finding every mention of the old address.
