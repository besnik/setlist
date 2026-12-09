# M012 — Lean and fast tests

- **Status:** done — the e2e test audit and its open questions Q1–Q7 approved by the CEO in chat (2026-12-07), with PR [#175](https://github.com/besnik/setlist/pull/175); T-116 added by the CEO in chat (2026-12-07); all tasks done the same day.
- **Rule:** [Which kind of test](../../harness/testing.md#which-kind-of-test). The audit (a decision for each of the 405 old e2e tests) is in PR [#175](https://github.com/besnik/setlist/pull/175) and the git history.

## Goal

A test suite that follows the golden principle *A lean test base*: one e2e test per user flow, variants of logic in unit tests — and a CI that answers a pull request fast.

## Result

- E2e tests: **405 in 49 files → 106 in 47 files** (Chromium list).
- CI of a pull request: **~6 min → ~2–2.5 min** (Chromium and WebKit in parallel jobs).

## Try it

Open a pull request that changes code: CI finishes in a few minutes, with Chromium and WebKit side by side. `npm run test:e2e` locally runs about 105 tests instead of 405.

## Scope

- Spell out the test principle, move logic out of the UI where the audit asked for it, add one layout sweep, and merge, move to unit or delete the e2e tests area by area.
- Faster CI ([ADR P-0005](../../product/decisions/P-0005-dev-tooling-tests-and-deployment.md), item 5; [ARCHITECTURE.md](../../../ARCHITECTURE.md)).
- No change of app behavior; specs unchanged.

## Key decisions

- The CEO approved the audit's criteria and all recommendations Q1–Q7 (2026-12-07): one layout sweep; failure paths once per mechanism; one function for where a screen closes to; all three variants of the T-048 bug test stay; manifest checks as a Node unit test; the principle spelled out in testing.md; WebKit on all e2e tests.
- Kept on purpose, because they once caught a bug: the add-song help dialog test (Safari focus, [#66](https://github.com/besnik/setlist/pull/66)), the two conflict dialog tests (WebKit scroll, [#117](https://github.com/besnik/setlist/pull/117)), the tab-close and Back-with-help tests of `unsaved-changes` ([#70](https://github.com/besnik/setlist/pull/70)) and the three late-close-event tests (T-048).
- Risks accepted with the audit (CEO, 2026-12-07): a screen that forgets to catch a failed save, an Escape broken on one screen, a lost focus move and exact design pixels are no longer caught by an e2e test of every screen.
- An e2e test was removed only in the PR that landed its replacement (a host step, a unit test or the sweep).

## Tasks

One PR each; every area PR ran the whole suite on Chromium (WebKit in CI) and got a light QA run against the audit. Fixes found on the way: T-117, T-118 in [improvements.md](../improvements.md).

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-107 | The test principle spelled out in `testing.md`: what stays e2e besides a happy path, one e2e per shared mechanism, one layout sweep, `test.step` for merged checks. Harness-only | standard | [Which kind of test](../../harness/testing.md#which-kind-of-test) | done | [#176](https://github.com/besnik/setlist/pull/176) |
| T-108 | Where × and Escape lead and which screen a missing record shows: one pure function in `ui/routes.js`, called by 9 screens, with a table-driven unit test; 18 e2e tests removed. No change of behavior | hard | [Which kind of test](../../harness/testing.md#which-kind-of-test) | done | [#177](https://github.com/besnik/setlist/pull/177) |
| T-109 | Layout sweep `tests/app/e2e/layout.spec.js` (every screen at 320 px, a wide screen) replaced 26 per-screen size and exact-pixel tests. It found the Export setlists bar bug, fixed in the same PR (T-117) | hard | [Which kind of test](../../harness/testing.md#which-kind-of-test) | done | [#178](https://github.com/besnik/setlist/pull/178) |
| T-110 | Song tests (8 files) by the audit, about 45 tests fewer; the "nothing changed" rule moved to `domain/song-fields.js` with a unit case | standard | [Which kind of test](../../harness/testing.md#which-kind-of-test) | done | [#180](https://github.com/besnik/setlist/pull/180) |
| T-111 | Setlist tests (5 files) merged into host tests; the "nothing changed" unit case | standard | [Which kind of test](../../harness/testing.md#which-kind-of-test) | done | [#181](https://github.com/besnik/setlist/pull/181) |
| T-112 | Play mode tests: 7 files from 44 tests to 9; the song shown after a delete and the play bar buttons became pure functions with unit tests | hard | [Which kind of test](../../harness/testing.md#which-kind-of-test) | done | [#183](https://github.com/besnik/setlist/pull/183) |
| T-113 | Import and export tests: 6 files from 65 tests to 11; the share-error decision moved out of `ui/files.js` into a pure function with a unit test | hard | [Which kind of test](../../harness/testing.md#which-kind-of-test) | done | [#184](https://github.com/besnik/setlist/pull/184) |
| T-114 | Song display tests: 10 files from 61 tests to 12 (in 8 files); the unit tests mostly existed | standard | [Which kind of test](../../harness/testing.md#which-kind-of-test) | done | [#185](https://github.com/besnik/setlist/pull/185) |
| T-115 | Shell and settings tests: 8 files from 55 tests to 18; the manifest checks became the Node unit test `tests/app/unit/manifest.test.js`. Light QA | standard | [Which kind of test](../../harness/testing.md#which-kind-of-test) | done | [#186](https://github.com/besnik/setlist/pull/186) |
| T-116 | Faster CI: a check job reads the Playwright version from `package.json`, then Chromium and WebKit run in parallel jobs (4 workers) in the Playwright Docker image; outdated pull request runs are cancelled, the deploy never. The flaky AI prompt Copy test was fixed (the fake clock now paused before the click; no retries). Moved before T-110 by the CEO. Light QA | hard | [ADR P-0005](../../product/decisions/P-0005-dev-tooling-tests-and-deployment.md) | done | [#179](https://github.com/besnik/setlist/pull/179) |

## Architecture review

Engineering lead, 2026-12-07: the structure holds; ARCHITECTURE.md and ADR P-0005 describe the new CI correctly. Five stale lines of `ARCHITECTURE.md` (the pure functions T-108, T-110, T-112 and T-113 added) fixed in the close PR. New tech debt: 14 e2e files keep their own IndexedDB helper instead of `tests/app/stored.js` — a cleanup task proposed to the CEO. To watch: `ui/routes.js` and its closing bullet in `ARCHITECTURE.md` grow with every new screen.
