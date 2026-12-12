# P-0013. A test app and a prod app on Cloudflare Pages

- **Status:** proposed
- **Date:** 2026-12-12
- **Decided by:** CEO (outline agreed in chat on 2026-12-09; the details are approved by merging the M103 spec PR)
- **Area:** product

Replaces points 6 and 7 of [ADR P-0005](P-0005-dev-tooling-tests-and-deployment.md) (deployment to GitHub Pages, the origin `besnik.github.io`). The rest of P-0005 stays.

## Context

Today every merge to `main` is published to `https://besnik.github.io/setlist/app/`. There is one app: the CEO tries a change in the same app that holds the real songbook, so a bad merge can touch the songs used on a gig. Browser storage and installed apps belong to the **origin** (scheme, host and port), not to the path — so a second app in another folder of `besnik.github.io` would share the same songs. A test app needs its own origin.

Other forces:

- The app needs no build ([ADR P-0004](P-0004-tech-stack-and-architecture.md)) and CI must stay the gate: nothing is published that did not pass the check and all tests.
- `besnik.github.io` is shared with every other project of the owner (P-0005, point 7). Sync between devices ([M104](../../plan/milestones/M104-sync.md)) and the public stages need an origin of the app's own.
- The phase is *Me*: only the CEO uses the app. Moving the data now costs one backup and one restore.
- Free, no server of ours, HTTPS, custom headers (GitHub Pages cannot set any).

## Options considered

### Where

1. **Two folders on GitHub Pages** — no new service; but one origin, so test and prod share the songs. Rejected: it does not solve the problem.
2. **A second GitHub repository for the test app** — two origins only with two GitHub accounts or a custom domain; awkward.
3. **Netlify or Vercel** — fine, but the free plans limit build minutes or forbid some uses; nothing they offer that we need over 4.
4. **Cloudflare Pages, two projects** ✅ — free, unlimited static requests, each project has its own `*.pages.dev` address (so its own origin), supports a `_headers` file, a custom domain later. Publishing by *direct upload* from our CI, so Cloudflare builds nothing and needs no access to the repository.

### How prod is published

1. **Every merge goes to both apps** — no time to try a change on test first. Rejected.
2. **A release branch or tags** — another branch to keep in step; too much for one developer.
3. **A manually started workflow that publishes a commit that already ran on the test app** ✅ — the default is the newest commit of `main`; an older one rolls prod back.

### How the test app is marked

1. **A `config.js` read by the app** (the outline) — the app's code would know about environments, and a new file must be in the service worker's file list of the test build only.
2. **The deploy edits the test copy only** ✅ — static text in `index.html` (the strip, the title, the bar colour), the manifest's name, other icon files under the same names, and a `_headers` file. The app's code is the same in both; the prod copy is `app/` unchanged.

## Decision

1. **Hosting:** Cloudflare Pages, free plan, two projects of the app: **test** and **prod**, each at the root of its own `*.pages.dev` address. The names are chosen by the CEO (spec [environments.md](../specs/environments.md#open-questions)).
2. **The app lives at the root of its address** (`/`), not under `/setlist/app/`. It keeps using relative URLs only, so it still works under any path.
3. **Test:** every merge to `main` runs `.github/workflows/deploy.yml`: the check and all tests (`ci.yml`), then the test copy is assembled and uploaded to the test project.
4. **Prod:** a manually started workflow (`workflow_dispatch`) publishes the commit it is given (default: the newest commit of `main`) — only if the deploy to test of that commit succeeded. It does not run the tests again (they ran for that commit). There is no approval step: the manual start is the decision.
5. **One build script** in `tools/` assembles the published folder: for prod a plain copy of `app/`; for test the same copy with the test marks and a `_headers` file (`X-Robots-Tag: noindex`). Unit tests check both, above all that the prod copy equals `app/`.
6. **`wrangler`** (Cloudflare's command-line tool) uploads the folder. It runs only in the deploy workflows, by `npx` with an exact version; it is not a dependency in `package.json` and never part of the app. No third-party GitHub action.
7. **Secrets:** a Cloudflare API token limited to *Cloudflare Pages: Edit* and the account ID are GitHub Actions secrets (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`), never in the repository. Only the deploy workflows use them; they never run for pull requests, so forks never see them.
8. **GitHub Pages is no longer published.** The last version at `https://besnik.github.io/setlist/app/` stays as it is, so the data stored there can still be backed up; the CEO turns GitHub Pages off after moving the data. `site/` (the redirect at `/setlist/`) is removed.
9. **The own domain comes later**, before phase 3 ([roadmap](../../plan/roadmap.md#phases)): `app.` for prod and `staging.` for test, attached to each project's production deployment. It is a separate decision (cost about 10–15 € a year), and it changes the origin once more.

## Consequences

- Trying a change on test never touches the songs in prod: the two apps have different origins, so different storage, caches and installed apps. Both can be installed on the same phone.
- The CEO has a Cloudflare account and two Pages projects to look after; creating them and the token is the CEO's one-time action.
- Moving the app is a change of origin: the CEO moves the songbook once with the backup (M008), and installs the app from the new address. The own domain will repeat that once.
- The dev server and the tests serve the app at `/`; `site/` and the `/setlist/` paths disappear from the repository.
- A deploy without a change under `app/` gives the test copy a new commit in its strip, but the installed test app keeps its cached copy until the next version (the service worker updates only when `sw.js` changes): the strip shows the commit that brought the version in use.
- Point 7 of P-0005 no longer holds: other projects on `besnik.github.io` no longer share the app's origin.
- Cloudflare's free plan limits (500 deploys a month, 20 000 files per deploy) are far above our use.
