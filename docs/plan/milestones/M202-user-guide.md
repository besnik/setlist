# M202 — User guide

- **Status:** not started — only the outline is written (CEO, 2026-12-09). The analysis, the spec and the tasks are made when the milestone starts.
- **Spec:** none yet.
- **ADR:** none expected.

## Goal

A musician can read, in the app and without a network, how to install it, how to keep their songs safe, and how to get ready for a gig.

## Outline

Agreed in chat (CEO, 2026-12-09):

- **The guide lives in the app** (`app/guide.html`), not on the landing page, and is released with the app. A preview has the guide of its branch and the prod app the prod guide; there is no version switch, because the app updates itself and the guide always matches the installed version. An optional line says which version it applies to.
- **Offline:** the guide is in the service worker's file list, so it opens at a gig without a signal. It must not be answered as the start page (the service worker maps `./` to `index.html`) and must not need the app's JavaScript, so it works even when the app fails. A risky area (offline and updates): light QA.
- **Public and indexable on prod:** it is plain static HTML with a good `<title>`, a description and headings; previews are `noindex` ([M103](M103-deploy-and-environments.md)). The landing page ([M203](M203-landing-page.md)) links to it. No second copy on the landing page: two copies drift apart.
- **First content:** install on the home screen (Android, iPhone), the backup and restore of [M008](M008-import-export.md), a checklist before a gig (open the setlist, check it, keep a backup or a paper copy), and what the app does not do. Chapters for sync ([M104](M104-sync.md), including connecting Google Drive) and the room ([M300](M300-live-room.md)) come with those features.
- **Languages:** English first, built ready for more: a `lang` attribute, no hard-coded absolute links and texts apart from the layout; one file per language later (`guide.html`, `guide.sk.html`, `guide.cs.html`). Slovak and Czech come in [M311](M311-guide-and-landing-translations.md), chosen by the language of the app ([M310](M310-slovak-and-czech.md)).
- **Entrance:** a link in *Settings*. Its look reuses the styles of the app.
- **A rule to add after this milestone** (via `update-harness`, not before the file exists): a change that users can see updates the guide in the same pull request; *Definition of done* in [AGENTS.md](../../../AGENTS.md) and [ceo-guide.md](../../harness/ceo-guide.md) are updated with it.

## Questions for the analysis

- One page with chapters, or one file per language?
- Does the guide need the app's version, and where does it read it (the service worker answers a `version` message)?
- Do the terms and the privacy notice of [M204](M204-terms-and-privacy.md) live next to the guide (GM recommendation) or on the landing page?

## Depends on

- [M103](M103-deploy-and-environments.md): the guide needs the final address and the paths of the app.

## Tasks

None yet. IDs are given when the CEO approves the spec.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
