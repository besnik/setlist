# M17 — Landing page

- **Status:** not started — only the outline is written (CEO, 2026-12-09). The analysis, the copy and the tasks are made when the milestone starts.
- **Spec:** none yet. It is a marketing page, not a feature of the app.
- **ADR:** none expected.

## Goal

A visitor who hears about Setlist finds a page that says what the app is, shows it and gives two clear buttons: open the app, and read the guide.

## Outline

Agreed in chat (CEO, 2026-12-09):

- **A separate repository** (public, minimal: a README, the licence and the site; none of this repository's harness). The work is planned in this repository (the milestone); the page is built in the other one. The GM adds that repository to a session when the work starts.
- **Hosting:** a third Cloudflare Pages project connected **directly to that repository** (no workflow, no secret). Every branch and pull request gets its own preview address automatically, so a second landing environment is not needed. It is deployed on its own, separately from the app.
- **Content:** what Setlist is, who it is for, a few screenshots, the buttons *Open the app* (prod) and *Guide* (the guide of the prod app, [M16](M16-user-guide.md)), how to install, a short FAQ, links to the terms and the privacy notice, the licence and the source. Copy is written by the marketing lead, the look follows [docs/product/design/](../../product/design/); the colours, font and icon are copied from there.
- **Language variants (CEO, 2026-12-09):** the first users are Slovak and Czech colleagues, so the page comes in Slovak (`/sk/`), Czech (`/cs/`) and English (`/en/`), with a visible language switch and `hreflang` links for search engines. No automatic redirect by the browser's language (it annoys users and confuses search engines): the root address shows one default language (Slovak, to be confirmed) and offers the switch. Slovak first; Czech and English follow, and a missing variant is not a blocker for stage 2. Three copies of the text must be kept in step, so the copy stays short. The buttons lead to the app, which picks its own language ([M22](M22-slovak-and-czech.md)).
- **Search:** a good title and description and a section "how it works" may help later; this is not a goal of the first version. No duplicate of the guide.
- **No analytics or cookies at first;** if they come, the privacy notice of [M18](M18-terms-and-privacy.md) changes with them.
- **Removes `site/` from this repository** when the page goes live (with [M15](M15-deploy-and-environments.md)).

## Questions for the analysis

- The stages of publication in the [inbox](../inbox.md): what must be on the page for stage 2 (friends) and stage 3 (the community)?
- A feedback channel (one, at first) and where the link to the source and the issues goes.
- The domain: the page on the root domain and the app on `app.` ([M15](M15-deploy-and-environments.md)).

## Depends on

- [M15](M15-deploy-and-environments.md): the address of the prod app; [M16](M16-user-guide.md): the address of the guide.

## Tasks

None yet. IDs are given when the CEO approves the spec.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
