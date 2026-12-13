# M103 — Deploy and environments

- **Status:** in progress — spec, ADR and tasks approved with the spec PR [#207](https://github.com/besnik/setlist/pull/207) (2026-12-12); T-129 to T-133 done (2026-12-13), the milestone is ready to close.
- **Spec:** [environments.md](../../product/specs/environments.md) (new); address lines in [app-shell.md](../../product/specs/app-shell.md#start-and-address) and [install-offline.md](../../product/specs/install-offline.md).
- **ADR:** [P-0013 — Previews of branches and prod on Cloudflare Workers](../../product/decisions/P-0013-previews-and-prod-on-cloudflare-workers.md) (accepted 2026-12-13); it replaces points 6 and 7 of [P-0005](../../product/decisions/P-0005-dev-tooling-tests-and-deployment.md).

## Goal

Every change can be tried on a phone before it is merged, in a preview with its own address and so its own stored data, so that trying a change never touches a musician's real songs. The new hosting runs next to GitHub Pages until the CEO switches prod to it. Everything is published from this repository.

## Outline

Agreed in chat (CEO, 2026-12-09). **Reworked in chat on 2026-12-12** (see the analysis; the bullets below are **superseded**, kept for history): Cloudflare Workers instead of Pages, a preview of every branch instead of a shared test app and a manual prod release, a parallel run next to GitHub Pages, and the prod app made findable by search engines. The first outline:

- **Hosting:** Cloudflare Pages, free. Two projects of the app (test and prod), each on its own free `*.pages.dev` address, so they have different origins (the path is not part of an origin: two folders on one `github.io` host would share the same IndexedDB). The landing page is a third project in another repository ([M203](M203-landing-page.md)).
- **Test:** deployed automatically after every merge to `main`. **Prod:** published by a manually started workflow, from a commit that already ran on the test app.
- **CI stays the gate:** the existing `deploy.yml` keeps running the check and all tests first, then uploads the result with `wrangler` (direct upload). The Cloudflare token is a GitHub secret, never in the repository.
- **The test app is visibly a test:** a fixed, undismissable strip with `TEST`, the version and the short commit; another icon colour and theme colour; the manifest name `Setlist TEST` and another manifest `id`; a `[TEST]` title prefix; the strip is smaller or hidden in play mode. One small script writes a `config.js` and swaps the manifest and icons at deploy time; the prod build has none of it, and a unit test checks that.
- **The test app is not indexed:** `robots.txt` and an `X-Robots-Tag: noindex` header (`_headers`). `_headers` also keeps `sw.js` from being cached for long.
- **Paths:** the app moves from `/setlist/app/` to the root of its address, so `manifest.webmanifest`, `sw.js` and the links are checked for absolute paths. The path `/setlist/app/` is also written in `ARCHITECTURE.md`, `tools/serve.js`, `tools/check.js`, two unit tests and six e2e specs: the e2e specs should read the base path from one place (e.g. Playwright's `baseURL` and relative paths), so the move is one edit (M102 architecture check).
- **The old address** (`besnik.github.io/setlist/`) is replaced by one page saying the app has moved. Early users move their data with the M008 backup; the backup reminder of [M101](M101-gig-ready.md) helps.
- **The own domain comes later** — before stage 3 of the publication (the Slovak and Czech community, [inbox](../inbox.md)): `app.` for prod and `staging.` for test. Moving from `pages.dev` to the domain changes the origin, so the early users move their data once more with the backup. A domain costs about 10–15 € a year; buying it is the CEO's decision.

## Analysis (GM, 2026-12-12)

### Rework in chat (CEO, 2026-12-12)

- **Workers, not Pages:** Cloudflare develops static hosting in Workers now and recommends it for new projects; Workers have **Previews** (`wrangler preview`, Wrangler 4.135.0 or later): an isolated copy per branch at its own `workers.dev` address, `X-Robots-Tag: noindex` added by Cloudflare, 100 previews per Worker on the free plan. One Worker `setlist` instead of two Pages projects; its name is per account, not global, so the `pages.dev` name hunt is gone.
- **GitHub keeps the build** (the CEO wants as much as possible in the public repository): GitHub Actions run the tests and upload the finished folder with `wrangler`; Cloudflare's own builds (Workers Builds) are not used.
- **A preview of every pull request** replaces the shared test app after a merge and the manual *Publish to prod*: a change is tried before the merge; after the switch a merge is the release, a bad one is rolled back in Cloudflare's dashboard.
- **Parallel run:** GitHub Pages stays the prod app; every merge also goes to the Worker's production (`setlist.halitestudios.workers.dev`, `noindex` until the switch). The switch is a task of its own (T-133), started by the CEO, best with the own domain.
- **Search engines:** the prod app gets a description and a canonical link (T-132); no `robots.txt` that blocks pages, because a blocked page's `noindex` is never seen.
- **Account checked (2026-12-12, read-only):** `workers.dev` subdomain `halitestudios` (renamed by the CEO from the personal name, for the *Halite Studios* label), no Worker `setlist` yet, no Pages projects.

### Answers to the questions of the first outline

- **Free names:** not a question any more (a Worker's name is per account).
- **Generated files and the service worker:** the outline's `config.js` is dropped. The preview copy edits `index.html`, the manifest and `sw.js` (`VERSION` + commit, so every push updates the preview) in place and puts test icons over the prod icons under the same names (superseded on 2026-12-13: only `index.html` gets the strip `Preview - GitHub PR-<number>` and `sw.js` its `VERSION`, see T-131), so the service worker's file list and the version rule of `check` stay as they are. Only `_headers` is new, and Cloudflare does not serve it.
- **Another manifest `id`:** not needed — the `id` resolves against the origin, so every address is already its own app.
- **Approval for prod:** none; the merge is the decision (the CEO, 2026-12-12).
- **Pull requests from forks:** no preview, and the preview job never runs for them, so they never see the secrets.
- **A custom domain only on a production deployment:** a Worker's custom domain points at its production; previews stay on `workers.dev`.
- **`sw.js` caching:** checked on the first preview (T-130, 2026-12-13): `cache-control: public, max-age=0, must-revalidate` — browsers revalidate it on every check, nothing to set. The production serves static assets the same way.
- **First runs of T-130 to watch** (QA, 2026-12-13): the first preview (**passed** 2026-12-13 on #211: then still named from the branch, `VERSION` with the commit, `X-Robots-Tag: noindex`, `_headers` not served), the first deletion of a preview that never existed (a markdown-only pull request: Wrangler's message for a missing preview is unverified, the job tolerates `not found` / `404` / `10025`).
- **The old address:** not replaced by a *moved* page; the last version stays until the CEO has moved the songbook and turns GitHub Pages off (T-133).
- **Only `main` is published as prod** (QA, 2026-12-12): the Worker deploy job runs only for `refs/heads/main`.
- **Paths:** the app goes to `/` on Cloudflare and in development; relative paths keep it working under `/setlist/app/` on GitHub Pages; the e2e specs resolve their paths against Playwright's `baseURL` (T-129).

## CEO actions before T-130

1. *My Profile* → *API Tokens* → *Create token* → custom: permissions *Account → Workers Scripts → Edit* and *Account → Account Settings → Read* (Wrangler may read the account; added in T-130), only for this account. **Done 2026-12-13** (token *setlist-github-actions*).
2. GitHub → repository *Settings* → *Secrets and variables* → *Actions*: secrets `CLOUDFLARE_API_TOKEN` (the token) and `CLOUDFLARE_ACCOUNT_ID` (from the Cloudflare dashboard). **Done 2026-12-13.**
3. Optional: delete the `hello-world` Worker. **Kept** by the CEO as a reference for learning (2026-12-13).

The Worker `setlist` is created by the first upload of T-130; nothing to create by hand.

## CEO actions for the switch (T-133)

After merging the T-133 pull request: install the app from `https://setlist.halitestudios.workers.dev/` and turn GitHub Pages off (*Settings* → *Pages*). No backup is needed (the CEO has no songs of their own at the old address, 2026-12-13). Buying the own domain stays the CEO's later decision.

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-129 | The app at the root of its address in development and tests: `tools/serve.js` serves `app/` at `/` (no more `/setlist/`), Playwright's `baseURL` is the root and the e2e specs use paths relative to it, so the base path is written only in `playwright.config.js` (`offline.spec.js` serves its own copy at `/` too); the `/setlist/` paths of `storage`, `reset-data`, `setlist-storage`, `song-view`, `smoke` and `offline` specs, `serve.test.js` (its `/setlist/` redirect cases go), `manifest.test.js`, the root-path message and comments of `tools/check.js`, `ARCHITECTURE.md` and the CEO guide follow. `site/` stays (GitHub Pages). No change of the app itself | standard — a mechanical move; where the base path is written is set in the spec | [Addresses](../../product/specs/environments.md#addresses-m103) | done | [#210](https://github.com/besnik/setlist/pull/210) |
| T-130 | Previews and the parallel deploy to Cloudflare Workers: `wrangler.jsonc`; `tools/build.js` (prod = `app/` unchanged, optional `_headers` with `noindex`; preview = the same plus `VERSION` with the commit and `_headers`) with unit tests; a preview job in `ci.yml` for pull requests of this repository after the full run, with the address in the run summary; a workflow that deletes the preview when the pull request closes; preview names `pr-<number>` (only the number: the CEO, 2026-12-13); `deploy.yml` (after the tests, as today) also deploys the Worker's production (`noindex`) from `main` only, GitHub Pages stays; `ARCHITECTURE.md` and the CEO guide (preview link, rollback). Needs the CEO actions above | hard — a new tool, workflows that hold a secret in pull request runs | [Addresses](../../product/specs/environments.md#addresses-m103), [Previews](../../product/specs/environments.md#previews-m103), [Publishing prod](../../product/specs/environments.md#publishing-prod-m103), [Search engines](../../product/specs/environments.md#search-engines-m103) | done | [#211](https://github.com/besnik/setlist/pull/211) |
| T-131 | The strip of a preview, added by `tools/build.js preview --pr <number>`: `Preview - GitHub PR-<number>` in white on red, 44 px high, as the first line of `index.html`, scrolling away with the page, a link to the pull request on GitHub; the preview job passes the number; unit tests that the preview has the strip and the prod copy none. No other marks (title, name, icons, colours stay as in prod: the CEO, 2026-12-13) | standard — the look is set in the spec; it edits a file the service worker caches, so light QA | [A preview is marked](../../product/specs/environments.md#a-preview-is-marked-m103) | done | [#212](https://github.com/besnik/setlist/pull/212) |
| T-132 | The prod app for search engines: `<meta name="description">` and `<link rel="canonical">` to `https://besnik.github.io/setlist/app/` in `app/index.html`, a new `VERSION` | standard — two tags, rules set in the spec | [Search engines](../../product/specs/environments.md#search-engines-m103) | done | [#213](https://github.com/besnik/setlist/pull/213) |
| T-133 | The switch (CEO 2026-12-13: now, on `setlist.halitestudios.workers.dev`, no own domain yet; no backup needed, no own songs at the old address): the Worker's production becomes prod — its `noindex` goes, the canonical link names the new address; the GitHub Pages deploy and `site/` removed; README, `ARCHITECTURE.md`, the CEO guide, the address lines of `app-shell.md` and `install-offline.md` and the inbox line on the domain updated | standard — the steps are set in the spec; deployment, so light QA | [The switch](../../product/specs/environments.md#the-switch-m103-done-on-2026-12-13) | done | [#214](https://github.com/besnik/setlist/pull/214) |
| T-134 | The app version on the Songs screen again, next to the About screen (CEO, 2026-12-13: the CEO deploys new versions often during development and wants to see the running one at once): a small muted, centered line `Version <version>` below the song list, shown once the service worker has answered and hidden while the version is unknown (as before T-125: `versionLine` in `ui/views/songs-view.js`, `setVersion` in the Songs screen, `main.js` passes the version). The About screen stays as it is; the version bump, the e2e tests that expected no version on the Songs screen and a check that both places show the same version follow | standard — restores a known, removed piece of the UI; set in the spec | [Updates](../../product/specs/install-offline.md#updates), [Version](../../product/specs/install-offline.md#version), [About and feedback](../../product/specs/settings.md#about-and-feedback-m101) | approved | [#215](https://github.com/besnik/setlist/pull/215) |
