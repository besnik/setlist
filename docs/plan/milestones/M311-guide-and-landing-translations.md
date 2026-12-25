# M311 — Guide and landing page in Slovak and Czech

- **Status:** not started — only the outline is written (CEO, 2026-12-09). The analysis and the tasks are made when the milestone starts.
- **Spec:** none yet. It is the translation of texts; the guide's spec (if any) gets a language section.
- **ADR:** none expected.
- **Order:** **Phase 3** (the Facebook group; [roadmap](../roadmap.md#phases)), after [M310](M310-slovak-and-czech.md). The guide and the landing page are written in English first ([M211](M211-user-guide.md), [M212](M212-landing-page.md)).

## Goal

The guide, the landing page and the page *Terms and privacy* can be read in Slovak and Czech, so the first users — Slovak and Czech colleagues — meet the app in their own language.

## Outline

Agreed in chat (CEO, 2026-12-09):

- **Only text is translated.** English is final first, so nothing is translated twice; the structure was prepared for more languages in M211 and M212 (the `lang` attribute, no hard-coded absolute links, texts apart from the layout).
- **The landing page:** English stays at the root (`/`); Slovak at `/sk/` and Czech at `/cs/`, with a visible language switch and `hreflang` links for search engines. No automatic redirect by the browser's language (it annoys users and confuses search engines).
- **The guide in the app:** one file per language in `app/guide/` (`index.html` for English at `…/guide/`, `sk.html` at `…/guide/sk`, `cs.html` at `…/guide/cs`; [user-guide.md — Languages](../../product/specs/user-guide.md#languages-m211)), chosen by the language of the app ([M310](M310-slovak-and-czech.md)); all of them are in the service worker's file list, so they open offline.
- **The page *Terms and privacy*** ([M213](M213-terms-and-privacy.md)): M213 makes it only in English; the Slovak and the Czech versions are made here, together, at the latest before stage 3 (CEO, 2026-12-19), as `terms/sk.html` and `terms/cs.html` ([terms-and-privacy.md — Language](../../product/specs/terms-and-privacy.md#language-m213)).
- **The translations** are drafted by an agent and read by native speakers: the CEO for Slovak, a Czech colleague for Czech (an action for the CEO).
- **A check:** the language files of the guide have the same headings, and every page has its `lang` and its `hreflang` pair.
- **Three copies of the text must be kept in step.** A change of the English text of the guide or the landing page afterwards means a change of the two translations; keep both short.

## Questions for the analysis

- Which language does the root of the landing page show by default (English, or Slovak because of the first users)?
- Is the Czech landing page needed at the start, or does Slovak come first?
- In which language does the guide open, and how does the reader change it (CEO, 2026-12-25)? The same answer for *Terms and privacy*. From the app it follows the app's language (outline above), and with *Automatic* so the browser's. Open is a guide opened without the app (a link, a search engine, the landing page):
  - (a) `…/guide/` is English, with a visible switch English · Slovenčina · Čeština on every page; the Slovak and the Czech landing page link their own guide. No redirect, as on the landing page (the GM's recommendation);
  - (b) `…/guide/` opens by the language chosen in the app, else by the browser, with the same switch; it needs a script with a redirect, and a link to the English guide must then say so.

## For the analysis

- From the M310 review: `ui/views/about-view.js` has the addresses `guide/` and `terms/` written in, and `ui/texts.js` does not export the language shown. Recommended: export it and build both addresses in one pure function, so the pages need no redirect. The service worker, the dev server and `back-link.js` handle `guide/sk` and `terms/sk` already.

## Depends on

- [M211](M211-user-guide.md), [M212](M212-landing-page.md) and [M213](M213-terms-and-privacy.md): the English texts are final.
- [M310](M310-slovak-and-czech.md): the language of the app chooses the guide.

## Tasks

The translation tasks get IDs when the CEO approves the spec. Cleanup from the M211 architecture review:

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-189 | **Guide cleanup** (from the M211 review, approved by the CEO 2026-12-19): `tests/app/unit/user-guide.test.js` checks every `guide/*.html` page (not only `index.html`) and that each contains `FEEDBACK_ADDRESS`, the feedback subject and `SOURCE_CODE_URL` of `domain/feedback-mail.js`, so a change of the address cannot leave a guide stale; the chapter card class in `guide/guide.css` is renamed (also in `terms/index.html`, M213 review) so `.guide-card` means only the About entrance. No change of behavior or look | standard — one unit test and a class rename | [user-guide.md — Contents](../../product/specs/user-guide.md#contents-m211) | done | [#381](https://github.com/besnik/setlist/pull/381) |

Cleanup from the M310 architecture review (approved by the CEO, 2026-12-25):

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-272 | **Texts cleanup:** a key written twice in a dictionary is found by the unit test that already goes through every language (`tests/app/unit/dictionaries.test.js`; it reads the file as text, because an import keeps only the last of the two), and the same rule for English alone leaves `tools/check-texts.js`, so it has one home (CEO, 2026-12-25); the spec and `ARCHITECTURE.md` say so; `artistName` moves from `ui/components/artist-name.js` to `ui/wording/`, as it returns plain text. No change of behavior | standard — a rule moved into an existing test and a file move | [languages.md — Checks](../../product/specs/languages.md#checks-m310) | done | [#402](https://github.com/besnik/setlist/pull/402) |
| T-273 | **Tests of the static pages ready for translations**, before the first translated page: `user-guide.test.js` takes the word *Back* and the e-mail subject from the dictionary of the page's language; `terms-page.test.js` checks every page of `terms/`; every guide has the chapter anchors of the English one, in the same order; every name in `<em>` of a guide is a text of the app in that language, with a short list of exceptions (names of the browser and the phone) | standard — unit tests only | [user-guide.md — Contents](../../product/specs/user-guide.md#contents-m211) | done | [#402](https://github.com/besnik/setlist/pull/402) |
