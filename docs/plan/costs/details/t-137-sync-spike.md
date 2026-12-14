# T-137 — Sync spike on real devices

- **Description:** A throwaway page on a separate Worker (`setlist-spike`) tested the Google redirect sign-in and a read and write of `appDataFolder` on iPhone and iPad home-screen apps, Android and Windows Chrome and Edge, and code + PKCE without a client secret; the result is recorded in ADR P-0014 (accepted) and sync.md.
- **PR:** [#223](https://github.com/besnik/setlist/pull/223)
- **Date:** 2026-12-14

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Spike page, deploy, guiding the tests, ADR and spec | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA of the spec change | qa-lead | standard | 33,410 | 0:41 | 3 | 0 blocking, 2 should-fix (first sync wording, a stale copy lacking a record), 2 suggestions; all taken |
| **Total** | | | **33,410** | **0:41** | **3** | |

## What drove cost

- Most of the time went to the CEO's setup (Google project, reconnecting the Cloudflare connector with a write scope) and to the tests on six devices; the lead cost was only the light QA.
