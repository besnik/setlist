# M311 — Guide and landing page in Slovak and Czech

- **Status:** in-progress
- **Spec:** [user-guide.md — Languages](../../product/specs/user-guide.md#languages-m311), [terms-and-privacy.md — Languages](../../product/specs/terms-and-privacy.md#languages-m311), [landing-page.md — Languages](../../product/specs/landing-page.md#languages)
- **ADR:** none.
- **Order:** **Phase 3** (the Facebook group; [roadmap](../roadmap.md#phases)), after [M310](M310-slovak-and-czech.md).

## Goal

The guide, the landing page and the page *Terms and privacy* can be read in Slovak and Czech, so the first users — Slovak and Czech colleagues — meet the app in their own language.

## Decided by the CEO

2026-12-09 and 2026-12-19:

- Only text is translated; the structure was prepared in M211–M213. One file per language.
- The translations are drafted by an agent and read by native speakers: the CEO for Slovak, a Czech colleague for Czech.

2026-12-25:

- Slovak and Czech are both made in this milestone; neither is postponed.
- A guide, *Terms and privacy* or landing page opened by its plain address is in English, with a visible switch and no redirect. The Slovak and the Czech landing page link their own guide. Rejected: a redirect by the app's or the browser's language (it needs a script, annoys who wants another language and confuses search engines).
- The landing page keeps English at `/setlist/`; the others are at `/setlist/sk/` and `/setlist/cs/`. (The outline of 2026-12-09 said `/`, `/sk/` and `/cs/`: from before the site had one folder per project.)
- The Slovak and the Czech landing page get screenshots of the app in their language.
- Given the versions of *Terms and privacy* differ, the English one applies.

The studio home page of Halite Studios stays in English.

## Tasks

In this order. T-274 first: the others use its switch and its addresses. T-275 and T-276 can swap. T-277 is merged only after T-274, T-275 and T-276 are on prod, because it links their pages; T-278 and T-279 follow it. Each translation is read by its native speaker before its pull request is merged, in a private table beside the English text, as in M310.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-274 | **Terms and privacy in Slovak and Czech, and the languages of the static pages:** `terms/sk.html` and `terms/cs.html`; the sentence that the English version applies and the new date in all three; the language switch — prototype first (2–3 variants); *Back* not counting the switch (`back-link.js`); the app opens the page in the language shown (the code from `ui/texts.js`, one pure function for the address); `hreflang` links and their exception in `tools/check.js`; the offline list; unit tests; `ARCHITECTURE.md` (the terms pages, the switch, the address function, and the translated pages in *How to add a language*) | hard — a new mechanism that the other tasks use, offline files, an open design choice (*Back* and the look) | [terms-and-privacy.md — Languages](../../product/specs/terms-and-privacy.md#languages-m311), [user-guide.md — Languages](../../product/specs/user-guide.md#languages-m311) | done | [#404](https://github.com/besnik/setlist/pull/404) |
| T-275 | **The guide in Slovak:** `guide/sk.html`, opened from the app in Slovak, linking the Slovak *Terms and privacy*; the switch and the `hreflang` links on the English guide; the names of the Slovak Chrome, Edge and Safari checked on their help pages; the test of the offline list; the sentences in the English guide and the README that say the guide is in English for now | standard — a text in the pattern of T-274 | [user-guide.md — Languages](../../product/specs/user-guide.md#languages-m311) | done | [#405](https://github.com/besnik/setlist/pull/405) |
| T-276 | **The guide in Czech:** `guide/cs.html`, the same; the guides and the README say that the guide is in all languages of the app | standard — the pattern of T-275 | [user-guide.md — Languages](../../product/specs/user-guide.md#languages-m311) | done | [#406](https://github.com/besnik/setlist/pull/406) |
| T-277 | **The landing page in Slovak and Czech** (repository `halite-studios`): `setlist/sk/` and `setlist/cs/`, the switch, the `hreflang` links, the links to the guide and the terms in the language of the page; the question *Which languages?* on all three. The Android line of *Install* names the menu of Chrome as the guide does (*Install and create shortcut*, T-275). The English screenshots until T-278 | standard — a copied page with other texts; the look of the switch comes from T-274 | [landing-page.md — Languages](../../product/specs/landing-page.md#languages) | done | [halite-studios#12](https://github.com/besnik/halite-studios/pull/12) |
| T-278 | **Screenshots of the landing page in Slovak and Czech** (repository `halite-studios`): six screens per language, in the frame and the sizes of the English ones; the room screens need the local server. **Also the name in the logo of Halite Studios** (CEO, 2026-12-25), in a pull request of its own, because it changes the studio home page: the text under the logo in `index.html` is *Studios*, not *Studio*. The crystal H and the icons stay: of three versions the CEO chose the middle one, which is the one on the site (rejected: a lighter, bluer one and a darker, narrower one) | standard — images only | [landing-page.md — Screenshots](../../product/specs/landing-page.md#screenshots) | done | [halite-studios#13](https://github.com/besnik/halite-studios/pull/13), [halite-studios#14](https://github.com/besnik/halite-studios/pull/14) |
| T-279 | **Homepage in the app's language:** the *Homepage* row of the About screen opens the landing page in the language shown, by the function of T-274; after T-277 is published | standard — one address | [settings.md — About and feedback](../../product/specs/settings.md#about-and-feedback-m101) | done | [#409](https://github.com/besnik/setlist/pull/409) |

Cleanup from the M211 architecture review:

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-189 | **Guide cleanup** (from the M211 review, approved by the CEO 2026-12-19): `tests/app/unit/user-guide.test.js` checks every `guide/*.html` page (not only `index.html`) and that each contains `FEEDBACK_ADDRESS`, the feedback subject and `SOURCE_CODE_URL` of `domain/feedback-mail.js`, so a change of the address cannot leave a guide stale; the chapter card class in `guide/guide.css` is renamed (also in `terms/index.html`, M213 review) so `.guide-card` means only the About entrance. No change of behavior or look | standard — one unit test and a class rename | [user-guide.md — Contents](../../product/specs/user-guide.md#contents-m211) | done | [#381](https://github.com/besnik/setlist/pull/381) |

Cleanup from the M310 architecture review (approved by the CEO, 2026-12-25):

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-272 | **Texts cleanup:** a key written twice in a dictionary is found by the unit test that already goes through every language (`tests/app/unit/dictionaries.test.js`; it reads the file as text, because an import keeps only the last of the two), and the same rule for English alone leaves `tools/check-texts.js`, so it has one home (CEO, 2026-12-25); the spec and `ARCHITECTURE.md` say so; `artistName` moves from `ui/components/artist-name.js` to `ui/wording/`, as it returns plain text. No change of behavior | standard — a rule moved into an existing test and a file move | [languages.md — Checks](../../product/specs/languages.md#checks-m310) | done | [#402](https://github.com/besnik/setlist/pull/402) |
| T-273 | **Tests of the static pages ready for translations**, before the first translated page: `user-guide.test.js` takes the word *Back* and the e-mail subject from the dictionary of the page's language; `terms-page.test.js` checks every page of `terms/`; every guide has the chapter anchors of the English one, in the same order; every name in `<em>` of a guide is a text of the app in that language, with a short list of exceptions (names of the browser and the phone) | standard — unit tests only | [user-guide.md — Contents](../../product/specs/user-guide.md#contents-m211) | done | [#402](https://github.com/besnik/setlist/pull/402) |
