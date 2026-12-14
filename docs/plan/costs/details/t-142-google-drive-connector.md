# T-142 — The Google Drive connector

- **Description:** `data/sync/google-drive.js` (the redirect token sign-in, `about.get`, read and write of `setlist-sync.json` in `appDataFolder`, Drive's answers as sync error codes), `data/sync/sync-error.js` (the errors apart from the registry), `ui/sync-sign-in.js` (the answer taken out of the address before the router, the Settings screen), the CSP `connect-src`, cross-origin requests past the service worker; unit tests with a fake Drive and one e2e test of the return.
- **PR:** [#229](https://github.com/besnik/setlist/pull/229)
- **Date:** 2026-12-14

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Implementation, tests, spec and architecture updates | GM | n/a | n/a | n/a | n/a | not measured |
| QA plus structure questions (security-sensitive) | qa-lead | standard | 50,947 | 1:14 | 6 | 0 blocking, 3 should-fix (one e2e test instead of two, the sign-in before the theme, 404 as `remote-changed` only for a write), 5 notes; all should-fix taken, the split of the file recorded as tech debt |
| **Total** | | | **50,947** | **1:14** | **6** | |

## What drove cost

- One QA run without UI; the GM did the implementation itself (strong-tier session, no Engineering lead run).
