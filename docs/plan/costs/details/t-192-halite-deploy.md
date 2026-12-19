# T-192 — Halite Studios deployment

- **Description:** `wrangler.jsonc` of the Worker `www` (static assets only, `workers.dev` production, previews of every branch), `.assetsignore` (the repository root is the site; dotfiles, Markdown, the licence and the config stay out), a placeholder home page until T-191, a note on deployment in the README and `AGENTS.md` of `halite-studios`.
- **PR:** [halite-studios#3](https://github.com/besnik/halite-studios/pull/3), [#4](https://github.com/besnik/halite-studios/pull/4) (deployment by GitHub Actions)
- **Date:** 2026-12-19

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Configuration, local checks (`wrangler deploy --dry-run`, `wrangler dev`) | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA (deployment) | qa-lead | standard | 25,942 | 0:01 | 5 | 0 blocking, 4 nits (`.well-known` ignored by `.*`, README line after deployment, scan count, placeholder text) — none changed |
| **Total** | | | **25,942** | **0:01** | **5** | |

## What drove cost

- Nothing special: a config following the app's Worker. The one choice was how to keep repository files off the site without a build step (`.assetsignore` at the root).
- One CEO stop: deployment by GitHub Actions, as for the app, in place of Workers Builds (whose connection needed a dashboard step). The Worker `www` was first created through the Cloudflare API.
