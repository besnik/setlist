# M312 — Setlist in German

- **Status:** done — analysis and spec PR [#418](https://github.com/besnik/setlist/pull/418), approved by the CEO; tasks done 2026-12-26. **Phase 3** ([roadmap](../roadmap.md#phases)).
- **Spec:** [languages.md — German](../../product/specs/languages.md#german-m312) and its [vocabulary](../../product/specs/languages.md#vocabulary); [songs.md — Search](../../product/specs/songs.md#search), [Song view](../../product/specs/songs.md#song-view-m003) (*Chord lines*) and [Song tags](../../product/specs/songs.md#song-tags-m203)
- **ADR:** none; [P-0017](../../product/decisions/P-0017-translation-of-the-app.md) holds for every further language.

## Goal

A German-speaking musician uses Setlist in German as a Slovak or Czech one does in their language: the app, the guide, *Terms and privacy* and the landing page. German songs are found and read correctly, with `ß` and German names of song parts.

## Try it

On prod (`https://setlist.halitestudios.workers.dev/`): More → **Settings** → *Language* → **Deutsch**. In *About* the guide, *Terms and privacy* and *Homepage* open in German. A song named *Straße* is found by `strasse`, and in a song the line `Strophe: C G` is highlighted and transposed as chords. The landing page for a German post: `https://www.halitestudios.workers.dev/setlist/de/`.

## Scope

- The whole of what Slovak and Czech have: the app, the guide, *Terms and privacy*, the landing page with its screenshots — by the recipe [How to add a language](../../../ARCHITECTURE.md#how-to-add-a-language).
- German text in songs: `ß` in the search and the tags, German names of song parts in chord lines.
- Not in this milestone: lowercase minor chords (`a`, `fis`) and a German sample song (both in the [inbox](../inbox.md)); a Swiss or Austrian variant; the studio home page.

## Key decisions

Not recorded elsewhere (the rest is in the specs):

- German is published although no native speaker has read the texts, and the milestone is closed so (CEO, 2026-12-26). The plan was to merge T-287 and the tasks after it only after the reading; the reading is in the [inbox](../inbox.md), and its corrections will be a change of their own.
- *Play mode* is "Spielmodus", though it also means a mode of a computer game: it goes with the button "Spielen" (CEO, 2026-12-26; rejected: "Bühnenmodus").
- *Tag* stays the word for a tag in German, as in the other languages (CEO, 2026-12-26; rejected: "Schlagwort").
- German law (an *Impressum*, a legal check of the liability text) is not dealt with: Setlist is a hobby project. *Terms and privacy* is only translated (CEO, 2026-12-26).
- Accepted, rare: a line of lyrics with nothing but `Es`, `Des` or `As` is read as chords (analysis, 2026-12-26).

## Architecture review

Engineering lead, 2026-12-26: the structure holds — M312 was texts and two extended rules, and `foldText` stays the one source for the search, the tags, the import and the sync. Fixed in the close PR, documents and tests only: the missing steps of *How to add a language* (the analysis, the order of the pages, the look at broken words), stale lines, one check of the layout sweep that could no longer fail, and unit tests that would break with the next language. Not taken: the names of song parts as a list per language in `domain/chords.js` (one line, still readable). No cleanup task.

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-285 | **German text in songs:** `ß` counts as `ss` in the search, the underlined match, the tags and the same name in import and sync; the German names of song parts are labels of chord lines. Unit tests for both, one of them in the import plan; light QA, as stored tags are read by the rule | standard — two existing rules extended | [Search](../../product/specs/songs.md#search), [Song view](../../product/specs/songs.md#song-view-m003), [Song tags](../../product/specs/songs.md#song-tags-m203) | done | [#419](https://github.com/besnik/setlist/pull/419) |
| T-286 | **The app in German, not offered yet:** the vocabulary confirmed by the CEO, the whole dictionary, the flag, the offline list. Checked by the dictionary test and once by the layout sweep in German | standard — texts only, the pattern of T-268 | [German](../../product/specs/languages.md#german-m312), [Vocabulary](../../product/specs/languages.md#vocabulary) | done | [#420](https://github.com/besnik/setlist/pull/420) |
| T-287 | **German is offered.** The layout sweep runs in German too, and the screens were looked at for words broken without a hyphen. The heading of the song form moves below its buttons where it does not fit between them; "Bandleader" is a reserved nickname | standard — the pattern of T-269; the longest words so far | [German](../../product/specs/languages.md#german-m312), [Reserved nicknames](../../product/specs/languages.md#reserved-nicknames-m310) | done | [#421](https://github.com/besnik/setlist/pull/421) |
| T-288 | **Terms and privacy in German**, opened from the app in German and stored for offline use. Light QA compared the text with the English one claim by claim | standard — a text in the pattern of T-274 | [terms-and-privacy.md — Languages](../../product/specs/terms-and-privacy.md#languages-m311) | done | [#422](https://github.com/besnik/setlist/pull/422) |
| T-289 | **The guide in German**, the same, with the words in its pictures. The names in Chrome and on the iPhone are from their German help pages; not confirmed there: the button "Weiter" on a computer and the install window of Edge | standard — the pattern of T-276 | [user-guide.md — Languages](../../product/specs/user-guide.md#languages-m311) | done | [#423](https://github.com/besnik/setlist/pull/423) |
| T-290 | **The landing page in German** (repository `halite-studios`), with six screenshots of the app in German and an English sample song in the hero. Checked in Chromium from 320 px | standard — the pattern of T-277 and T-278 | [landing-page.md — Languages](../../product/specs/landing-page.md#languages), [Screenshots](../../product/specs/landing-page.md#screenshots) | done | [halite-studios#17](https://github.com/besnik/halite-studios/pull/17), [#424](https://github.com/besnik/setlist/pull/424) |
| T-291 | **Homepage in German:** the *Homepage* row of the About screen opens the German landing page. Unit test of the address | standard — one word in a list and its unit test | [settings.md — About and feedback](../../product/specs/settings.md#about-and-feedback-m101) | done | [#425](https://github.com/besnik/setlist/pull/425) |
