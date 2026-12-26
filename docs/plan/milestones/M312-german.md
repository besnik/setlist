# M312 — Setlist in German

- **Status:** not started — analysis and spec 2026-12-26.
- **Spec:** [languages.md — German](../../product/specs/languages.md#german-m312) and its [vocabulary](../../product/specs/languages.md#vocabulary); [songs.md — Search](../../product/specs/songs.md#search), [Song view](../../product/specs/songs.md#song-view-m003) (*Chord lines*) and [Song tags](../../product/specs/songs.md#song-tags-m203)
- **ADR:** none; [P-0017](../../product/decisions/P-0017-translation-of-the-app.md) holds for every further language.
- **Order:** **Phase 3** ([roadmap](../roadmap.md#phases)), after [M311](M311-guide-and-landing-translations.md).

## Goal

A German-speaking musician uses Setlist in German as a Slovak or Czech one does in their language: the app, the guide, *Terms and privacy* and the landing page. German songs are found and read correctly, with `ß` and German names of song parts.

## How it follows Slovak and Czech

[M310](M310-slovak-and-czech.md) and [M311](M311-guide-and-landing-translations.md) built the mechanism, so this milestone is mostly texts, by the recipe [How to add a language](../../../ARCHITECTURE.md#how-to-add-a-language): the dictionary first and not offered, then read by a native speaker, then offered, then the static pages. One milestone instead of two, because nothing has to be built for the pages any more.

## Analysis (2026-12-26)

What German has that Slovak and Czech do not, tried on the code of `main`:

| Area | Result | What follows |
|---|---|---|
| Fonts | `ä ö ü Ä Ö Ü ß ẞ „ “ ‚ ‘ –` are in all five font files | nothing |
| Order of songs and tags | `Ärger` beside `Affe`, `Öl` beside `Ofen`, `Straße` beside `Strasse` | nothing |
| Search, umlauts | `uber` finds `Über` | nothing |
| Search, `ß` | **`strasse` does not find `Straße`**, nor the other way round; a tag `Spaß` and a tag `Spass` are two tags | T-285 |
| Chord lines | **`Strophe: C G`, `Vorspiel: C G` or `Zwischenspiel: C G` are read as lyrics**, so their chords are neither highlighted nor transposed; `Refrain:`, `Intro:` and `Solo:` work | T-285 |
| Chords | `H`, `B`, `Es`, `As`, `Fis` work since [M010](M010-chord-notation.md); a new song starts in German notation | nothing |
| Lyrics that look like chords | `Es war einmal` is lyrics; only a line with nothing but `Es`, `Des` or `As` is read as chords | accepted, rare |
| Plural forms, dates | two forms, as in English; "12. Dezember um 18:04", "12. Dez. 2026" from the browser | nothing |
| Names of exported files | `ä`, `ß` stay, as other letters with accents | nothing |
| Long words | compound words are longer than in Slovak | the sweep at 320 px in T-287 |
| The word *Tag* | in German it means *day* ("Tag entfernen") | another word, see [Vocabulary](../../product/specs/languages.md#vocabulary) |
| Country | one German for Germany, Austria and Switzerland; `de-AT` and `de-CH` count as `de` already | the German flag, T-286 |

## Scope

- The whole of what Slovak and Czech have: the app, the guide, *Terms and privacy*, the landing page with its screenshots.
- German text in songs: `ß` in the search and the tags, German names of song parts in chord lines.
- Not in this milestone: lowercase minor chords (`a`, `fis`) and a German sample song (both in the [inbox](../inbox.md)); a Swiss or Austrian variant; the studio home page.

## Before it can be finished

- **A native reader who plays** (action of the CEO). T-285 and T-286 can be built without one; T-287 and every task after it is merged only after the texts were read.
- **German law for a public page** (question for the CEO, before T-288): whether a German page of a free hobby app needs an *Impressum*, and whether the text on liability holds there. An agent only translates the text and cannot answer this.

## Tasks

In this order. T-285 and T-286 are independent. T-290 is merged after T-288 and T-289 are on prod, because it links their pages; T-291 follows it. Each translation is read by the native speaker in a private table beside the English text, before its pull request is merged; T-286 before T-287, as it is not offered yet.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-285 | **German text in songs:** `ß` counts as `ss` in the search, the underlined match and the tags (`foldText` in `domain/song-search.js`); the German names of song parts are labels of chord lines (`LABEL` in `domain/chords.js`). Unit tests for both; the `ß` leaves its line in `tech-debt.md` | standard — two existing rules extended | [Search](../../product/specs/songs.md#search), [Song view](../../product/specs/songs.md#song-view-m003), [Song tags](../../product/specs/songs.md#song-tags-m203) | approved | |
| T-286 | **The app in German, not offered yet:** the vocabulary confirmed by the native reader or the CEO first, then the whole dictionary `ui/texts/de.js`, its row in `languages.js`, the flag, the offline list | standard — texts only, the pattern of T-268 | [German](../../product/specs/languages.md#german-m312), [Vocabulary](../../product/specs/languages.md#vocabulary) | approved | |
| T-287 | **German is offered**, after the native speaker read the texts: the layout sweep in German at 320 px and its fixes, the word for the leader among the reserved nicknames, the README, the guides and the specs name the languages (the guide itself is not in German yet and says so) | standard — the pattern of T-269; the longest words so far | [German](../../product/specs/languages.md#german-m312), [Reserved nicknames](../../product/specs/languages.md#reserved-nicknames-m310) | approved | |
| T-288 | **Terms and privacy in German:** `terms/de.html`, the switch and the `hreflang` links on every version, the offline list, `TRANSLATIONS` | standard — a text in the pattern of T-274 | [terms-and-privacy.md — Languages](../../product/specs/terms-and-privacy.md#languages-m311) | approved | |
| T-289 | **The guide in German:** `guide/de.html`, the same; the words in its pictures; the names in the German Chrome, Edge and Safari checked on their help pages; the guides and the README say again that the guide is in all languages of the app | standard — the pattern of T-276 | [user-guide.md — Languages](../../product/specs/user-guide.md#languages-m311) | approved | |
| T-290 | **The landing page in German** (repository `halite-studios`): `setlist/de/`, the switch and the `hreflang` links on every version, the question *Which languages?*, six screenshots of the app in German | standard — the pattern of T-277 and T-278 | [landing-page.md — Languages](../../product/specs/landing-page.md#languages), [Screenshots](../../product/specs/landing-page.md#screenshots) | approved | |
| T-291 | **Homepage in German:** the *Homepage* row of the About screen opens the German landing page; after T-290 is published | standard — one word in a list and its unit test | [settings.md — About and feedback](../../product/specs/settings.md#about-and-feedback-m101) | approved | |
