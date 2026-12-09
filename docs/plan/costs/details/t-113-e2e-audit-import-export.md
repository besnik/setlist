# T-113 — E2e audit, import and export

- **Description:** The e2e audit (M012) applied to `import`, `import-conflicts`, `backup`, `export-songs`, `export-setlists` and `export-song-setlist`: the six files go from 65 tests to 11. What a failed share menu leads to moves out of `sendFile` into `afterShareError` (`ui/files.js`), unit-tested in the new `files.test.js`; an empty setlist in a file and a plan made again after a change in another tab are unit cases.
- **PR:** [#184](https://github.com/besnik/setlist/pull/184)
- **Date:** 2026-12-07

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Code, tests | GM | n/a | n/a | n/a | n/a | not measured; no Engineering lead (strong-tier session); 0 CEO stops |
| QA (light, test change) | qa-lead | standard | 30,330 | 0:20 | 5 | ready, 0 blocking; 1 note (poll the layout after the resize to 320 px, for WebKit) fixed |
| **Total** | | | **30,330** | **0:20** | **5** | |
