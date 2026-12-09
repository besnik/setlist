# M008 — Import and export

- **Description:** Tasks of M008 (rows for tasks whose PRs used leads). T-064, a change asked before the M008 spec, T-070, T-071, T-073, T-079, T-075, T-076 and the M008 close.
- **PRs:** [#99](https://github.com/besnik/setlist/pull/99) (T-064), [#110](https://github.com/besnik/setlist/pull/110) (T-070), [#113](https://github.com/besnik/setlist/pull/113) (T-071), [#116](https://github.com/besnik/setlist/pull/116) (T-073), [#117](https://github.com/besnik/setlist/pull/117) (T-079), [#118](https://github.com/besnik/setlist/pull/118) (T-075), [#119](https://github.com/besnik/setlist/pull/119) (T-076), M008 close
- **Date:** 2026-11-30

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| T-064 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-064 QA with structure questions | qa-lead | standard | 27,568 | 0:25 | 2 | 0 blocking, 3 other (fixed: two stale lines in the spec index and the prototype reference; accepted: the play bar keeps its `endLabel` argument) |
| T-070 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-070 light QA | qa-lead | standard | 41,938 | 0:45 | 12 | 0 blocking, 2 other (accepted: a non-text argument of `readLibraryFile` is outside its contract; Windows device names such as `CON` are not in the spec); 1 test added |
| T-071 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-071 light QA | qa-lead | standard | 53,920 | 1:29 | 11 | 0 blocking, 3 other (accepted: an A and a D song of the file for one device song with Replace mine, a number skipped past an old name being replaced, an unused `id` on case C); 3 tests added |
| T-073 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-073 QA with structure questions | qa-lead | standard | 54,336 | 0:46 | 7 | 0 blocking, 4 other (tech debt: no fallback when the chooser fires no `cancel`; accepted: a failed reload after the result stays uncaught as before, no e2e of a change in another tab before saving — T-079 covers matching again, the full-storage e2e fails a write in `work`, not at commit) |
| T-079 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-079 QA with structure questions | qa-lead | standard | 37,402 | 0:40 | 7 | 0 blocking, 4 other (done: one dialog template for both looks, an e2e at 320 px; accepted: a file without conflicts still runs the save transaction, T-075 and T-076 to reuse `ui/library-message.js`) |
| T-075 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-075 QA with structure questions | qa-lead | standard | 44,590 | 1:46 | 8 | 0 blocking, 3 other (done: a comment wrapped, `READ_FAILURE` moved to `ui/library-message.js`; accepted: no e2e of a close while the songs are read — timing, not a spec rule) |
| T-076 implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| T-076 QA with structure questions | qa-lead | standard | 35,727 | 3:34 | 8 | 0 blocking, 3 other (done: the T-076 row, a comment on the `isConnected` check, two header comments wrapped); `library-actions.js` to split when it nears ~250 lines |
| M008 close: end-of-milestone architecture check | engineering-lead | strong | 66,700 | 1:40 | 17 | structure holds; 5 stale or missing lines of ARCHITECTURE.md (fixed in the close PR), 0 tech debt, 0 cleanup tasks; notes for T-078 and the M009 spec |
| M008 close: light QA of the compaction | qa-lead | standard | 47,938 | 0:42 | 10 | 0 blocking, 2 other (both accepted, no change needed) |
