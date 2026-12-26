# Previews and prod

- **Status:** approved

<!-- Where the app is published, how a change is tried before it is merged, and how a preview differs from prod (M103).
     Start, address and title of the app: app-shell.md. Install, offline and updates: install-offline.md. -->

## Purpose

Every change can be tried on a phone **before it is merged**, in a **preview**: a copy of the app at an address of its own, so with its own songs. The **prod** app holds the musician's real songbook and changes only by a merge to `main`. A preview is impossible to mistake for prod. Prod runs on Cloudflare Workers; GitHub Pages, the first hosting, was turned off on 2026-12-13. Decision: [ADR P-0013](../decisions/P-0013-previews-and-prod-on-cloudflare-workers.md).

## Behavior

### Addresses *(M103)*

- Rule: the prod app is at `https://setlist.halitestudios.workers.dev/` — the root of the address, not a folder ([app-shell.md](app-shell.md#start-and-address)); it is the official address (see [Search engines](#search-engines-m103)).
- Rule: the preview of a pull request opens at its own `workers.dev` address made from the pull request's number, e.g. `https://pr-212-setlist.halitestudios.workers.dev/` for pull request #212 (the form is Cloudflare's: `<preview name>-<worker>.<subdomain>.workers.dev`; only the number, never the branch name, short and readable — the CEO, 2026-12-13). The address stays the same for every new push to the pull request.
- Rule: every address is a separate app on the device. Given songs, setlists or settings saved in one, then no other sees them; each has its own offline copy and, when installed, its own icon on the home screen.
- Rule: every app follows [Install and offline](install-offline.md) — install, offline use and updates work the same at each address.
- Rule: the prod app is exactly the app in the repository at the merged commit: no file is changed on the way, only response headers are added ([Response headers](#response-headers-t-249)), and it shows none of the preview marks below.

### Previews *(M103)*

- Rule: given a pull request from a branch of this repository, when its full CI run passes (the check and all tests), then the pull request's code is published as the preview of its branch, and the run's summary links the preview address.
- Rule: given a new push to the pull request, when its run passes, then the same address shows the new code — an installed preview or an open tab takes it as an update by the rules of [Updates](install-offline.md#updates), also when the app version did not change since the previous push.
- Rule: given the check or a test fails, then the preview is not updated.
- Rule: given a pull request that changes only markdown files, then there is no preview (nothing to try).
- Rule: given the pull request is closed (merged or not), then its preview is deleted, and its address no longer opens the app.
- Rule: a pull request from a fork gets no preview, and its run never sees the Cloudflare secrets.
- Rule: a preview starts with the sample songs, like a first visit; songs are brought in by import or restore of a backup ([import-export.md](import-export.md)).

### Publishing prod *(M103)*

- Rule: given a change is merged to `main`, when the check and all tests pass, then the deploy workflow publishes it to `setlist.halitestudios.workers.dev` (as an update, by the rules of [Updates](install-offline.md#updates)).
- Rule: given the check or a test fails after a merge, then nothing is published.
- Rule: only `main` is published as prod: a manual start of the deploy from another branch publishes nothing.
- Rule: given a bad release, the CEO rolls the Worker back to its previous version in Cloudflare's dashboard (*Deployments*) or with `wrangler rollback`, with no new commit.
- Rule: a merge publishes nothing to GitHub Pages, and the repository has no files for it; GitHub Pages is turned off in the repository's settings (the CEO, 2026-12-13). The old address `https://besnik.github.io/setlist/` no longer opens the app; songs saved there are not carried over (the CEO had none of their own there).
- Rule: the README links to the prod app.
- Rule: the Worker also carries the live room's server (`worker/`, M300, [P-0016](../decisions/P-0016-live-room-server.md)): its code answers only addresses that are no file of the app (`/api/…`), and `sw.js`, to count openings ([usage-statistics.md](usage-statistics.md), T-292); every file is served as before. A preview runs the server of its own pull request, and later its own, separate rooms.

### Search engines *(M103)*

- Rule: the prod app can be found by search engines: no `robots.txt` rule and no `noindex` keeps it out.
- Rule: `index.html` says what the app is in a `<meta name="description">` and names its official address in a `<link rel="canonical">` — `https://setlist.halitestudios.workers.dev/`.
- Rule: every file of a preview is served with `X-Robots-Tag: noindex` (Cloudflare adds it to `workers.dev` previews; the build adds it too, so a custom domain for previews later does not change that).
- Rule: no address has a `robots.txt` that forbids pages: a crawler that may not fetch a page never sees its `noindex`.

### Response headers *(T-249)*

- Rule: given a page of any site that puts the prod app, a preview, the user guide or the terms into a frame, then the browser shows nothing of it there. A link to the app works as before.
- Rule: every file of prod and of a preview is served with `X-Content-Type-Options: nosniff`: the browser uses it only as the type it is served with.

### A preview is marked *(M103)*

- Rule: every screen of a preview starts with a strip `Preview - GitHub PR-<number>`, e.g. `Preview - GitHub PR-212` for pull request #212: white bold underlined text on a loud red background, at least 44 px high, the same in light and dark themes.
- Rule: the whole strip is a link to the pull request on GitHub (e.g. `https://github.com/besnik/setlist/pull/212`); it opens in a new tab or the browser, so the preview stays open.
- Rule: the strip is the first line of the page: it scrolls away with the page, so it covers no control and no text, also in play mode. It cannot be closed.
- Rule: the version and the commit of a preview are shown in More → *About* (its `VERSION` carries the commit, e.g. `2026.12.12.3+fd0240d`); an installed preview that has not taken an update yet still shows its own.
- Rule: apart from the strip, a preview looks like prod: the same title, name, icons and colours (the CEO, 2026-12-13: the strip alone, kept minimal).

## UX and visual design

Tokens: [design guidelines](../design/guidelines.md). Only previews change; prod looks as today.

### The strip

```
┌──────────────────────────┐
│  Preview - GitHub PR-212 │   loud red, white bold underlined text, centred; a link to the PR
├──────────────────────────┤
│ Songs            ⋯       │   the app as in prod; the strip scrolls away
│ …                        │
```

- Red with white text, readable in light and dark themes and on a dark stage. The exact values live in `tools/build.js`.

## Notes for Design / Engineering

How previews and prod are built and published: [ARCHITECTURE.md](../../../ARCHITECTURE.md#addresses) (*CI*, *Deployment*), `tools/build.js` and the workflows in `.github/workflows/`.

## Out of scope

- The own domain: a separate decision of the CEO (about 10–15 € a year), best before other people start using the app, so they install from the final address once ([ADR P-0013](../decisions/P-0013-previews-and-prod-on-cloudflare-workers.md), point 10; [inbox](../../plan/inbox.md)). When it comes, the origin changes once more and users move their data with the backup.
- A shared test app after every merge, and a manual *Publish to prod*: the preview before the merge replaces both.
- A `config.js` or any other code in the app that knows which environment it runs in: a preview differs only by static edits of its copy.
- Previews locked behind a sign-in (Cloudflare Access): they show only sample songs; can be added if that changes.
- Previews of pull requests from forks.
- A page at the old address saying that the app has moved: only the CEO used the old address.
- Moving the data automatically between addresses: the backup (M008) does it.
- Open Graph tags, a sitemap, Google Search Console: on the landing page if anywhere ([landing-page.md](landing-page.md); an Open Graph image at stage 3), which is what people will search for; the app itself shows search engines only its start screen (the songs live in the browser).
