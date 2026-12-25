# M311 — Guide and landing page in Slovak and Czech

- **Status:** done — outline 2026-12-09, spec PR [#403](https://github.com/besnik/setlist/pull/403) 2026-12-25, approved by the CEO; tasks done 2026-12-24 and 2026-12-25. **Phase 3** (the Facebook group; [roadmap](../roadmap.md#phases)).
- **Spec:** [user-guide.md — Languages](../../product/specs/user-guide.md#languages-m311), [terms-and-privacy.md — Languages](../../product/specs/terms-and-privacy.md#languages-m311), [landing-page.md — Languages](../../product/specs/landing-page.md#languages)
- **ADR:** none.

## Goal

The guide, the landing page and the page *Terms and privacy* can be read in Slovak and Czech, so the first users — Slovak and Czech colleagues — meet the app in their own language.

## Try it

On prod (`https://setlist.halitestudios.workers.dev/`), with the app in Slovak: More → **About Setlist** → *User guide*, *Terms and privacy* and *Homepage* open in Slovak. The switch at the top of each page changes its language, and *Back* in the guide still leads to the About screen. The landing page for a Slovak or Czech post: `https://www.halitestudios.workers.dev/setlist/sk/` and `…/setlist/cs/`.

## Scope

- The three pages in English, Slovak and Czech, one file per language, with a language switch; the app opens them in the language it shows.
- The landing page shows screenshots of the app in the language of the page.
- Not in this milestone: the studio home page of Halite Studios stays in English; further languages ([out of scope](../../product/specs/languages.md#out-of-scope)).

## Key decisions

Not recorded elsewhere (the rest is in the specs):

- Slovak and Czech are both made in this milestone; neither is postponed (CEO, 2026-12-25).
- Only text is translated; the structure was prepared in M211–M213 (CEO, 2026-12-09 and 2026-12-19).
- The translations are drafted by an agent and read by native speakers: the CEO for Slovak, a Czech colleague of the CEO for Czech (CEO, 2026-12-09 and 2026-12-19). They read a private table beside the English text, before the pull request was merged.
- No redirect by the app's or the browser's language: it needs a script, annoys who wants another language and confuses search engines (CEO, 2026-12-25).
- The logo of Halite Studios keeps the crystal H and the icons that are on the site (CEO, 2026-12-25; rejected: a lighter, bluer one and a darker, narrower one).

## Architecture review

Engineering lead, 2026-12-25: M311 fits the architecture and there is nothing to refactor — the addresses, the translations and the switch each have one home, and unit tests compare the pages with it; no new e2e test. Fixed in the close PR, documents only: stale lines of `ARCHITECTURE.md` and `tech-debt.md`, the missing steps of *How to add a language*, and a list of the places that change with an own domain ([ARCHITECTURE.md — Addresses](../../../ARCHITECTURE.md#addresses)). No cleanup task.

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-274 | **Terms and privacy in Slovak and Czech, and the languages of the static pages:** the two translations, the sentence that the English version applies, the language switch (look chosen by the CEO from a prototype), *Back* that does not count the switch, and the page opened in the language the app shows. Unit tests compare the pages, the switch and the `hreflang` links with the app's list of languages | hard — a new mechanism that the other tasks use, offline files, an open design choice (*Back* and the look) | [terms-and-privacy.md — Languages](../../product/specs/terms-and-privacy.md#languages-m311), [user-guide.md — Languages](../../product/specs/user-guide.md#languages-m311) | done | [#404](https://github.com/besnik/setlist/pull/404) |
| T-275 | **The guide in Slovak**, opened from the app in Slovak and stored for offline use. The menu item of Chrome on Android got its present name (*Install and create shortcut*) in the English guide too | standard — a text in the pattern of T-274 | [user-guide.md — Languages](../../product/specs/user-guide.md#languages-m311) | done | [#405](https://github.com/besnik/setlist/pull/405) |
| T-276 | **The guide in Czech**, the same; the guides and the README say that the guide is in all languages of the app | standard — the pattern of T-275 | [user-guide.md — Languages](../../product/specs/user-guide.md#languages-m311) | done | [#406](https://github.com/besnik/setlist/pull/406) |
| T-277 | **The landing page in Slovak and Czech** (repository `halite-studios`), with the switch, links to the guide and the terms in the language of the page, and the question *Which languages?* on all three. Checked in Chromium from 320 px | standard — a copied page with other texts; the look of the switch comes from T-274 | [landing-page.md — Languages](../../product/specs/landing-page.md#languages) | done | [halite-studios#12](https://github.com/besnik/halite-studios/pull/12) |
| T-278 | **Screenshots of the landing page in Slovak and Czech** (repository `halite-studios`): six screens per language, in the frame and the sizes of the English ones. Also the name under the logo of the studio home page: *Studios*, not *Studio* (CEO, 2026-12-25) | standard — images only | [landing-page.md — Screenshots](../../product/specs/landing-page.md#screenshots) | done | [halite-studios#13](https://github.com/besnik/halite-studios/pull/13), [halite-studios#14](https://github.com/besnik/halite-studios/pull/14) |
| T-279 | **Homepage in the app's language:** the *Homepage* row of the About screen opens the landing page in the language shown. Unit tests check the address in each language | standard — one address | [settings.md — About and feedback](../../product/specs/settings.md#about-and-feedback-m101) | done | [#409](https://github.com/besnik/setlist/pull/409) |

Cleanup from the M211 architecture review (approved by the CEO, 2026-12-19):

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-189 | **Guide cleanup:** the unit test goes through every page of the guide and checks its contact address, feedback subject and source link; the chapter card class is renamed, so `.guide-card` means only the About entrance. No change of behavior or look | standard — one unit test and a class rename | [user-guide.md — Contents](../../product/specs/user-guide.md#contents-m211) | done | [#381](https://github.com/besnik/setlist/pull/381) |

Cleanup from the M310 architecture review (approved by the CEO, 2026-12-25):

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-272 | **Texts cleanup:** a key written twice in a dictionary is found by one unit test for every language, English too (CEO, 2026-12-25), no longer by `tools/check-texts.js`; `artistName` moved to `ui/wording/`. No change of behavior | standard — a rule moved into an existing test and a file move | [languages.md — Checks](../../product/specs/languages.md#checks-m310) | done | [#402](https://github.com/besnik/setlist/pull/402) |
| T-273 | **Tests of the static pages ready for translations:** every page of the guide and of *Terms and privacy* is compared with the English one (chapters, date) and with the app's texts in its language (*Back*, names in italics, the e-mail subject) | standard — unit tests only | [user-guide.md — Contents](../../product/specs/user-guide.md#contents-m211) | done | [#402](https://github.com/besnik/setlist/pull/402) |
