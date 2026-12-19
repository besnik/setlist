# M212 — Landing page

- **Status:** in progress — scope and tasks proposed in the spec PR (CEO, 2026-12-19); the landing page's own spec is task T-193.
- **Spec:** [landing-page.md](../../product/specs/landing-page.md) (T-193: the content, the copy and the look of the Setlist landing page). It is a marketing page, not a feature of the app.
- **ADR:** none expected; the conventions of the Halite Studios site live in that repository's `AGENTS.md`.

## Goal

A visitor who hears about Setlist finds a page that says what the app is, shows it and gives two clear buttons: open the app, and read the guide. The page is part of the **Halite Studios** website — the label of the owner's hobby projects — which the CEO can later grow on its own (a section per project, for example a game).

## Scope

Agreed in chat (CEO, 2026-12-19; replaces the outline of 2026-12-09, which planned a repository for the Setlist landing page alone on Cloudflare Pages):

- **A separate public repository `besnik/halite-studios`** holds the whole website: the studio home page at the root (`/`) and one folder per project (`/setlist/` now; others later). Licence: © Slavomir Hudak, all rights reserved — code and content (CEO, 2026-12-19; unlike the app, which is MIT).
- **A small harness of its own, no planning:** a README, the licence and a short `AGENTS.md` (purpose, language, structure, plain HTML and CSS without a build, one change = one branch = one pull request, who owns which folder). No milestones, roadmap or task tables there: the site gets ad hoc edits, also from the sessions of other projects for their own folder.
- **Where the Setlist page is edited:** in the `setlist/` folder of `halite-studios` — one source of truth, no copy or sync between the repositories. The plan (this milestone, the spec, the tasks) stays in this repository; a Setlist session adds `halite-studios` to the session and opens the pull request there. Edits of the studio page itself are made in a session on `halite-studios`, by its `AGENTS.md`.
- **Hosting:** one Cloudflare Worker named `www` with static assets only (no Worker code), production at `https://www.halitestudios.workers.dev/` (the root of the account subdomain `halitestudios.workers.dev` cannot serve a page; every Worker has its own `<name>.halitestudios.workers.dev`). The Setlist landing page is at `https://www.halitestudios.workers.dev/setlist/`.
- **Deployment by GitHub Actions, as for the app (CEO, 2026-12-19; replaces Workers Builds):** a workflow publishes every merge to `main` to production; every pull request gets a preview `pr-<number>` and the preview is deleted when the pull request closes ([ADR P-0013](../../product/decisions/P-0013-previews-and-prod-on-cloudflare-workers.md) without the tests: a static site has none). The secrets `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` live in `halite-studios`. Previews are `noindex` (Cloudflare adds it on `workers.dev`). It is deployed on its own, separately from the app.
- **Content of the Setlist page:** what Setlist is, who it is for, a few screenshots, the buttons *Open the app* (prod) and *Guide* (the guide of the prod app, [M211](M211-user-guide.md)), how to install, a short FAQ, links to the terms and the privacy notice, the licence and the source. Copy is written by the marketing lead, the look follows [docs/product/design/](../../product/design/); the colours, font and icon are copied from there.
- **Language (CEO, 2026-12-09):** English first, at `/setlist/`; Slovak and Czech come later in [M311](M311-guide-and-landing-translations.md). The page is built ready for them: a `lang` attribute, no hard-coded absolute links and texts apart from the layout. The buttons lead to the app, which picks its own language ([M310](M310-slovak-and-czech.md)).
- **Search:** a good title and description and a section "how it works" may help later; this is not a goal of the first version. No duplicate of the guide.
- **No analytics or cookies at first;** if they come, the privacy notice of [M213](M213-terms-and-privacy.md) changes with them.
- **Who is behind it (CEO, 2026-12-13):** a section *Who makes it*: *Slavomir Hudak · Halite Studios*, the same line as on the About screen of the app. **E-mail is the only feedback channel** (`skippovic@gmail.com`, as in the app); no social channel, form or chat at first.

## Questions for the spec (T-193)

Answered in [landing-page.md](../../product/specs/landing-page.md): the stages in *Stages of publication*, the source link in *Sections* (footer; issues are not a feedback channel), the own domain in *Address and place* and *Stages of publication* (only the canonical link and the two button addresses change).

- The stages of publication in the [inbox](../inbox.md): what must be on the page for stage 2 (friends) and stage 3 (the community)?
- Where the link to the source and the issues goes (the feedback channel is decided: e-mail only, see the scope).
- The own domain stays a later decision ([inbox](../inbox.md)); when it comes, the site and the app move to it.

## Depends on

- [M103](M103-deploy-and-environments.md): the address of the prod app; [M211](M211-user-guide.md): the address of the guide.

## Tasks

T-190 to T-192 prepare the Halite Studios site and do not depend on the spec; T-193 can run beside them. T-194 needs T-190, T-192 and T-193.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-190 | **Halite Studios repository and its small harness:** the CEO creates the public repository `besnik/halite-studios` (the GM offers the form); the GM adds a README, the MIT licence and a short `AGENTS.md` (purpose, English in the repository, structure `/` and one folder per project, plain HTML and CSS without a build, one change = one branch = one pull request, no milestones or planning, who owns which folder); branch protection of `main` by the CEO | standard — a few text files, no code | this milestone, *Scope* | done | [halite-studios#1](https://github.com/besnik/halite-studios/pull/1) |
| T-191 | **Minimal Halite Studios home page** at `/`: the name, one line about the studio and a list of projects (Setlist: the app and its landing page); built in `halite-studios` — prototype first (2–3 variants). Chosen by the CEO from the prototype (2026-12-19): layout D — the centred dark page (the colour of the logo image) with the owner's crystal H logo as an image, and one card per project with a screenshot on a cool grey gradient; the line *Small tools for the things I love doing, by Slavomir Hudak.* Rejected: a light typographic list (B), a dark hero band (C), a terminal look (E) | standard — one static page | this milestone, *Scope* | done | [halite-studios#6](https://github.com/besnik/halite-studios/pull/6), [#300](https://github.com/besnik/setlist/pull/300) |
| T-192 | **Deployment to Cloudflare:** the Worker `www` with static assets (`wrangler.jsonc` in `halite-studios`), GitHub Actions as for the app (deploy of `main`, a preview of every pull request with `noindex`, its deletion on close; the secrets added by the CEO), production at `https://www.halitestudios.workers.dev/`; light QA (deployment). Approved by the CEO in chat (2026-12-19); until T-191 the root serves a placeholder page | standard — configuration only, following the app's Worker | this milestone, *Scope* | done | [halite-studios#3](https://github.com/besnik/halite-studios/pull/3), [#4](https://github.com/besnik/halite-studios/pull/4) |
| T-193 | **Spec of the Setlist landing page** (the rest of this milestone's analysis): sections, copy (marketing lead), screenshots, the look from the design guidelines, the answers to *Questions for the spec*; a spec PR in this repository | standard — writing, no code | — (writes it) | done | [#298](https://github.com/besnik/setlist/pull/298) |
| T-194 | **The Setlist landing page** at `/setlist/` of `halite-studios`, by the spec of T-193 (its files: `setlist/index.html`, `landing.css`, `fonts/`, `images/`); ready for the translations of M311 — prototype first (2–3 variants, the layout candidates A–C of the spec) | standard — one static page by an approved spec; the layout is picked by the CEO from the prototype (B, split hero: CEO, 2026-12-19) | [landing-page.md](../../product/specs/landing-page.md) | done | [halite-studios#5](https://github.com/besnik/halite-studios/pull/5), [#299](https://github.com/besnik/setlist/pull/299) |
| T-195 | **Links to the landing page** from the README of this repository and, if the CEO wants it, from the About screen of the app. CEO (2026-12-19): the About screen gets the *Homepage* link and loses the *Source code* link (the source is linked from the landing page and the guide only) | standard — a link or two | [landing-page.md](../../product/specs/landing-page.md), [settings.md — About and feedback](../../product/specs/settings.md#about-and-feedback-m101) | in-progress | [#303](https://github.com/besnik/setlist/pull/303) |
