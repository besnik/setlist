# P-0013. Previews of branches and prod on Cloudflare Workers

- **Status:** accepted
- **Date:** 2026-12-12
- **Decided by:** CEO (outline agreed in chat on 2026-12-09, reworked in chat on 2026-12-12: Workers instead of Pages, a preview of every branch, a parallel run next to GitHub Pages; the details are approved by merging the M103 spec PR)
- **Area:** product

Replaces points 6 and 7 of [ADR P-0005](P-0005-dev-tooling-tests-and-deployment.md) (deployment to GitHub Pages, the origin `besnik.github.io`) — in two stages: until the switch (decision point 7) GitHub Pages stayed the prod app; the switch was done with T-133 on 2026-12-13. The rest of P-0005 stays.

## Context

Today every merge to `main` is published to `https://besnik.github.io/setlist/app/`. There is one app: the CEO tries a change in the same app that holds the real songbook, so a change can only be tried on a phone after it is merged, and a bad merge can touch the songs used on a gig. Browser storage and installed apps belong to the **origin** (scheme, host and port), not to the path — so a second app in another folder of `besnik.github.io` would share the same songs. Trying a change needs its own origin.

Other forces:

- The app needs no build ([ADR P-0004](P-0004-tech-stack-and-architecture.md)) and CI must stay the gate: nothing is published that did not pass the check and all tests.
- As much as possible stays in this public repository: workflows, configuration and history are visible and versioned; GitHub Actions are free for a public repository.
- `besnik.github.io` is shared with every other project of the owner (P-0005, point 7). Sync between devices ([M104](../../plan/milestones/M104-sync.md)) and the public stages need an origin of the app's own.
- The CEO wants the production app to be found by search engines, and the previews not.
- GitHub Pages works and the CEO does not want to lose it before the new hosting has proven itself.
- Free, no server of ours, HTTPS, custom headers (GitHub Pages cannot set any).

## Options considered

### Where

1. **Two folders on GitHub Pages** — one origin, so they share the songs. Rejected: it does not solve the problem.
2. **Cloudflare Pages** (the first outline) — works, but Cloudflare now develops static hosting in Workers and recommends Workers for new projects; per-branch previews exist in both.
3. **Netlify or Vercel** — fine, but the free plans limit build minutes or forbid some uses; nothing they offer that we need over 4.
4. **Cloudflare Workers with static assets, one Worker** ✅ — free (requests for static files are free and unlimited), a `workers.dev` address of its own, **Previews**: an isolated copy per branch at its own address (so its own origin), `_headers` support, a custom domain later, rollback to an earlier version in the dashboard. The Worker has no code of ours: it serves a folder of files. *(Since M300, T-200: it also carries the live room's server, which runs only for addresses that are no file — [P-0016](P-0016-live-room-server.md).)*

### Who builds and publishes

1. **Workers Builds** (Cloudflare connects to the repository and builds) — the build settings live in Cloudflare's dashboard, outside the repository.
2. **GitHub Actions upload the finished folder with `wrangler`** ✅ — the workflows stay in the repository, the tests stay the gate, Cloudflare needs no access to the repository; one API token in GitHub secrets.

### How a change is tried

1. **A shared test app after every merge, a manual *Publish to prod*** (the first outline) — a change is tried only after it is merged; two apps and a release workflow to look after.
2. **A preview of every pull request, before the merge** ✅ — each branch gets its own address and its own songs; nothing that was not tried reaches `main`. After the switch a merge to `main` is the release; a bad release is rolled back to the previous version.

### How the move happens

1. **Move at once** — GitHub Pages off in the same task. Rejected by the CEO: the new hosting should prove itself first.
2. **Parallel run, then a switch** ✅ — every merge publishes to GitHub Pages (still prod) and to the Cloudflare Worker (the future prod, not indexed yet). The switch is a later task, ideally together with the own domain, so the origin changes only once for users.

### How a preview is marked

1. **A `config.js` read by the app** — the app's code would know about environments, and a new file must be in the service worker's file list of the preview only.
2. **The build edits the preview's copy only** ✅ — static text in `index.html` (the strip, the title, the bar colour), the manifest's name, other icon files under the same names. The app's code is the same everywhere; the prod copy is `app/` unchanged.

## Decision

1. **Hosting:** one Cloudflare Worker named `setlist` with static assets only (no Worker code), on the free plan, configured by `wrangler.jsonc` in the repository. Production at `https://setlist.<account subdomain>.workers.dev/`, previews at their own `workers.dev` addresses (spec [environments.md](../specs/environments.md#addresses-m103)).
2. **The app lives at the root of its address** (`/`) on Cloudflare. It keeps using relative URLs only, so the same files still work under `/setlist/app/` on GitHub Pages during the parallel run.
3. **Previews:** every pull request from a branch of this repository runs CI; when the full run passes, the preview copy of the pull request's code is uploaded with `wrangler preview` under a name made from the pull request's number (`pr-<number>`; the branch name was dropped from it on 2026-12-13 by the CEO, for short addresses). Closing the pull request deletes its preview. Pull requests from forks get no preview (they never see the secrets).
4. **Production:** every merge to `main` runs `.github/workflows/deploy.yml`: the check and all tests (`ci.yml`), then the prod copy goes to GitHub Pages (as today, while it is prod) and to the Worker with `wrangler deploy`. No manual release step: the preview is where a change is tried. A bad release is rolled back to the previous version in Cloudflare's dashboard (or with `wrangler rollback`).
5. **One build script** in `tools/` assembles the published folder: for prod a plain copy of `app/`; for a preview the same copy with the preview marks. Unit tests check both, above all that the prod copy equals `app/`.
6. **Search engines:** the prod app is indexable and says which address is its own (`<link rel="canonical">`) and what it is (`<meta name="description">`). Previews get `X-Robots-Tag: noindex` from Cloudflare on `workers.dev`. During the parallel run the Worker's production address is not the official one, so it gets `noindex` too (a `_headers` file of the upload) and the canonical link names GitHub Pages. No `robots.txt` rule blocks a page: a crawler that may not fetch a page never sees its `noindex`.
7. **The switch** (a task of this milestone, started when the CEO decides — ideally with the own domain): the Worker becomes the prod app; its `noindex` goes, the canonical link names the new address, the README links to it; GitHub Pages is no longer published and `site/` (the redirect at `/setlist/`) is removed; the last version at `besnik.github.io` stays until the CEO has moved the songbook with the backup, then the CEO turns GitHub Pages off.
8. **`wrangler`** (Cloudflare's command-line tool) runs only in the workflows, by `npx` with an exact version; it is not a dependency in `package.json` and never part of the app. No third-party GitHub action.
9. **Secrets:** a Cloudflare API token limited to editing Workers scripts of this account, and the account ID, are GitHub Actions secrets (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`), never in the repository. Only the upload steps get them.
10. **The own domain** (about 10–15 € a year) is a separate decision of the CEO. It is attached to the Worker's production; previews stay on `workers.dev`.
    Amended (CEO, 2026-12-28, [M314](../../plan/milestones/M314-own-domain.md)): the domain is `halitestudios.dev`; the app is at `https://playsetlist.halitestudios.dev/` and its `workers.dev` address is switched off, with no redirect. The domain is attached in Cloudflare by the CEO, not in `wrangler.jsonc`: there `wrangler deploy` would attach it, so the token of GitHub Actions would need the right to change domains — more power for a secret of a public repository, for a step done once. The price: the repository does not hold this one setting, so it is written in [ARCHITECTURE.md](../../../ARCHITECTURE.md#addresses). The Worker keeps its name `setlist`.

## Consequences

- A change is tried on a phone before it is merged, in a copy with its own songs: it never touches the songbook in prod. Each preview starts with the sample songs; the CEO's own songs are imported there when a test needs them.
- The CEO has a Cloudflare account and one Worker to look after; the token is the CEO's one-time action.
- During the parallel run every merge publishes twice (GitHub Pages and the Worker); both copies are the same files, so a difference between them is a hosting difference worth knowing before the switch.
- The switch is a change of origin: the CEO moves the songbook once with the backup (M008) and installs the app from the new address. If the switch waits for the own domain, users move only once.
- After the switch there is no shared test app after a merge: what was tried in the preview is what is released.
- Pull requests that change only markdown run only the check, so they get no preview (there is nothing new to try).
- The free plan allows 100 previews per Worker; deleting a preview when its pull request closes keeps far below that. A preview whose delete failed stays until it is deleted by hand (`wrangler preview delete`).
- Previews are public to anyone who knows the address. They hold sample songs and what the CEO imports for a test; Cloudflare Access can lock them later.
- Anyone who can push a branch to this repository can change a workflow in a pull request and read the Cloudflare token in its run. Acceptable while the CEO is the only one with push rights; the token can only edit Workers scripts of this account. Revisit before giving anyone else push rights.
- Point 7 of P-0005 no longer holds after the switch: other projects on `besnik.github.io` no longer share the app's origin.
