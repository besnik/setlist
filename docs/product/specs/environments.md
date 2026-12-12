# Test and prod apps

- **Status:** draft

<!-- Where the app is published and how the test app differs from prod (M103).
     Start, address and title of the app: app-shell.md. Install, offline and updates: install-offline.md. -->

## Purpose

The app is published twice from this repository: a **test** app, where every merged change appears first, and a **prod** app, which holds the musician's real songbook and changes only when the owner publishes a version that already ran on test. Trying a change can never touch the songs used on a gig. The test app is impossible to mistake for prod. Decision: [ADR P-0013](../decisions/P-0013-test-and-prod-on-cloudflare-pages.md).

## Behavior

### Two apps *(M103)*

- Rule: the prod app opens at `https://<prod>.pages.dev/` and the test app at `https://<test>.pages.dev/` — the root of each address, not a folder. The two names are chosen by the CEO ([open questions](#open-questions)); this spec writes `<prod>` and `<test>`.
- Rule: the two apps are separate apps on the device. Given songs, setlists or settings saved in one, then the other does not see them; each has its own offline copy and, when installed, its own icon on the home screen. Both can be installed on the same phone.
- Rule: the prod app is exactly the app in the repository at the published commit: nothing is added or changed on the way, and it shows none of the test marks below.
- Rule: both apps follow [Install and offline](install-offline.md) — install, offline use and updates work the same in each.

### Publishing *(M103)*

- Rule: given a change is merged to `main`, when the check and all tests pass, then the deploy workflow publishes it to the test app (as an update, by the rules of [Updates](install-offline.md#updates)); the prod app does not change.
- Rule: given the check or a test fails after a merge, then nothing is published.
- Rule: given the owner starts the workflow *Publish to prod* on GitHub, without a commit, then the newest commit of `main` is published to prod — only if that commit was published to the test app successfully.
- Rule: given the owner starts *Publish to prod* with an older commit, when that commit was published to the test app successfully, then prod gets that version (a way back after a bad release).
- Rule: given the commit was never published to the test app (or its deploy failed), then *Publish to prod* stops with a message that names the commit, and prod does not change.
- Rule: only `main` is ever published: the deploy to test runs only for a commit of `main` (a manual start of it from another branch publishes nothing), and *Publish to prod* accepts only a commit whose deploy from `main` succeeded.
- Rule: a pull request never publishes anything, and its run never sees the Cloudflare secrets (also a pull request from a fork).

### The test app is marked *(M103)*

- Rule: every screen of the test app shows a strip with the word `TEST`, the app version and the first 7 characters of the commit, e.g. `TEST · 2026.12.12.3 · fd0240d`.
- Rule: the strip cannot be closed, and it covers no control and no text of the screen — on every screen size, portrait and landscape.
- Rule: in play mode the strip is smaller or reduced to a mark, so the song keeps its space, with no change of the app's code: CSS of the strip that reacts to the play screen being shown (`:has()` on its `.play-bar`, supported by Safari, Chrome and Firefox) (the look is chosen in [T-131](../../plan/milestones/M103-deploy-and-environments.md#tasks); see [UX](#ux-and-visual-design)).
- Rule: the strip shows the version and the commit of the app in use: an installed test app that has not taken an update yet still shows its own version and commit (a publish without a change under `app/` brings no update, so the strip keeps the commit that brought the version).
- Rule: the browser tab and the page title of the test app read `[TEST] Setlist`.
- Rule: the installed test app is named `Setlist TEST` (also on the iPhone home screen) and has the Setlist icon in the test colour, so it differs from prod on the home screen and in the app switcher.
- Rule: the browser's own bar (theme colour) of the test app has the test colour, in light and in dark.
- Rule: the test app is not shown by search engines: every file of it is served with `X-Robots-Tag: noindex`. The prod app has no such header.

### The old address *(M103)*

- Rule: after the move, `https://besnik.github.io/setlist/app/` is no longer updated: it keeps its last version, so the songs stored there can still be backed up (More → *Back up*, [import-export.md](import-export.md)) and restored in the prod app.
- Rule: `https://besnik.github.io/setlist/` (the redirect to the app) is no longer part of the repository; it keeps working until GitHub Pages is turned off.
- Rule: the README links to the prod app.

## UX and visual design

Tokens: [design guidelines](../design/guidelines.md). Only the test app changes; prod looks as today.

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

- One colour for the strip, the icon's background and the theme colour of the test app, clearly unlike the accent colour of prod — e.g. an orange (amber) family. The exact value is chosen with the strip in T-131; light and dark themes may use two shades.
- The test icons are the prod icons with the test colour as their background (the white "S" stays), in the same sizes and file names.

### Self-check

To be done in T-131 with the chosen variant: the strip covers no control at 320 px wide and on the largest supported screens, portrait and landscape, with the iPhone's safe areas; play mode keeps the song's space.

## Notes for Design / Engineering

Working notes for M103; removed when the milestone closes.

- **Build script `tools/build.js`** (one job: assemble the published folder of one environment). `node tools/build.js prod <out>` copies `app/` unchanged. `node tools/build.js test <out> --commit <sha>` copies `app/` and then:
  - in `index.html`: the strip as static HTML before `<main id="app">` and its look in a `<style>` element (the Content-Security-Policy allows inline styles, not inline scripts — the strip needs no script); `<title>` `[TEST] Setlist`; `apple-mobile-web-app-title` `Setlist TEST`; the two `theme-color` values. The version is read from `app/sw.js` (`versionOf` in `tools/check.js`).
  - in `manifest.webmanifest`: `name` and `short_name` `Setlist TEST`, `background_color` if the test colour needs it. **`id` stays `./`**: the manifest's `id` resolves against the origin, so the two apps are already two identities; another `id` would only be one more difference between test and prod.
  - the icons: copies `deploy/test/icons/*.png` over `assets/icons/` under the same names, so the service worker's file list (`FILES` in `app/sw.js`) needs no change.
  - writes `_headers` (`/*` → `X-Robots-Tag: noindex`). Cloudflare reads it and does not serve it.
  - No new file is added under the app's own paths, so `sw.js` and the check's offline file list stay as they are; the edited `index.html` and manifest are cached by the service worker like the originals.
- **T-131 changes `VERSION`** in `app/sw.js` although the app's own files do not change: otherwise an installed test app would take the marks only with the next app change. The check does not ask for it (no file under `app/` changes), so the task does it on purpose.
- **Unit tests** `tests/tools/build.test.js`: the prod folder equals `app/` byte for byte; the test folder has the marks, the same set of files plus `_headers`, no `<script>` without `src`, and every file of `FILES` exists.
- **Why no `config.js`** (the outline's idea): a file the app reads would put knowledge of environments into the app's code, and a test-only file would have to be in the service worker's file list of the test copy only. Static edits of the test copy do the same with less.
- **Workflows:**
  - `deploy.yml` (push to `main`, and a manual start): `ci.yml`, then `node tools/build.js test _site --commit $GITHUB_SHA`, then `npx --yes wrangler@<exact version> pages deploy _site --project-name=<test> --branch=main`. The GitHub Pages jobs and their permissions go. Concurrency as today (one deploy at a time, never cancelled).
  - The deploy job of `deploy.yml` runs only when `github.ref == 'refs/heads/main'`, so a manual start from another branch publishes nothing.
  - `publish-prod.yml` (manual start, input `commit`, empty = the head of `main`): resolves the commit; asks the GitHub API for a successful run of `deploy.yml` from `main` with that `head_sha` (`.../workflows/deploy.yml/runs?branch=main&head_sha=<sha>&status=success`, `permissions: actions: read`) and stops with a message if there is none; checks out the commit; `node tools/build.js prod _site`; uploads to the prod project with `--branch=main`. Its own concurrency group.
  - `--branch=main` makes every upload the project's *production* deployment (the one a custom domain attaches to later) only when the project's production branch is `main` — the default of a direct-upload project; T-130 checks that the first upload of each project shows as *Production* in the dashboard.
  - A rollback runs the `tools/build.js` of the old commit. That is fine: only commits that were deployed to test from T-130 on are accepted, and they all have the script.
  - Secrets `CLOUDFLARE_API_TOKEN` (permission *Account → Cloudflare Pages → Edit* only) and `CLOUDFLARE_ACCOUNT_ID`, passed to `wrangler` as environment variables of the upload step only.
- **Cache of `sw.js`:** Cloudflare Pages serves files with `max-age=0, must-revalidate` by default and browsers check the service worker script for updates anyway, so no `_headers` rule for `sw.js` is needed; T-130 checks the header of the deployed `sw.js` once.
- **Paths (T-129):** the dev server serves `app/` at `/` (`tools/serve.js`); Playwright's `baseURL` is `http://localhost:<port>/`; e2e specs use relative paths against `baseURL` (`src/data/song-repository.js`, not `/setlist/app/src/…`), so the base path is written only in `playwright.config.js` — except `offline.spec.js`, which starts a server of its own and serves the app at `/` too. Files with `/setlist/` today: `storage.spec.js`, `reset-data.spec.js`, `setlist-storage.spec.js`, `song-view.spec.js` (asserts the pathname), `smoke.spec.js` (opens `/setlist/`, which goes), `offline.spec.js`, `tools/serve.js`, the comments of `tools/check.js`. Also `tests/tools/serve.test.js`, `tests/app/unit/manifest.test.js` (resolves against a root URL), the message of the root-path rule in `tools/check.js` (relative paths stay the rule: they work under any path), `ARCHITECTURE.md` (repository layout, *Offline and updates*, *Addresses*, commands), `docs/harness/ceo-guide.md` (`npm start` address). The serving of `site/` at `/setlist/` goes with it; `site/` itself is removed in T-130 with the GitHub Pages deploy that still uses it.
- **Docs updated with the deploy (T-130):** the header comment of `deploy.yml`; `ARCHITECTURE.md` *Addresses* (the "path is permanent" line goes) and *Deployment*; `docs/harness/ceo-guide.md` *Trying the app on your phone* (test after a merge, *Publish to prod* when ready); README link; [app-shell.md](app-shell.md#start-and-address) and [install-offline.md](install-offline.md) addresses; the inbox line on the own domain.
- **Risky areas:** offline and updates (T-131 edits cached files), CI and deployment (T-130), dev server (T-129) — each gets a light QA.

## Out of scope

- The own domain (`app.` and `staging.`): later, before phase 3; buying it is the CEO's decision ([ADR P-0013](../decisions/P-0013-test-and-prod-on-cloudflare-pages.md), point 9).
- Previews of pull requests (a test app per pull request).
- An approval step for prod (a GitHub environment with reviewers): the manual start is enough for one developer.
- A page at the old address saying that the app has moved: only the CEO uses the old address, and the page would hide the songs stored there before they are backed up.
- Moving the data automatically between the old and new address, or between test and prod: the backup (M008) does it.
- The landing page ([M203](../../plan/milestones/M203-landing-page.md)), a project of its own in another repository.

## Open questions

- **The names of the two Cloudflare Pages projects** — they are the addresses until the own domain comes, and `pages.dev` names are global. Taken (checked 2026-12-12): `setlist`, `setlist-app`, `setlistapp`. Free then: `setlist-gig`, `setlistgig`, `gig-setlist`, `setlist-songbook`, `setlist-test`. **Recommendation:** prod `setlist-gig`, test `setlist-gig-test` — short, says what it is for, and the test name is the prod name plus `-test`. Create both soon (the CEO's action) so the names are kept.
- **The old address** — the outline said it would be replaced by a page saying the app has moved. **Recommendation:** leave the last version there (no new page), so the songs stored there can still be backed up; once the CEO has moved the songbook, the CEO turns GitHub Pages off in the repository's settings. If someone else uses the old address, a moved page can still be added then.
- **An approval step for prod** — **Recommendation:** none; the manual start of *Publish to prod* is the decision (see *Out of scope*).
