# M103 — Deploy and environments

- **Status:** not started — spec, ADR and tasks proposed in the spec PR (2026-12-12); merging it approves them.
- **Spec:** [environments.md](../../product/specs/environments.md) (new); address lines in [app-shell.md](../../product/specs/app-shell.md#start-and-address) and [install-offline.md](../../product/specs/install-offline.md).
- **ADR:** [P-0013 — A test app and a prod app on Cloudflare Pages](../../product/decisions/P-0013-test-and-prod-on-cloudflare-pages.md) (proposed); it replaces points 6 and 7 of [P-0005](../../product/decisions/P-0005-dev-tooling-tests-and-deployment.md).

## Goal

The app is published from two separate places, a **test** app and a **prod** app, each with its own address and so its own stored data, so that trying a change never touches a musician's real songs. Both come from this repository.

## Outline

Agreed in chat (CEO, 2026-12-09):

- **Hosting:** Cloudflare Pages, free. Two projects of the app (test and prod), each on its own free `*.pages.dev` address, so they have different origins (the path is not part of an origin: two folders on one `github.io` host would share the same IndexedDB). The landing page is a third project in another repository ([M203](M203-landing-page.md)).
- **Test:** deployed automatically after every merge to `main`. **Prod:** published by a manually started workflow, from a commit that already ran on the test app.
- **CI stays the gate:** the existing `deploy.yml` keeps running the check and all tests first, then uploads the result with `wrangler` (direct upload). The Cloudflare token is a GitHub secret, never in the repository.
- **The test app is visibly a test:** a fixed, undismissable strip with `TEST`, the version and the short commit; another icon colour and theme colour; the manifest name `Setlist TEST` and another manifest `id`; a `[TEST]` title prefix; the strip is smaller or hidden in play mode. One small script writes a `config.js` and swaps the manifest and icons at deploy time; the prod build has none of it, and a unit test checks that.
- **The test app is not indexed:** `robots.txt` and an `X-Robots-Tag: noindex` header (`_headers`). `_headers` also keeps `sw.js` from being cached for long.
- **Paths:** the app moves from `/setlist/app/` to the root of its address, so `manifest.webmanifest`, `sw.js` and the links are checked for absolute paths. The path `/setlist/app/` is also written in `ARCHITECTURE.md`, `tools/serve.js`, `tools/check.js`, two unit tests and six e2e specs: the e2e specs should read the base path from one place (e.g. Playwright's `baseURL` and relative paths), so the move is one edit (M102 architecture check).
- **The old address** (`besnik.github.io/setlist/`) is replaced by one page saying the app has moved. Early users move their data with the M008 backup; the backup reminder of [M101](M101-gig-ready.md) helps.
- **The own domain comes later** — before stage 3 of the publication (the Slovak and Czech community, [inbox](../inbox.md)): `app.` for prod and `staging.` for test. Moving from `pages.dev` to the domain changes the origin, so the early users move their data once more with the backup. A domain costs about 10–15 € a year; buying it is the CEO's decision.

## Analysis (GM, 2026-12-12)

Answers to the questions of the outline:

- **Free names:** `pages.dev` names are global. Taken: `setlist`, `setlist-app`, `setlistapp`. Free on 2026-12-12: `setlist-gig`, `setlist-gig-test`, `setlistgig`, `gig-setlist`, `setlist-songbook`, `setlist-test`. Recommended: `setlist-gig` (prod) and `setlist-gig-test` (test) — the CEO decides ([spec](../../product/specs/environments.md#open-questions)).
- **Generated files and the service worker:** the outline's `config.js` is dropped. The test copy edits `index.html` and the manifest in place and puts test icons over the prod icons under the same names, so the service worker's file list and the version rule of `check` stay as they are; the edited files are cached like the originals. Only `_headers` is new, and Cloudflare does not serve it.
- **Another manifest `id` for test:** not needed — the `id` resolves against the origin, so the two apps are already two identities.
- **Approval for prod:** none, the manual start is the decision; the workflow refuses a commit that did not run on test (recommended, the CEO decides).
- **Pull requests from forks:** no change needed — the deploy workflows never run for a pull request, and `ci.yml` uses no secret.
- **A custom domain only on a production deployment:** every upload uses `--branch=main`, so it is the project's production deployment; each app being its own project lets both get a domain later.
- **`sw.js` caching:** Cloudflare's default (`max-age=0, must-revalidate`) is enough; no `_headers` rule (T-130 checks it once on the deployed app).
- **The old address:** not replaced by a *moved* page, which would hide the songs stored there before they are backed up; the last version stays until the CEO turns GitHub Pages off (recommended, the CEO decides).
- **Only `main` is published** (QA, 2026-12-12): a manual start of the deploy from another branch publishes nothing, and *Publish to prod* accepts only a deploy from `main`.
- **Paths:** the app goes to `/` and the e2e specs resolve their paths against Playwright's `baseURL`, so the base path is written in one place (T-129).

## CEO actions before T-130

1. Create a free Cloudflare account (if there is none).
2. *Workers & Pages* → *Create* → *Pages* → *Upload assets* (direct upload): two projects with the chosen names (recommended `setlist-gig` and `setlist-gig-test`). Uploading any small file once is enough; T-130 replaces it.
3. *My Profile* → *API Tokens* → *Create token* → custom: permission *Account → Cloudflare Pages → Edit*, only for this account.
4. GitHub → repository *Settings* → *Secrets and variables* → *Actions*: secrets `CLOUDFLARE_API_TOKEN` (the token) and `CLOUDFLARE_ACCOUNT_ID` (from the Cloudflare dashboard's right column).

After T-130 is merged and *Publish to prod* has run once: back up the songbook at the old address, restore it in the prod app, install the prod app, then turn GitHub Pages off (*Settings* → *Pages*).

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-129 | The app at the root of its address in development and tests: `tools/serve.js` serves `app/` at `/` (no more `/setlist/`), Playwright's `baseURL` is the root and the e2e specs use paths relative to it, so the base path is written only in `playwright.config.js` (`offline.spec.js` serves its own copy at `/` too); the `/setlist/` paths of `storage`, `reset-data`, `setlist-storage`, `song-view`, `smoke` and `offline` specs, `serve.test.js` (its `/setlist/` redirect cases go), `manifest.test.js`, the root-path message and comments of `tools/check.js`, `ARCHITECTURE.md` and the CEO guide follow. No change of the app itself | standard — a mechanical move; where the base path is written is set in the spec | [Two apps](../../product/specs/environments.md#two-apps-m103) | proposed | |
| T-130 | Deploy to Cloudflare Pages: `tools/build.js` (prod = `app/` unchanged, test = the same plus `_headers` with `noindex`) with unit tests; `deploy.yml` uploads the test copy after CI; the deploy runs only from `main`; a new `publish-prod.yml` publishes a commit whose deploy from `main` succeeded; the first upload shows as *Production* in each project; the GitHub Pages deploy and `site/` removed; `ARCHITECTURE.md`, the CEO guide, the README link and the address lines of the specs updated. Needs the CEO actions above | hard — a new tool, the deploy workflows and a secret | [Two apps](../../product/specs/environments.md#two-apps-m103), [Publishing](../../product/specs/environments.md#publishing-m103), [The old address](../../product/specs/environments.md#the-old-address-m103) | proposed | |
| T-131 | The marks of the test app, added by `tools/build.js test`: the strip with `TEST`, version and commit (smaller in play mode), the `[TEST] Setlist` title, the name `Setlist TEST`, the test colour for the browser bar and the icons (`deploy/test/icons/`); a new `VERSION` so installed test apps take the marks; unit tests that the prod copy has none of it — prototype first (2–3 variants of the strip) | hard — an open design choice, and it edits files the service worker caches | [The test app is marked](../../product/specs/environments.md#the-test-app-is-marked-m103) | proposed | |
