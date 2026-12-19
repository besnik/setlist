# M311 — Guide and landing page in Slovak and Czech

- **Status:** not started — only the outline is written (CEO, 2026-12-09). The analysis and the tasks are made when the milestone starts.
- **Spec:** none yet. It is the translation of texts; the guide's spec (if any) gets a language section.
- **ADR:** none expected.
- **Order:** **Phase 3** (the Facebook group; [roadmap](../roadmap.md#phases)), after [M310](M310-slovak-and-czech.md). The guide and the landing page are written in English first ([M211](M211-user-guide.md), [M212](M212-landing-page.md)).

## Goal

The guide, the landing page and the legal pages can be read in Slovak and Czech, so the first users — Slovak and Czech colleagues — meet the app in their own language.

## Outline

Agreed in chat (CEO, 2026-12-09):

- **Only text is translated.** English is final first, so nothing is translated twice; the structure was prepared for more languages in M211 and M212 (the `lang` attribute, no hard-coded absolute links, texts apart from the layout).
- **The landing page:** English stays at the root (`/`); Slovak at `/sk/` and Czech at `/cs/`, with a visible language switch and `hreflang` links for search engines. No automatic redirect by the browser's language (it annoys users and confuses search engines).
- **The guide in the app:** one file per language in `app/guide/` (`index.html` for English at `…/guide/`, `sk.html` at `…/guide/sk`, `cs.html` at `…/guide/cs`; [user-guide.md — Languages](../../product/specs/user-guide.md#languages-m211)), chosen by the language of the app ([M310](M310-slovak-and-czech.md)); all of them are in the service worker's file list, so they open offline.
- **The legal pages** ([M213](M213-terms-and-privacy.md)): M213 makes them only in English; the Slovak and the Czech versions are made here, together, at the latest before stage 3 (CEO, 2026-12-19), by the pattern of [terms-and-privacy.md — Languages](../../product/specs/terms-and-privacy.md#languages-m213). The lawyer's check of M213 (recommended before stage 3) reads the English and the Slovak text together.
- **The translations** are drafted by an agent and read by native speakers: the CEO for Slovak, a Czech colleague for Czech (an action for the CEO).
- **A check:** the language files of the guide have the same headings, and every page has its `lang` and its `hreflang` pair.
- **Three copies of the text must be kept in step.** A change of the English text of the guide or the landing page afterwards means a change of the two translations; keep both short.

## Questions for the analysis

- Which language does the root of the landing page show by default (English, or Slovak because of the first users)?
- Who checks the Czech legal texts (Czech consumer law may need its own look)?
- Is the Czech landing page needed at the start, or does Slovak come first?

## Depends on

- [M211](M211-user-guide.md), [M212](M212-landing-page.md) and [M213](M213-terms-and-privacy.md): the English texts are final.
- [M310](M310-slovak-and-czech.md): the language of the app chooses the guide.

## Tasks

The translation tasks get IDs when the CEO approves the spec. Cleanup from the M211 architecture review:

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-189 | **Guide cleanup** (from the M211 review, approved by the CEO 2026-12-19): `tests/app/unit/user-guide.test.js` checks every `guide/*.html` page (not only `index.html`) and that each contains `FEEDBACK_ADDRESS`, the feedback subject and `SOURCE_CODE_URL` of `domain/feedback-mail.js`, so a change of the address cannot leave a guide stale; the chapter card class in `guide/guide.css` is renamed so `.guide-card` means only the About entrance. No change of behavior or look | standard — one unit test and a class rename | [user-guide.md — Contents](../../product/specs/user-guide.md#contents-m211) | approved | — |
