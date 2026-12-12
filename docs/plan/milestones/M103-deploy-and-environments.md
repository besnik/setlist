# M103 — Deploy and environments

- **Status:** not started — only the outline is written (CEO, 2026-12-09). The analysis, the ADR, the spec and the tasks are made when the milestone starts.
- **Spec:** none yet.
- **ADR:** needed, decided by the CEO. It changes the deployment part of [ADR P-0005](../../product/decisions/P-0005-dev-tooling-tests-and-deployment.md) (GitHub Pages) and the own-domain line of the [inbox](../inbox.md).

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

## Questions for the analysis

- Free `pages.dev` project names are global: are the chosen names free? The name is the origin until the domain comes.
- Do the generated files of a test deploy fit the service worker's file list and the version rule of `check`, without breaking offline and updates (a risky area, light QA)?
- Should the prod workflow need an approval (a GitHub environment), or is a manual start enough for a solo developer?
- Pull requests from forks have no secrets: the deploy steps must be skipped for them.
- A custom domain can be attached only to the production deployment of a Pages project, which is why the test app is its own project.

## Tasks

None yet. IDs are given when the CEO approves the spec.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
