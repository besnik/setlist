# M211 — User guide

- **Status:** done — closed 2026-12-19. **Phase 2** (friends; [roadmap](../roadmap.md#phases)).
- **Spec:** [user-guide.md](../../product/specs/user-guide.md); the entrance in [settings.md — About and feedback](../../product/specs/settings.md#about-and-feedback-m101).
- **ADR:** none.

## Goal

A musician can read, in the app and without a network, how to install it, how to keep their songs safe, and how to get ready for a gig.

## Try it

Open *More → About Setlist* and tap the *User guide* card: the guide opens in the same window, with a contents list and seven chapters. Switch on airplane mode and open it again (also at `…/guide`, `…/guide/index.html`); *← Back to Setlist* returns to the app. Print it to get the text on white paper.

## Scope

One static page per language in `app/guide/` (English `index.html` now; Slovak and Czech in [M311](M311-guide-and-landing-translations.md)), released with the app and in its offline copy, without the app's JavaScript; public and indexable on prod, `noindex` on previews. The service worker and the dev server find every page of the app at every form of its address by one rule, and every published page of a preview carries the preview strip. The entrance is a card on the About screen. No chapters for features that are not built (the live room, [M300](M300-live-room.md)).

## Key decisions

- **The guide lives in the app**, not on the landing page (CEO, 2026-12-09): it is released with the app, so it always describes the installed version and opens at a gig without a signal; the landing page ([M212](M212-landing-page.md)) only links to it — no second copy, two copies drift apart.
- **A rule to add after this milestone** (CEO, 2026-12-09): a change that users can see updates the guide in the same pull request; added via `update-harness` to *Definition of done* in [AGENTS.md](../../../AGENTS.md) and [ceo-guide.md](../../harness/ceo-guide.md) (an [inbox](../inbox.md) line until then).
- The entrance on the About screen, the folder with one file per language, the seven chapters, the tone of voice and the look (chapter cards) were decided by the CEO on 2026-12-19; recorded in the [spec](../../product/specs/user-guide.md).

## Depends on

- [M103](M103-deploy-and-environments.md): the final address and the paths of the app.

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-186 | **The guide page and offline**: `app/guide/index.html` with the head, the contents and chapter 1 *Install Setlist*, and `guide.css` in the look chosen by the CEO from a prototype of three (B, chapter cards). The service worker's `pageOf` and `tools/serve.js` answer every form of a page's address by one rule (in place of `START_PAGES`); `tools/build.js` puts the preview strip after `<body>` of every page. Unit tests of the head, the contents links and the strip; e2e tests of offline at each form of the address and of a waiting version; light QA. | hard — a new page, a change of the service worker (risky area) and an open choice of the look | [Where it lives](../../product/specs/user-guide.md#where-it-lives-m211), [Offline](../../product/specs/user-guide.md#offline-m211), [Look](../../product/specs/user-guide.md#look-m211) | done | [#289](https://github.com/besnik/setlist/pull/289) |
| T-187 | **The entrance**: the *User guide* card on the About screen, opening `guide/` in the same window; the CEO rejected a same-window link row (nobody saw it could be tapped) and chose the card from a prototype of four looks; the section below is renamed *Feedback* and the planned *Documentation* row dropped. Unit test of the view; e2e: the card opens the guide, Back returns to About. | standard — one card on an existing screen | [Opening and leaving it](../../product/specs/user-guide.md#opening-and-leaving-it-m211), [settings.md — About and feedback](../../product/specs/settings.md#about-and-feedback-m101) | done | [#290](https://github.com/besnik/setlist/pull/290) |
| T-188 | **The chapters**: chapters 2–7 (Songs and setlists, Keep your songs safe, Sync between devices, Before a gig, What Setlist does not do, Help and feedback) in the agreed tone of voice, names of buttons and screens checked against the specs; text and markup only. The unit test checks that every contents link has its heading. The line that Google sign-in is still in testing goes when [M214](M214-google-production.md) is done. | standard — text in the structure of T-186 | [Contents](../../product/specs/user-guide.md#contents-m211), [Tone of voice](../../product/specs/user-guide.md#tone-of-voice-m211) | done | [#291](https://github.com/besnik/setlist/pull/291) |

## Architecture review

Engineering lead, 2026-12-19: the guide fits `ARCHITECTURE.md`; a new page or language is one `.html` file and its `FILES` entry, with no change of the service worker, the dev server or the build; three e2e tests, each for a flow only a browser shows. Findings: the service worker and the dev server differ when a page and a folder share a name ([tech-debt](../tech-debt.md); no such pair is planned), and the guide copies the contact address of `feedback-mail.js` and shares the class `.guide-card` with the About screen — cleanup task T-189 (approved by the CEO) in [M311](M311-guide-and-landing-translations.md).
