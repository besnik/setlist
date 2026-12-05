# T-090 — Reset data

- **Description:** Reset data… in the Data section of the Settings screen: after a question, deletes every song and setlist (damaged records too) and saves the sample songs and the sample setlist again in one transaction; forgets play mode's places, keeps the font size, then shows the Songs screen; a message when storage is full or refused.
- **PR:** [#139](https://github.com/besnik/setlist/pull/139)
- **Date:** 2026-12-05

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| QA (larger task in a risky area: stored data; structure questions) | qa-lead | standard | 103,013 | 0:48 | 11 | 0 blocking, 4 other (1 applied: an e2e of Back with the question open) |
| **Total** | | | **103,013** | **0:48** | **11** | |

## What drove cost

- Little in the implementation: the spec named every file and the order of the flow. The spec's "fake IndexedDB technique in testing.md" does not exist, so `resetLibrary` is tested in the browser as `storage.spec.js` does; the spec note was corrected.
- The QA lead started from scratch (repository docs, spec, diff), which made most of its tokens.
