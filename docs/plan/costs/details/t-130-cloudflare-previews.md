# T-130 — Previews and the Worker's production on Cloudflare

- **Description:** `tools/build.js` (prod and preview folders), `wrangler.jsonc`, previews named `pr-<number>`; a preview job in `ci.yml`, `preview-delete.yml`, the Worker's production in `deploy.yml`; docs. The CEO set up the API token and the GitHub secrets in the same session, step by step.
- **PR:** [#211](https://github.com/besnik/setlist/pull/211)
- **Date:** 2026-12-13

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Token setup with the CEO, Wrangler checked from its source, tools, workflows, docs | GM | n/a | n/a | n/a | n/a | not measured |
| QA (larger task, risky area: CI, deployment, secrets in pull request runs) | qa-lead | `sonnet` | 49,226 | 0:53 | 11 | ready: 0 must-fix, 4 should-fix (taken), 5 nits (2 taken: tech-debt line, a test that the workflows use one Wrangler version) |
| **Total** | | | **49,226** | **0:53** | **11** | |

## What drove cost

- Reading Wrangler's bundled source (the JSON output file, the preview name, the delete command) instead of trial runs against Cloudflare: cheaper than a debug loop in CI, and it settled how the preview address is read. Whether the preview of a missing name is reported as `not found` stays for the first real run.
