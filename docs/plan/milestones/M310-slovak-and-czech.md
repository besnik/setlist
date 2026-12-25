# M310 — The app in Slovak and Czech

- **Status:** done — outline 2026-12-09, analysis and spec PR [#383](https://github.com/besnik/setlist/pull/383) 2026-12-25, approved by the CEO; T-254–T-269 done the same day. **Phase 3** (the Facebook group; [roadmap](../roadmap.md#phases)).
- **Spec:** [languages.md](../../product/specs/languages.md); the setting in [settings.md](../../product/specs/settings.md#language-m310).
- **ADR:** [P-0017](../../product/decisions/P-0017-translation-of-the-app.md) — a small module of our own, one dictionary per language (accepted, CEO, 2026-12-25).
- **Next:** [M311](M311-guide-and-landing-translations.md) soon after: until then the guide is in English and names the buttons in English.

## Goal

A Slovak or Czech musician uses the whole app in their own language: the screens and the messages. English stays as the source and the fallback.

## Try it

On prod (`https://setlist.halitestudios.workers.dev/`), with a Slovak or Czech browser, the app is in that language at once. Settings → **Language** → choose another one: the screen changes at once, nothing is reloaded, and the choice stays after a restart.

## Scope

- English, Slovak and Czech; the *Language* setting with Automatic; a preference of the device.
- Each language in one place as keys and values; tests and the check guard that nothing is missing or outside the dictionaries.
- Not in this milestone: the guide, the landing page and *Terms and privacy* ([M311](M311-guide-and-landing-translations.md)), further languages ([out of scope](../../product/specs/languages.md#out-of-scope)).

## Key decisions

Not recorded elsewhere (the rest is in P-0017 and the spec):

- Small tasks, one after another: first all texts moved with no change for the user, then Slovak, then Czech; a language was offered only when complete, so no half-translated app was published (CEO, 2026-12-25).
- The translations are drafted by an agent and read by native speakers: the CEO for Slovak, a Czech colleague of the CEO for Czech, who had no comments (2026-12-25).

## Architecture review

Engineering lead, 2026-12-25: the structure is sound — all texts go through one module, and the list of languages drives the setting, the unit tests and the layout sweep. Fixed in the close PR: a stale condition that could hide a missing *Language* row from the sweep, one button name in the guide, one sentence of `ARCHITECTURE.md`, one tech-debt entry. To tech debt: the document rules out of `tools/check.js`. Cleanup tasks T-272 and T-273 in [M311](M311-guide-and-landing-translations.md), approved by the CEO (2026-12-25).

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-233 | Cleanup of the live room in the app (from the M300 review), no change of behavior: one check of a setlist with exactly its songs, one row of a person in the room, one wording of the connection's state, a clearer file name | standard — small moves with tests in place | none | done | [#350](https://github.com/besnik/setlist/pull/350) |
| | **Stage A — foundation and moving the texts** | | | | |
| T-254 | The module of the texts (keys, placeholders, plural forms, fallback to English), the unit test of a dictionary and the check rule "no text outside the dictionaries". First texts moved: About, the tab bar, the shared words | hard — new module, a contract for every screen | [Fallback](../../product/specs/languages.md#fallback-m310), [Checks](../../product/specs/languages.md#checks-m310) | done | [#384](https://github.com/besnik/setlist/pull/384) |
| T-255 | The domain without sentences: it returns codes and values, the UI words them; dates by the browser in the language shown, with the same English result. Unit tests | hard — a shared contract of domain and UI, used in many places | [Sentences, numbers and dates](../../product/specs/languages.md#sentences-numbers-and-dates-m310) | done | [#385](https://github.com/besnik/setlist/pull/385) |
| T-256 | Texts moved: Songs screen, both More menus, search and tag filter, backup reminder, both export screens | standard — the pattern of T-254 | [What is translated](../../product/specs/languages.md#what-is-translated-m310) | done | [#386](https://github.com/besnik/setlist/pull/386) |
| T-257 | Texts moved: New song and Edit song with the help, the start block, tags and the AI prompt window (not the prompt) | standard — the pattern of T-254; the help has sentences with formatting | [What is translated](../../product/specs/languages.md#what-is-translated-m310) | done | [#387](https://github.com/besnik/setlist/pull/387) |
| T-258 | Texts moved: Song view, play mode, print and *Add to setlist* | standard — the pattern of T-254 | [What is translated](../../product/specs/languages.md#what-is-translated-m310) | done | [#388](https://github.com/besnik/setlist/pull/388) |
| T-259 | Texts moved: Setlists, Setlist, Edit setlist, the song picker | standard — the pattern of T-254 | [What is translated](../../product/specs/languages.md#what-is-translated-m310) | done | [#389](https://github.com/besnik/setlist/pull/389) |
| T-260 | Texts moved: import, sync and their conflicts. Sentences put together from pieces became whole sentences or a list of lines | hard — sentences with several counts, the wording is a design choice | [Sentences, numbers and dates](../../product/specs/languages.md#sentences-numbers-and-dates-m310) | done | [#390](https://github.com/besnik/setlist/pull/390) |
| T-261 | Texts moved: Band, the live room, the band access key, *Share link* and the e-mail | standard — the pattern of T-254 | [What is translated](../../product/specs/languages.md#what-is-translated-m310) | done | [#391](https://github.com/besnik/setlist/pull/391) |
| T-262 | Texts moved: Settings, Reset data, the error and update notices. The check covers the whole app from here on | standard — the pattern of T-254 | [Checks](../../product/specs/languages.md#checks-m310) | done | [#392](https://github.com/besnik/setlist/pull/392) |
| | **Stage B — Slovak** | | | | |
| T-263 | Slovak, part 1: the vocabulary, songs, the song form, Song view, play mode and setlists; confirmed and read by the CEO in a private table | standard — texts only | [Vocabulary](../../product/specs/languages.md#vocabulary) | done | [#393](https://github.com/besnik/setlist/pull/393) |
| T-264 | Slovak, part 2: the rest of the app, read by the CEO the same way; the dictionary complete, so the unit test checks all of it | standard — texts only | [Checks](../../product/specs/languages.md#checks-m310) | done | [#394](https://github.com/besnik/setlist/pull/394) |
| T-265 | The Language setting: *Automatic*, the stored choice, the language set before the first screen, the change at once. Prototype; chosen by the CEO (2026-12-25): one row that opens a dialog, a globe at the heading, flags beside the names. Unit and e2e tests | hard — new mechanism at the start of the app, open design choice | [Choosing the language](../../product/specs/languages.md#choosing-the-language-m310) | done | [#395](https://github.com/besnik/setlist/pull/395) |
| T-266 | The layout with the longer texts: the sweep at 320 px in every translated language, with a check that no label is wider than its box; the bottom bar of a setlist and Edit song fixed | standard — an existing test in one more language | [UX and visual design](../../product/specs/languages.md#ux-and-visual-design) | done | [#396](https://github.com/besnik/setlist/pull/396) |
| T-267 | Slovak is offered; the words for the leader are one list of reserved nicknames for the app and the server; the guide and the README name the languages | hard — touches the server's check of nicknames | [Reserved nicknames](../../product/specs/languages.md#reserved-nicknames-m310) | done | [#397](https://github.com/besnik/setlist/pull/397) |
| | **Stage C — Czech** | | | | |
| T-268 | Czech: the vocabulary, the whole dictionary and the flag; vocabulary approved and texts read by the CEO, with no corrections | standard — texts only | [Vocabulary](../../product/specs/languages.md#vocabulary) | done | [#399](https://github.com/besnik/setlist/pull/399) |
| T-269 | Czech is offered after a Czech native speaker read the texts; the sweep runs in Czech too; the recipe *How to add a language* in `ARCHITECTURE.md` | standard — the pattern of T-266 and T-267 | [Choosing the language](../../product/specs/languages.md#choosing-the-language-m310) | done | [#400](https://github.com/besnik/setlist/pull/400) |
