# M12 — Lean and fast tests

- **Status:** approved — the e2e test audit and its open questions Q1–Q7 approved by the CEO in chat (2026-12-07), with PR [#175](https://github.com/besnik/setlist/pull/175); T-116 added by the CEO in chat (2026-12-07).
- **Plan:** [E2e test audit](../e2e-test-audit.md) — the decision for every e2e test is the checklist of T-108–T-115. **Rule:** [Which kind of test](../../harness/testing.md#which-kind-of-test).

## Goal

A test suite that follows the golden principle *A lean test base*: one e2e test per user flow, variants of logic in unit tests — and a CI that answers a pull request fast. About 405 e2e tests become about 105, and `npm test` in CI goes from about 6 minutes to well under 3.

## Try it

Open a pull request that changes code: CI finishes in a few minutes, with Chromium and WebKit side by side. `npm run test:e2e` locally runs about 105 tests instead of 405.

## Scope

- Spell out the test principle (Q6), then move logic out of the UI where the audit asks for it (where a screen closes to, the song after a delete in play mode, what a share error leads to), add one layout sweep, and merge, move to unit or delete the e2e tests by the audit's tables, area by area.
- Faster CI: parallel browser jobs, the Playwright Docker image, cancel of outdated runs, and the flaky AI prompt test fixed.
- No change of app behavior; specs stay as they are.

## Key decisions

- The CEO approved the audit's criteria and all recommendations Q1–Q7 (2026-12-07): one layout sweep; failure paths once per mechanism; one function for where a screen closes to; all three variants of the T-048 bug test stay; manifest checks as a Node unit test; the principle spelled out in testing.md; WebKit on all e2e tests.
- An e2e test is removed only in the PR that lands its replacement (a host step, a unit test or the sweep).

## Tasks

Each task in its own session and PR. T-107–T-115 were first added to [improvements.md](../improvements.md) with the audit and moved here (CEO, 2026-12-07). Order: T-107, then T-108 and T-109 (they touch many test files), then T-116 (moved before T-110 by the CEO, 2026-12-07: a faster CI helps every later task), then T-110–T-115 in any order.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-107 | Spell out the test principle in `docs/harness/testing.md` (Q6 of the e2e test audit): which tests stay e2e besides a happy path, one e2e per shared mechanism, one layout sweep, `test.step` for merged checks; harness-only, `ceo-guide.md` if needed ([audit](../e2e-test-audit.md)) | standard — text only, decided in Q6 | [Which kind of test](../../harness/testing.md#which-kind-of-test) | done | [#176](https://github.com/besnik/setlist/pull/176) |
| T-108 | Where a screen closes to (Q3 of the e2e test audit): one pure function in `ui/routes.js` for where × and Escape lead and which screen a missing record shows, called by 9 screens, with a table-driven unit test; remove the direct-address and unknown-record e2e tests. No change of behavior ([audit](../e2e-test-audit.md)) | hard — refactoring of a shared contract | [Which kind of test](../../harness/testing.md#which-kind-of-test) | done | [#177](https://github.com/besnik/setlist/pull/177) |
| T-109 | Layout sweep (Q1 of the e2e test audit): new `tests/app/e2e/layout.spec.js` (every screen at 320 px, a wide screen); remove the 22 per-screen 320 px tests and the exact-pixel tests ([audit](../e2e-test-audit.md)). The sweep found a bug, fixed in the same PR: T-117 | hard — a new shared test across all screens, WebKit-sensitive pixels | [Which kind of test](../../harness/testing.md#which-kind-of-test) | done | [#178](https://github.com/besnik/setlist/pull/178) |
| T-110 | E2e audit, songs: `add-song`, `edit-song`, `delete-song`, `song-view`, `songs`, `unsaved-changes`, `song-video`, `smoke` by the audit's tables; the "nothing changed" unit case ([audit](../e2e-test-audit.md)) | standard — merges and deletions by the audit | [Which kind of test](../../harness/testing.md#which-kind-of-test) | done | [#180](https://github.com/besnik/setlist/pull/180) |
| T-111 | E2e audit, setlists: `setlist`, `setlists`, `edit-setlist`, `song-picker`, `add-to-setlist` by the audit's tables; the "nothing changed" unit case; the queue case belongs to T-112's file ([audit](../e2e-test-audit.md)) | standard — merges and deletions by the audit | [Which kind of test](../../harness/testing.md#which-kind-of-test) | done | [#181](https://github.com/besnik/setlist/pull/181) |
| T-112 | E2e audit, play mode: `play-setlist`, `play-edit` (a pure function for the song shown after a delete), `play-swipe`, `continue`, `wake-lock`, `logging`, `video-play-mode`; the play bar unit test ([audit](../e2e-test-audit.md)) | hard — moves logic out of `play-screen.js` | [Which kind of test](../../harness/testing.md#which-kind-of-test) | done | [#183](https://github.com/besnik/setlist/pull/183) |
| T-113 | E2e audit, import and export: `import`, `import-conflicts`, `backup`, `export-songs`, `export-setlists`, `export-song-setlist`; the share-error decision out of `ui/files.js` with a unit test ([audit](../e2e-test-audit.md)) | hard — stored data and a refactoring of `files.js` | [Which kind of test](../../harness/testing.md#which-kind-of-test) | done | [#184](https://github.com/besnik/setlist/pull/184) |
| T-114 | E2e audit, song display: `chord-notation`, `chord-notation-setting`, `german-spelled-names`, `chordpro-sheet`, `columns`, `transpose`, `unreadable-chords`, `font-size`, `slovak-songs`, `video-block` by the audit's tables ([audit](../e2e-test-audit.md)) | standard — the unit tests mostly exist | [Which kind of test](../../harness/testing.md#which-kind-of-test) | done | [#185](https://github.com/besnik/setlist/pull/185) |
| T-115 | E2e audit, shell and settings: `app-shell`, `install` (→ new `tests/app/unit/manifest.test.js`), `csp`, `settings`, `reset-data`, `ai-prompt`, `paste-from-clipboard`, `song-autofill` by the audit's tables ([audit](../e2e-test-audit.md)) | standard — security files only lose a duplicate; light QA | [Which kind of test](../../harness/testing.md#which-kind-of-test) | done | [#186](https://github.com/besnik/setlist/pull/186) |
| T-116 | Faster CI by the trial in the closed PR [#173](https://github.com/besnik/setlist/pull/173) (branch `chore/trial-faster-ci`): the e2e tests in two parallel jobs (Chromium, WebKit), 4 workers each, in the Playwright Docker image (no browser install), and `concurrency` with `cancel-in-progress` for pull requests (never for the deploy, which calls the CI workflow). The image version is not hardcoded: a small first job reads the `@playwright/test` version from `package.json` and passes it on. Fix the flaky `ai-prompt.spec.js` "Copy to clipboard copies the prompt and reads Copied for 2 seconds", which failed on WebKit with 4 workers in 2 of 3 runs (find the cause; no retries, no skip). ADR P-0005 and ARCHITECTURE.md updated if the CI description changes | hard — CI and deployment (risky area), a flaky test with an unknown cause; light QA | [ADR P-0005](../../product/decisions/P-0005-dev-tooling-tests-and-deployment.md) | done | [#179](https://github.com/besnik/setlist/pull/179) |

## Out of scope

- New tests for rules without a test (they follow the principle as usual, outside this milestone).
- Changes of app behavior.
