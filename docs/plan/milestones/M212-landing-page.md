# M212 — Landing page

- **Status:** not started — only the outline is written (CEO, 2026-12-09). The analysis, the copy and the tasks are made when the milestone starts.
- **Spec:** none yet. It is a marketing page, not a feature of the app.
- **ADR:** none expected.

## Goal

A visitor who hears about Setlist finds a page that says what the app is, shows it and gives two clear buttons: open the app, and read the guide.

## Outline

Agreed in chat (CEO, 2026-12-09):

- **A separate repository** (public, minimal: a README, the licence and the site; none of this repository's harness). The work is planned in this repository (the milestone); the page is built in the other one. The GM adds that repository to a session when the work starts.
- **Hosting:** a third Cloudflare Pages project connected **directly to that repository** (no workflow, no secret). Every branch and pull request gets its own preview address automatically, so a second landing environment is not needed. It is deployed on its own, separately from the app.
- **Content:** what Setlist is, who it is for, a few screenshots, the buttons *Open the app* (prod) and *Guide* (the guide of the prod app, [M211](M211-user-guide.md)), how to install, a short FAQ, links to the terms and the privacy notice, the licence and the source. Copy is written by the marketing lead, the look follows [docs/product/design/](../../product/design/); the colours, font and icon are copied from there.
- **Language (CEO, 2026-12-09):** English first, at the root (`/`); Slovak and Czech come later in [M311](M311-guide-and-landing-translations.md) as `/sk/` and `/cs/`. The page is built ready for them: a `lang` attribute, no hard-coded absolute links and texts apart from the layout. The buttons lead to the app, which picks its own language ([M310](M310-slovak-and-czech.md)). The first users are Slovak and Czech colleagues, so the translations come before the app is shared with people.
- **Search:** a good title and description and a section "how it works" may help later; this is not a goal of the first version. No duplicate of the guide.
- **No analytics or cookies at first;** if they come, the privacy notice of [M213](M213-terms-and-privacy.md) changes with them.

- **Who is behind it (CEO, 2026-12-13):** a section *Kto to robí* (*Who makes it*): *Slavomir Hudak · Halite Studios*, the same line as on the About screen of the app. **E-mail is the only feedback channel** (`skippovic@gmail.com`, as in the app); no social channel, form or chat at first.

## Questions for the analysis

- The stages of publication in the [inbox](../inbox.md): what must be on the page for stage 2 (friends) and stage 3 (the community)?
- Where the link to the source and the issues goes (the feedback channel is decided: e-mail only, see the outline).
- The domain: the page on the root domain and the app on `app.` ([M103](M103-deploy-and-environments.md)).

## Depends on

- [M103](M103-deploy-and-environments.md): the address of the prod app; [M211](M211-user-guide.md): the address of the guide.

## Tasks

None yet. IDs are given when the CEO approves the spec.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
