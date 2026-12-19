# M212 — Landing page

- **Status:** done — closed 2026-12-19. **Phase 2** (friends; [roadmap](../roadmap.md#phases)).
- **Spec:** [landing-page.md](../../product/specs/landing-page.md) — a marketing page, not a feature of the app; the app's link in [settings.md — About and feedback](../../product/specs/settings.md#about-and-feedback-m101).
- **ADR:** none; the conventions of the Halite Studios site live in that repository's `AGENTS.md`.

## Goal

A visitor who hears about Setlist finds a page that says what the app is, shows it and gives two clear buttons: open the app, and read the guide. The page is part of the **Halite Studios** website — the label of the owner's hobby projects — which the CEO can later grow on its own (a section per project, for example a game).

## Try it

Open `https://www.halitestudios.workers.dev/` (the studio home page with a card for Setlist) and `https://www.halitestudios.workers.dev/setlist/` (the landing page): *Open the app* and *Read the guide* open the prod app and its guide. In the app, *More → About Setlist → Homepage* opens the landing page; the README links it next to the live preview.

## Scope

A separate public repository `besnik/halite-studios` holds the whole website: the studio home page at `/` and one folder per project (`/setlist/` now). It is plain HTML and CSS without a build, served by the Cloudflare Worker `www` (static assets only) and deployed by GitHub Actions as the app is ([ADR P-0013](../../product/decisions/P-0013-previews-and-prod-on-cloudflare-workers.md) without tests): every merge to `main` to production, a `noindex` preview `pr-<number>` of every pull request, deleted when it closes. The Setlist page is English first; Slovak and Czech come in [M311](M311-guide-and-landing-translations.md). No analytics or cookies; e-mail is the only feedback channel.

## Key decisions

- **One website for the studio, its own repository** (CEO, 2026-12-19; replaces the outline of 2026-12-09, a repository for the Setlist page alone on Cloudflare Pages): `besnik/halite-studios`, licensed © Slavomir Hudak, all rights reserved — code and content (unlike the app, which is MIT).
- **A small harness there, no planning** (CEO, 2026-12-19): a README, the licence and a short `AGENTS.md`; no milestones, roadmap or task tables — the site gets ad hoc edits, also from the sessions of other projects for their own folder. The plan and the spec of the Setlist page stay in this repository; the page is edited only in `halite-studios` (one source of truth, no copy or sync).
- **Hosting at `www.halitestudios.workers.dev`** (CEO, 2026-12-19): the root of the account subdomain cannot serve a page, so the Worker is named `www`; deployment by GitHub Actions in place of Workers Builds; the secrets `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` live in `halite-studios`.
- **Language** (CEO, 2026-12-09): English first at `/setlist/`; the page is built ready for translations; the buttons lead to the app, which picks its own language ([M310](M310-slovak-and-czech.md)).
- **Who is behind it** (CEO, 2026-12-13): *Slavomir Hudak · Halite Studios*, the same line as on the About screen; e-mail is the only feedback channel.

## Depends on

- [M103](M103-deploy-and-environments.md): the address of the prod app; [M211](M211-user-guide.md): the address of the guide.

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-190 | **Halite Studios repository and its small harness:** the CEO created the public repository `besnik/halite-studios`; the GM added the README, the licence and a short `AGENTS.md`; branch protection of `main` by the CEO. | standard — a few text files, no code | this milestone, *Key decisions* | done | [halite-studios#1](https://github.com/besnik/halite-studios/pull/1) |
| T-191 | **Minimal Halite Studios home page** at `/`: the name, one line about the studio and a card per project. Chosen by the CEO from a prototype (2026-12-19): layout D — a centred dark page with the crystal H logo as an image and one card per project with a screenshot; the line *Small tools for the things I love doing, by Slavomir Hudak.* | standard — one static page | this milestone, *Scope* | done | [halite-studios#6](https://github.com/besnik/halite-studios/pull/6), [#300](https://github.com/besnik/setlist/pull/300) |
| T-192 | **Deployment to Cloudflare:** the Worker `www` with static assets and the GitHub Actions workflows (deploy of `main`, previews of pull requests with `noindex`, their deletion on close); light QA (deployment). | standard — configuration only, following the app's Worker | this milestone, *Scope* | done | [halite-studios#3](https://github.com/besnik/halite-studios/pull/3), [#4](https://github.com/besnik/halite-studios/pull/4) |
| T-193 | **Spec of the Setlist landing page:** sections, copy by the Marketing lead, screenshots, look, languages and the stages of publication; approved by the CEO. | standard — writing, no code | — (writes it) | done | [#298](https://github.com/besnik/setlist/pull/298) |
| T-194 | **The Setlist landing page** at `/setlist/` of `halite-studios`, by the spec, checked on its preview at phone width and in both themes. The CEO chose layout B (split hero) from a prototype of three (2026-12-19); rejected: A (classic column — little of the app on a computer's first screen) and C (alternating rows — a quarter longer page). | standard — one static page by an approved spec | [landing-page.md](../../product/specs/landing-page.md) | done | [halite-studios#5](https://github.com/besnik/halite-studios/pull/5), [#299](https://github.com/besnik/setlist/pull/299) |
| T-195 | **Links to the landing page** from the README and the About screen. CEO (2026-12-19): the About screen gets the *Homepage* link and loses the *Source code* link (the source is linked from the landing page and the guide). Unit tests of the view and the constants; the About e2e test expects the new link. | standard — a link or two | [settings.md — About and feedback](../../product/specs/settings.md#about-and-feedback-m101) | done | [#303](https://github.com/besnik/setlist/pull/303) |

## Architecture review

GM, 2026-12-19 (no Engineering lead run: in this repository only the About screen's link and the README changed; the site is plain HTML and CSS in `halite-studios`). It fits `ARCHITECTURE.md`; the landing page and its address are now named there. `SOURCE_CODE_URL` is used only by its test until cleanup task T-189 ([M311](M311-guide-and-landing-translations.md)) ties the guide's source link to it — covered by the existing [tech-debt](../tech-debt.md) entry. No cleanup tasks.
