# M312 — Setlist in German

- **Status:** in-progress — analysis and spec PR [#418](https://github.com/besnik/setlist/pull/418) 2026-12-26, approved by the CEO.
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
| Search, `ß` | **`strasse` does not find `Straße`**, nor the other way round; a tag `Spaß` and a tag `Spass` are two tags; import and sync compare names the same way | T-285 |
| Chord lines | **`Strophe: C G`, `Vorspiel: C G` or `Zwischenspiel: C G` are read as lyrics**, so their chords are neither highlighted nor transposed; `Refrain:`, `Intro:` and `Solo:` work | T-285 |
| Chords | `H`, `B`, `Es`, `As`, `Fis` work since [M010](M010-chord-notation.md); a new song starts in German notation | nothing |
| Lyrics that look like chords | `Es war einmal` is lyrics; only a line with nothing but `Es`, `Des` or `As` is read as chords | accepted, rare |
| Plural forms, dates | two forms, as in English; "12. Dezember um 18:04", "12. Dez. 2026" from the browser | nothing |
| Names of exported files | `ä`, `ß` stay, as other letters with accents | nothing |
| Long words | compound words are longer than in Slovak | the sweep at 320 px and a look at each screen in T-287 |
| The word *Tag* | in German it also means *day* | it stays *Tag* (CEO, 2026-12-26) |
| Country | one German for Germany, Austria and Switzerland; `de-AT` and `de-CH` count as `de` already | the German flag, T-286 |

## Scope

- The whole of what Slovak and Czech have: the app, the guide, *Terms and privacy*, the landing page with its screenshots.
- German text in songs: `ß` in the search and the tags, German names of song parts in chord lines.
- Not in this milestone: lowercase minor chords (`a`, `fis`) and a German sample song (both in the [inbox](../inbox.md)); a Swiss or Austrian variant; the studio home page.

## Decided by the CEO

2026-12-26:

- The vocabulary as proposed. *Play mode* is "Spielmodus", though it also means a mode of a computer game: it goes with the button "Spielen". The native reader is asked about it. Rejected: "Bühnenmodus".
- *Tag* stays the word for a tag in German, as in the other languages; everybody understands it. Rejected: "Schlagwort".
- German law (an *Impressum*, a legal check of the liability text) is not dealt with: Setlist is a hobby project. *Terms and privacy* is only translated.

## Before it can be finished

- **A native reader who plays** (action of the CEO). T-285 and T-286 can be built without one; T-287 and every task after it is merged only after the texts were read.

## Tasks

In this order. T-285 and T-286 are independent. T-290 is merged after T-288 and T-289 are on prod, because it links their pages; T-291 follows it. Each translation is read by the native speaker in a private table beside the English text, before its pull request is merged; only T-286 may be merged unread, because it is not offered yet: its texts are read before T-287.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-285 | **German text in songs:** `ß` counts as `ss` in the search, the underlined match, the tags and the same name in import and sync, which all use `foldText` of `domain/song-search.js`; the German names of song parts are labels of chord lines (`LABEL` in `domain/chords.js`). Unit tests for both, one of them in the import plan; light QA, as stored tags are read by the rule (a song with both `Spaß` and `Spass` keeps the first); the `ß` leaves its line in `tech-debt.md` | standard — two existing rules extended | [Search](../../product/specs/songs.md#search), [Song view](../../product/specs/songs.md#song-view-m003), [Song tags](../../product/specs/songs.md#song-tags-m203) | done | [#419](https://github.com/besnik/setlist/pull/419) |
| T-286 | **The app in German, not offered yet:** the vocabulary first, confirmed by the CEO (the native reader advises); then the whole dictionary `ui/texts/de.js`, its row in `languages.js`, the flag, the offline list | standard — texts only, the pattern of T-268 | [German](../../product/specs/languages.md#german-m312), [Vocabulary](../../product/specs/languages.md#vocabulary) | done | [#420](https://github.com/besnik/setlist/pull/420) |
| T-287 | **German is offered**, after the native speaker read the texts: the layout sweep in German at 320 px and its fixes, and screenshots of the screens looked at for words broken without a hyphen, which the sweep does not see; known from T-286: the heading of the song form has only 42 px between "Abbrechen" and "Speichern", so no word fits and the style of the bar must change; the word for the leader among the reserved nicknames, the README, the guides and the specs name the languages, `live-room.md` too (the reserved words); the guide and `user-guide.md` say that the static pages are not in German yet | standard — the pattern of T-269; the longest words so far | [German](../../product/specs/languages.md#german-m312), [Reserved nicknames](../../product/specs/languages.md#reserved-nicknames-m310) | done | [#421](https://github.com/besnik/setlist/pull/421) |
| T-288 | **Terms and privacy in German:** `terms/de.html`, the switch and the `hreflang` links on every version, the offline list, `TRANSLATIONS`; the unit test of the addresses uses `de` as the language without a page and takes another one (`pl`); the page looked at at 320 px | standard — a text in the pattern of T-274 | [terms-and-privacy.md — Languages](../../product/specs/terms-and-privacy.md#languages-m311) | done | [#422](https://github.com/besnik/setlist/pull/422) |
| T-289 | **The guide in German**, after T-288, whose page it links: `guide/de.html`, the same; the words in its pictures; the names in the German Chrome, Edge and Safari checked on their help pages; the guides, the README and `user-guide.md` say again that the pages are in all languages of the app, with the German reader named; the page looked at at 320 px | standard — the pattern of T-276 | [user-guide.md — Languages](../../product/specs/user-guide.md#languages-m311) | done | [#423](https://github.com/besnik/setlist/pull/423) |
| T-290 | **The landing page in German** (repository `halite-studios`): `setlist/de/`, the switch and the `hreflang` links on every version, the question *Which languages?*, six screenshots of the app in German in `setlist/images/de/`, an English sample song in the hero | standard — the pattern of T-277 and T-278 | [landing-page.md — Languages](../../product/specs/landing-page.md#languages), [Screenshots](../../product/specs/landing-page.md#screenshots) | done | [halite-studios#17](https://github.com/besnik/halite-studios/pull/17) |
| T-291 | **Homepage in German:** the *Homepage* row of the About screen opens the German landing page; after T-290 is published | standard — one word in a list and its unit test (which uses `de` as the language without a page, as in T-288) | [settings.md — About and feedback](../../product/specs/settings.md#about-and-feedback-m101) | done | [#425](https://github.com/besnik/setlist/pull/425) |
