# Previews and prod

- **Status:** draft

<!-- Where the app is published, how a change is tried before it is merged, and how a preview differs from prod (M103).
     Start, address and title of the app: app-shell.md. Install, offline and updates: install-offline.md. -->

## Purpose

Every change can be tried on a phone **before it is merged**, in a **preview**: a copy of the app at an address of its own, so with its own songs. The **prod** app holds the musician's real songbook and changes only by a merge to `main`. A preview is impossible to mistake for prod. The new hosting runs **next to GitHub Pages** until the CEO switches prod over to it. Decision: [ADR P-0013](../decisions/P-0013-previews-and-prod-on-cloudflare-workers.md).

## Behavior

### Addresses *(M103)*

- Rule: until the switch, the prod app stays at `https://besnik.github.io/setlist/app/` ([app-shell.md](app-shell.md#start-and-address)).
- Rule: the same app is also published at `https://setlist.halitestudios.workers.dev/` — the root of the address, not a folder. It is the future prod app; until the switch it is not the official address (see [Search engines](#search-engines-m103)).
- Rule: the preview of a branch opens at its own `workers.dev` address made from the branch's name, e.g. `https://pr-212-fix-sort-order-setlist.halitestudios.workers.dev/` for pull request #212 from `fix/sort-order` (the form is Cloudflare's: `<preview name>-<worker>.<subdomain>.workers.dev`, confirmed in T-130). The address stays the same for every new push to the branch.
- Rule: every address is a separate app on the device. Given songs, setlists or settings saved in one, then no other sees them; each has its own offline copy and, when installed, its own icon on the home screen.
- Rule: every app follows [Install and offline](install-offline.md) — install, offline use and updates work the same at each address.
- Rule: the prod app is exactly the app in the repository at the merged commit: nothing is added or changed on the way, and it shows none of the preview marks below.

### Previews *(M103)*

- Rule: given a pull request from a branch of this repository, when its full CI run passes (the check and all tests), then the pull request's code is published as the preview of its branch, and the run's summary links the preview address.
- Rule: given a new push to the pull request, when its run passes, then the same address shows the new code — an installed preview or an open tab takes it as an update by the rules of [Updates](install-offline.md#updates), also when the app version did not change since the previous push.
- Rule: given the check or a test fails, then the preview is not updated.
- Rule: given a pull request that changes only markdown files, then there is no preview (nothing to try).
- Rule: given the pull request is closed (merged or not), then its preview is deleted, and its address no longer opens the app.
- Rule: a pull request from a fork gets no preview, and its run never sees the Cloudflare secrets.
- Rule: a preview starts with the sample songs, like a first visit; songs are brought in by import or restore of a backup ([import-export.md](import-export.md)).

### Publishing prod *(M103)*

- Rule: given a change is merged to `main`, when the check and all tests pass, then the deploy workflow publishes it to GitHub Pages and to `setlist.halitestudios.workers.dev` (as an update, by the rules of [Updates](install-offline.md#updates)).
- Rule: given the check or a test fails after a merge, then nothing is published.
- Rule: only `main` is published as prod: a manual start of the deploy from another branch publishes nothing.
- Rule: given a bad release, the CEO rolls the Worker back to its previous version in Cloudflare's dashboard (*Deployments*) or with `wrangler rollback`, with no new commit. During the parallel run GitHub Pages is fixed by a new merge (a revert) as today.

### Search engines *(M103)*

- Rule: the prod app can be found by search engines: no `robots.txt` rule and no `noindex` keeps it out.
- Rule: `index.html` says what the app is in a `<meta name="description">` and names its official address in a `<link rel="canonical">` — `https://besnik.github.io/setlist/app/` until the switch.
- Rule: until the switch, every file of `setlist.halitestudios.workers.dev` is served with `X-Robots-Tag: noindex`, so the same app is not listed twice.
- Rule: every file of a preview is served with `X-Robots-Tag: noindex` (Cloudflare adds it to `workers.dev` previews; the build adds it too, so a custom domain for previews later does not change that).
- Rule: no address has a `robots.txt` that forbids pages: a crawler that may not fetch a page never sees its `noindex`.

### A preview is marked *(M103)*

- Rule: every screen of a preview shows a strip with the word `TEST`, the app version and the first 7 characters of the branch's commit, e.g. `TEST · 2026.12.12.3 · fd0240d`.
- Rule: the strip cannot be closed, and it covers no control and no text of the screen — on every screen size, portrait and landscape.
- Rule: in play mode the strip is smaller or reduced to a mark, so the song keeps its space, with no change of the app's code: CSS of the strip that reacts to the play screen being shown (`:has()` on its `.play-bar`, supported by Safari, Chrome and Firefox) (the look is chosen in [T-131](../../plan/milestones/M103-deploy-and-environments.md#tasks); see [UX](#ux-and-visual-design)).
- Rule: the strip shows the version and the commit of the app in use: an installed preview that has not taken an update yet still shows its own.
- Rule: the browser tab and the page title of a preview read `[TEST] Setlist`.
- Rule: an installed preview is named `Setlist TEST` (also on the iPhone home screen) and has the Setlist icon in the test colour, so it differs from prod on the home screen and in the app switcher.
- Rule: the browser's own bar (theme colour) of a preview has the test colour, in light and in dark.

### The switch *(M103, when the CEO decides)*

- Rule: after the switch, the prod app is the Worker's production — `setlist.halitestudios.workers.dev`, or the own domain if it comes with the switch; its `noindex` goes and the canonical link names it.
- Rule: a merge to `main` no longer publishes to GitHub Pages; `https://besnik.github.io/setlist/app/` keeps its last version, so the songs stored there can still be backed up (More → *Back up*, [import-export.md](import-export.md)) and restored in the new prod app.
- Rule: `https://besnik.github.io/setlist/` (the redirect to the app) is no longer part of the repository; it keeps working until the CEO turns GitHub Pages off.
- Rule: the README links to the new prod app.

## UX and visual design

Tokens: [design guidelines](../design/guidelines.md). Only previews change; prod looks as today.

### The strip *(look: prototype in T-131)*

The strip is a UI extension, so its look is chosen from a clickable prototype of 2–3 variants in the session of [T-131](../../plan/milestones/M103-deploy-and-environments.md#tasks), on the real screens; the chosen look is written here in that task's PR. Candidates:

```
 A  thin bar above the app          B  corner ribbon                C  pill above the tab bar
┌──────────────────────────┐      ┌──────────────────────┬──╮    ┌──────────────────────────┐
│ TEST · 2026.12.12.3 · fd0│      │ Songs           TEST ╲  │    │ Songs            ⋯       │
├──────────────────────────┤      │                       ╲ │    │ …                        │
│ Songs            ⋯       │      │ …                        │    │   ╭ TEST · 2026.12… ╮    │
│ …                        │      │                          │    │   ╰──────────────────╯   │
                                                                   ├──────────────────────────┤
                                                                   │ Songs  Setlists  Settings│
```

- A pushes the app down by its height (the sticky top bars sit under it); B and C overlap the app and must avoid its controls.
- In play mode: for A and C a small `TEST` mark in a corner; B stays as it is if it covers nothing.
- The strip must read clearly in light and dark themes and on a dark stage; text at least 12 px, contrast at least 4.5 : 1.

### Test colour

- One colour for the strip, the icon's background and the theme colour of a preview, clearly unlike the accent colour of prod — e.g. an orange (amber) family. The exact value is chosen with the strip in T-131; light and dark themes may use two shades.
- The test icons are the prod icons with the test colour as their background (the white "S" stays), in the same sizes and file names.

### Self-check

To be done in T-131 with the chosen variant: the strip covers no control at 320 px wide and on the largest supported screens, portrait and landscape, with the iPhone's safe areas; play mode keeps the song's space.

## Notes for Design / Engineering

Working notes for M103; removed when the milestone closes. Checked against Cloudflare's documentation on 2026-12-12; the Cloudflare account has the `workers.dev` subdomain `halitestudios` (chosen by the CEO on 2026-12-12 for the *Halite Studios* label of the owner's hobby apps) and no Worker named `setlist` yet.

- **`wrangler.jsonc`** at the repository root: `name` `setlist`, `compatibility_date`, `assets.directory` `_site` (the folder the build writes; ignored by git), `workers_dev` `true`, `preview_urls` `true`, an empty `previews` block. No `main`: the Worker has no code, it serves the folder.
- **`wrangler`** by `npx --yes wrangler@<exact version>`, at least 4.135.0 (Worker Previews); T-130 uses 4.173.1, written in `ci.yml`, `deploy.yml` and `preview-delete.yml`. Not in `package.json`. The preview address is read from Wrangler's output file (`WRANGLER_OUTPUT_FILE_PATH`, the entry of type `preview`), not from its console output.
- **Build script `tools/build.js`** (one job: assemble the published folder). `node tools/build.js prod <out> [--noindex]` copies `app/` unchanged (`--noindex` adds a `_headers` with `/*` → `X-Robots-Tag: noindex`, for the Worker during the parallel run; Cloudflare reads `_headers` and does not serve it). `node tools/build.js preview <out> --commit <sha>` copies `app/` and then:
  - in `sw.js`: `VERSION` gets the commit appended (`2026.12.12.3+fd0240d`), so every push to a pull request is a new version and the preview updates (the check's version rule asks for one change of `VERSION` per pull request, not per push).
  - in `index.html` (T-131): the strip as static HTML before `<main id="app">` and its look in a `<style>` element (the Content-Security-Policy allows inline styles, not inline scripts — the strip needs no script); `<title>` `[TEST] Setlist`; `apple-mobile-web-app-title` `Setlist TEST`; the two `theme-color` values. The version is read from `app/sw.js` (`versionOf` in `tools/check.js`).
  - in `manifest.webmanifest` (T-131): `name` and `short_name` `Setlist TEST`. **`id` stays `./`**: it resolves against the origin, so every address is already its own app.
  - the icons (T-131): copies `deploy/preview/icons/*.png` over `assets/icons/` under the same names, so the service worker's file list (`FILES` in `app/sw.js`) needs no change.
  - writes `_headers` with `noindex`.
  - No new file under the app's own paths, so the offline file list stays as it is; the edited files are cached by the service worker like the originals.
- **Unit tests** `tests/tools/build.test.js`: the prod folder equals `app/` byte for byte (plus `_headers` with `--noindex` only); the preview folder has a new `VERSION`, the marks, the same set of files plus `_headers`, no `<script>` without `src`, and every file of `FILES` exists.
- **Why no `config.js`:** a file the app reads would put knowledge of environments into the app's code, and a preview-only file would have to be in the service worker's file list of the preview only. Static edits of the preview copy do the same with less.
- **Previews in `ci.yml`:** a job after the e2e jobs, only when `github.event_name == 'pull_request'`, the run is full, and `github.event.pull_request.head.repo.full_name == github.repository` (no forks). It checks out the pull request's head commit, runs `node tools/build.js preview _site --commit <head sha>`, then `wrangler preview --name <name>`, where `<name>` is `pr-<number>-<slug>`: the pull request's number and its branch in lower case with every run of characters outside `a-z0-9` turned into one `-`, cut to 30 characters with no `-` at either end (`fix/sort-order` in #212 → `pr-212-fix-sort-order`; `tools/preview-name.js`, T-130). The number keeps two branches whose slugs collide apart. The branch name is text anyone who pushes a branch chooses: it reaches the shell only through an `env:` variable, never as `${{ }}` inside `run:`. It writes the preview address from `wrangler`'s JSON output into the run's summary. It `needs:` the test jobs, has `permissions: contents: read` only, and is the only job of `ci.yml` that gets the secrets; it runs on `pull_request`, never `pull_request_target`. A newer push cancels an older run as today.
- **Deleting a preview:** a small workflow (`preview-delete.yml`) on `pull_request` `closed` (same condition on forks) runs `wrangler preview delete --name <name> --skip-confirmation` with the same name rule (from `github.event.pull_request`); it checks out the default branch, nothing of the pull request. A preview that does not exist (markdown-only or failed pull request) is not an error.
- **`deploy.yml`:** after `ci.yml`, the GitHub Pages jobs stay as they are (during the parallel run) and a new job runs `node tools/build.js prod _site --noindex` and `wrangler deploy`. Both deploy jobs `need` the tests, so a failure publishes nothing. It runs only when `github.ref == 'refs/heads/main'`. Concurrency as today (one deploy at a time, never cancelled).
- **Secrets:** `CLOUDFLARE_API_TOKEN` (an API token with *Account → Workers Scripts → Edit* and *Account → Account Settings → Read*, for this account only) and `CLOUDFLARE_ACCOUNT_ID`, passed to `wrangler` as environment variables of the upload steps only. T-130 checks whether Previews need one more permission and names it in the CEO actions if so.
- **Cache of `sw.js`:** Cloudflare serves static assets so that browsers revalidate them; T-130 checks the header of the deployed `sw.js` once (browsers check the service worker script for updates anyway).
- **Paths (T-129):** the dev server serves `app/` at `/` (`tools/serve.js`); Playwright's `baseURL` is `http://localhost:<port>/`; e2e specs use relative paths against `baseURL` (`src/data/song-repository.js`, not `/setlist/app/src/…`), so the base path is written only in `playwright.config.js` — except `offline.spec.js`, which starts a server of its own and serves the app at `/` too. Files with `/setlist/` today: `storage.spec.js`, `reset-data.spec.js`, `setlist-storage.spec.js`, `song-view.spec.js` (asserts the pathname), `smoke.spec.js` (opens `/setlist/`, which goes from the dev server), `offline.spec.js`, `tools/serve.js`, the comments of `tools/check.js`. Also `tests/tools/serve.test.js`, `tests/app/unit/manifest.test.js` (resolves against a root URL), the message of the root-path rule in `tools/check.js` (relative paths stay the rule: they work under any path — the app still runs under `/setlist/app/` on GitHub Pages), `ARCHITECTURE.md` (repository layout, *Offline and updates*, *Addresses*, commands), `docs/harness/ceo-guide.md` (`npm start` address). `site/` stays in the repository until the switch (the GitHub Pages deploy uses it); only the dev server stops serving it.
- **Search engines (T-132):** `<meta name="description">` and `<link rel="canonical" href="https://besnik.github.io/setlist/app/">` in `app/index.html`. Rule 5 of the check already skips `rel="canonical"` (it loads nothing), so the absolute URL passes. A change under `app/`, so `VERSION` changes.
- **Docs updated with the deploy (T-130):** the header comments of `deploy.yml` and `ci.yml`; `ARCHITECTURE.md` *Deployment* and *Addresses*; `docs/harness/ceo-guide.md` (*Trying the app on your phone*: the preview link of a pull request; *Rolling back*); the GitHub Pages deploy stays.
- **Docs updated with the switch (T-133):** `ARCHITECTURE.md` (the "path is permanent" line goes), the CEO guide, the README link, [app-shell.md](app-shell.md#start-and-address) and [install-offline.md](install-offline.md) addresses, the canonical link, the inbox line on the own domain.
- **Risky areas:** dev server (T-129), CI and deployment, secrets in a pull request run (T-130), offline and updates (T-130 edits `VERSION` of the preview, T-131 edits cached files), deployment (T-133) — each gets a light QA.

## Out of scope

- The own domain: a separate decision of the CEO (about 10–15 € a year), best taken together with the switch so users move once ([ADR P-0013](../decisions/P-0013-previews-and-prod-on-cloudflare-workers.md), point 10).
- A shared test app after every merge, and a manual *Publish to prod*: the preview before the merge replaces both.
- Previews locked behind a sign-in (Cloudflare Access): they show only sample songs; can be added if that changes.
- Previews of pull requests from forks.
- A page at the old address saying that the app has moved: only the CEO uses the old address, and the page would hide the songs stored there before they are backed up.
- Moving the data automatically between addresses: the backup (M008) does it.
- Open Graph tags, a sitemap, Google Search Console: with the landing page ([M203](../../plan/milestones/M203-landing-page.md)), which is what people will search for; the app itself shows search engines only its start screen (the songs live in the browser).

## Open questions

- **When the switch happens** (T-133) — **Recommendation:** together with the own domain, before other people start using the app (phase 2), so they install from the final address once.
