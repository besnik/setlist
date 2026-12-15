# T-144 — The Sync section in Settings

- **Description:** The *Sync* section of the Settings screen: connect through the sign-in with a first sync, Sync now, the last sync, the message lines, refused access, Disconnect, the preview line, the Reset data line and disconnect, the import rule under a deletion mark; `ui/components/sync-section.js`, `ui/sync-flow.js`; unit tests and one e2e test with Google faked.
- **PR:** [#231](https://github.com/besnik/setlist/pull/231)
- **Date:** 2026-12-15

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Implementation, tests, spec and architecture updates | GM | n/a | n/a | n/a | n/a | not measured |
| QA plus structure questions (larger task) | qa-lead | standard | 58,337 | 1:06 | 12 | 0 blocking, 5 should-fix (card left busy after a thrown step, uncaught connect errors, Disconnect not disabling Sync now, a cancelled Sync now sign-in untested, a second e2e test), notes; all should-fix taken, two notes recorded as tech debt |
| **Total** | | | **58,337** | **1:06** | **12** | |

## What drove cost

- One QA run; the GM did the implementation itself (strong-tier session, no Engineering lead run).
