# M103 — Deploy and environments

- **Status:** done — spec, ADR and tasks approved with the spec PR [#207](https://github.com/besnik/setlist/pull/207) (2026-12-12); T-129–T-134 done (2026-12-13).
- **Spec:** [environments.md](../../product/specs/environments.md); address lines in [app-shell.md](../../product/specs/app-shell.md#start-and-address) and [install-offline.md](../../product/specs/install-offline.md).
- **ADR:** [P-0013 — Previews of branches and prod on Cloudflare Workers](../../product/decisions/P-0013-previews-and-prod-on-cloudflare-workers.md) (accepted 2026-12-13); it replaces points 6 and 7 of [P-0005](../../product/decisions/P-0005-dev-tooling-tests-and-deployment.md).

## Goal

Every change can be tried on a phone before it is merged, in a preview with its own address and so its own stored data, so that trying a change never touches a musician's real songs. Everything is published from this repository.

## Try it

- **Preview:** open a pull request that changes the app; when its CI run passes, the run's summary links `https://pr-<number>-setlist.halitestudios.workers.dev/`. Every screen starts with the red strip `Preview - GitHub PR-<number>`; More → *About* shows the version with the commit. Closing the pull request deletes the preview.
- **Prod:** `https://setlist.halitestudios.workers.dev/` — every merge to `main` that passes the tests is published there; the version is shown below the song list and on the About screen.

## Scope

- One Cloudflare Worker `setlist` (static assets, no code) with a preview per pull request and its production; GitHub Actions run the tests and upload with `wrangler`.
- The app at the root of its address, also in development and the e2e tests.
- Prod switched from GitHub Pages to the Worker (no own domain yet); the prod app findable by search engines, previews not.
- The app version on the Songs screen again (T-134, added during the milestone).

## Key decisions

- Cloudflare Workers instead of the first outline's two Pages projects (test and prod), a preview of every pull request instead of a shared test app and a manual *Publish to prod* (CEO, 2026-12-12) — recorded in ADR P-0013.
- GitHub keeps the build; Cloudflare's own builds are not used (CEO, 2026-12-12).
- No approval step for prod: the merge is the decision (CEO, 2026-12-12).
- `workers.dev` subdomain `halitestudios`, for the *Halite Studios* label of the owner's hobby apps (CEO, 2026-12-12).
- Preview names from the pull request's number only, never the branch name (CEO, 2026-12-13).
- A preview is marked by its strip alone; title, name, icons and colours stay as in prod (CEO, 2026-12-13).
- The switch at once, without an own domain and without a backup (no songs of the CEO's own at the old address); no *moved* page at the old address (CEO, 2026-12-13). The domain stays a later decision ([inbox](../inbox.md)).
- Cloudflare token *setlist-github-actions* with *Workers Scripts → Edit* and *Account Settings → Read*; secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` set by the CEO (2026-12-13). The `hello-world` Worker is kept as a learning reference (CEO, 2026-12-13).
- Checked after the first runs (2026-12-13): the deployed `sw.js` is served with `max-age=0, must-revalidate` (nothing to set); the first preview had `X-Robots-Tag: noindex` and did not serve `_headers`; deleting a preview that never existed (the docs-only #215) passes.

## CEO action left

Turn GitHub Pages off (*Settings* → *Pages*): at the close (2026-12-13) `https://besnik.github.io/setlist/app/` still served the last version published there. Until then it is a stale copy that no merge updates.

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-129 | The app at the root of its address in development and tests: the dev server serves `app/` at `/`, and the e2e specs use paths relative to Playwright's `baseURL`, so the base path is written in one place. No change of the app itself; the existing unit and e2e tests were moved over | standard | [Addresses](../../product/specs/environments.md#addresses-m103) | done | [#210](https://github.com/besnik/setlist/pull/210) |
| T-130 | Previews and the Worker's production: `wrangler.jsonc`, `tools/build.js` (prod = `app/` unchanged; preview = `VERSION` with the commit and `_headers` with `noindex`) with unit tests, a preview job in `ci.yml` for pull requests of this repository, `preview-delete.yml`, and `deploy.yml` publishing `main` to the Worker. Checked on the first real preview | hard | [Previews](../../product/specs/environments.md#previews-m103), [Publishing prod](../../product/specs/environments.md#publishing-prod-m103) | done | [#211](https://github.com/besnik/setlist/pull/211) |
| T-131 | The strip `Preview - GitHub PR-<number>` at the top of every preview, a static link to the pull request added by the build; unit tests that the preview has it and prod none. The other preview marks dropped from the spec (CEO) | standard | [A preview is marked](../../product/specs/environments.md#a-preview-is-marked-m103) | done | [#212](https://github.com/besnik/setlist/pull/212) |
| T-132 | `<meta name="description">` and `<link rel="canonical">` in `app/index.html`, checked by a unit test | standard | [Search engines](../../product/specs/environments.md#search-engines-m103) | done | [#213](https://github.com/besnik/setlist/pull/213) |
| T-133 | The switch: the Worker's production is prod (canonical link to it, no `noindex`); the GitHub Pages deploy and `site/` removed; README, `ARCHITECTURE.md`, the CEO guide and the address lines of the specs updated | standard | [Publishing prod](../../product/specs/environments.md#publishing-prod-m103) | done | [#214](https://github.com/besnik/setlist/pull/214) |
| T-134 | The app version again as a small muted line below the song list (CEO: new versions are deployed often during development), hidden while the version is unknown; e2e tests that both places show the same version | standard | [Updates](../../product/specs/install-offline.md#updates), [About and feedback](../../product/specs/settings.md#about-and-feedback-m101) | done | [#216](https://github.com/besnik/setlist/pull/216) |

## End-of-milestone architecture check

Engineering lead, 2026-12-13: the structure holds — `tools/build.js` has one job, the app knows nothing of environments (the strip is a static edit by the build), T-134 follows the layers; 0 new e2e tests (2 unit test files added, 1 removed). Cheap fixes in the close PR: stale GitHub Pages wording in `tools/check.js`, `manifest.test.js` and `ARCHITECTURE.md`, two `preview` blocks of `tools/build.js` merged; notes of the spec moved to `ci.yml` and `ARCHITECTURE.md`. For M104: cleanup T-135 (long paragraphs of `ARCHITECTURE.md`, a tech-debt row) and two analysis questions (where connectors live; sign-in on previews). To watch: `data/database.js` (~300 lines) with the M104 data model.
