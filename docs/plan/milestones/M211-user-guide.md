# M211 — User guide

- **Status:** in progress — analysis and spec written, open questions decided by the CEO (2026-12-19); merging the spec PR approves the spec and the tasks. **Phase 2** (friends; [roadmap](../roadmap.md#phases)).
- **Spec:** [user-guide.md](../../product/specs/user-guide.md); the entrance in [settings.md — About and feedback](../../product/specs/settings.md#about-and-feedback-m101).
- **ADR:** none expected.

## Goal

A musician can read, in the app and without a network, how to install it, how to keep their songs safe, and how to get ready for a gig.

## Outline

Agreed in chat (CEO, 2026-12-09):

- **The guide lives in the app** (`app/guide.html`; *analysis: the folder `app/guide/`*), not on the landing page, and is released with the app. A preview has the guide of its branch and the prod app the prod guide; there is no version switch, because the app updates itself and the guide always matches the installed version. An optional line says which version it applies to.
- **Offline:** the guide is in the service worker's file list, so it opens at a gig without a signal. It must not be answered as the start page (the service worker maps `./` to `index.html`) and must not need the app's JavaScript, so it works even when the app fails. A risky area (offline and updates): light QA.
- **Public and indexable on prod:** it is plain static HTML with a good `<title>`, a description and headings; previews are `noindex` ([M103](M103-deploy-and-environments.md)). The landing page ([M212](M212-landing-page.md)) links to it. No second copy on the landing page: two copies drift apart.
- **First content:** install on the home screen (Android, iPhone), the backup and restore of [M008](M008-import-export.md), a checklist before a gig (open the setlist, check it, keep a backup or a paper copy), and what the app does not do. Chapters for sync ([M104](M104-sync.md), including connecting Google Drive) and the room ([M300](M300-live-room.md)) come with those features.
- **Languages:** English first, built ready for more: a `lang` attribute, no hard-coded absolute links and texts apart from the layout; one file per language later (`guide.html`, `guide.sk.html`, `guide.cs.html`; *CEO, 2026-12-19: in the folder `app/guide/` instead — `index.html`, `sk.html`, `cs.html`*). Slovak and Czech come in [M311](M311-guide-and-landing-translations.md), chosen by the language of the app ([M310](M310-slovak-and-czech.md)).
- **Entrance:** a link in *Settings*. Its look reuses the styles of the app. *(CEO, 2026-12-19: on the About screen instead, not in Settings.)*
- **A rule to add after this milestone** (via `update-harness`, not before the file exists): a change that users can see updates the guide in the same pull request; *Definition of done* in [AGENTS.md](../../../AGENTS.md) and [ceo-guide.md](../../harness/ceo-guide.md) are updated with it.

## Questions for the analysis

Answered in the analysis (2026-12-19); details in the spec:

- **One page with chapters, or one file per language?** Both: one page per language, each with all chapters and a contents list, all in the folder `app/guide/`: English `index.html` at `…/guide/` now, `sk.html` at `…/guide/sk` and `cs.html` at `…/guide/cs` in M311 (CEO, 2026-12-19). The look in one shared style sheet `guide/guide.css`.
- **Does the guide need the app's version?** No: it is stored in the same offline copy as the app, so it always describes the running version; a version line would need the app's JavaScript, which the guide must not need.
- **Terms and privacy next to the guide?** Yes, already agreed in [M213](M213-terms-and-privacy.md) (CEO, 2026-12-09): static pages of the app.
- **Found in the analysis:** Cloudflare serves a page at its clean address and redirects the other forms (`/index.html` → `/`), so the service worker answers every form of a page's address by one rule; the guide opens in the same window, because a new tab of an iPhone home screen app opens Safari, which has no offline copy; the About screen already reserved a *Documentation* row for it.
- **Decided by the CEO (2026-12-19):** the entrance on the About screen, the folder `app/guide/` with one file per language, and the seven chapters, and the tone of voice: a friend from the band, clear first, a dry joke now and then ([spec](../../product/specs/user-guide.md#open-questions)).

## Depends on

- [M103](M103-deploy-and-environments.md): the guide needs the final address and the paths of the app.

## Tasks

Order: T-186, then T-187 and T-188 (in either order).

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-186 | **The guide page and offline** — prototype first (2–3 variants of the look). `app/guide/index.html` with the head (CSP, `lang`, title, description, canonical, theme), the *Back to Setlist* link, the contents and the first chapter *Install Setlist* in the agreed tone of voice; `app/guide/guide.css` (and print); both in `FILES` of `sw.js`, which answers every form of a page's address (`/guide/`, `/guide`, `/guide/index.html`) by one rule in place of `START_PAGES`; `tools/serve.js` follows the same rule; `tools/build.js` puts the preview strip into every published `.html` page (insertion point generalized, it needs no `<main id="app">`). Unit tests (the head, the contents links, the strip only on a preview); e2e in `offline.spec.js` (offline at each form of the address and with a query, app → guide → app keeps the version, a waiting new version does not change the guide before the next start). `ARCHITECTURE.md` updated. Light QA (offline and updates) | hard — a new page, a change of the service worker (risky area) and an open choice of the look | [Where it lives](../../product/specs/user-guide.md#where-it-lives-m211), [Offline](../../product/specs/user-guide.md#offline-m211), [Look](../../product/specs/user-guide.md#look-m211), [Languages](../../product/specs/user-guide.md#languages-m211), [Search engines](../../product/specs/user-guide.md#search-engines-m211), [Security](../../product/specs/user-guide.md#security-m211) | done | [#289](https://github.com/besnik/setlist/pull/289) |
| T-187 | **The entrance** — the *User guide* card between the app card and the section *Feedback* (renamed from *Help and feedback*) of the About screen (`ui/views/about-view.js`, `about-screen.css`), opening `guide/` in the same window (no `target`); look chosen by the CEO from a prototype; the planned *Documentation* row dropped from `about-view.js` and `tests/app/unit/about-view.test.js`. E2e: the card opens the guide, Back returns to About | standard — one card on an existing screen | [Opening and leaving it](../../product/specs/user-guide.md#opening-and-leaving-it-m211), [settings.md — About and feedback](../../product/specs/settings.md#about-and-feedback-m101) | done | [#290](https://github.com/besnik/setlist/pull/290) |
| T-188 | **The chapters** — the text of chapters 2–7 in `guide/index.html` (Songs and setlists, Keep your songs safe, Sync, Before a gig, What Setlist does not do, Help and feedback), in the agreed tone of voice, names of buttons and screens checked against the app; the contents updated. Only text and markup, no new style | standard — text in the structure of T-186 | [Contents](../../product/specs/user-guide.md#contents-m211), [Tone of voice](../../product/specs/user-guide.md#tone-of-voice-m211) | done | [#291](https://github.com/besnik/setlist/pull/291) |
