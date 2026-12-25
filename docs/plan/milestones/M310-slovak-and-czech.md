# M310 — The app in Slovak and Czech

- **Status:** in progress — outline 2026-12-09, analysis and spec PR [#383](https://github.com/besnik/setlist/pull/383) 2026-12-25; spec and tasks approved by the CEO the same day. **Phase 3** (the Facebook group; [roadmap](../roadmap.md#phases)).
- **Spec:** [languages.md](../../product/specs/languages.md); the setting in [settings.md](../../product/specs/settings.md#language-m310).
- **ADR:** [P-0017](../../product/decisions/P-0017-translation-of-the-app.md) — a small module of our own, one dictionary per language (accepted, CEO, 2026-12-25).
- **Next:** [M311](M311-guide-and-landing-translations.md) soon after: until then the guide is in English and names the buttons in English.

## Goal

A Slovak or Czech musician uses the whole app in their own language: the screens and the messages. English stays as the source and the fallback.

## Scope

Agreed with the CEO (2026-12-09 and 2026-12-25):

- English, Slovak and Czech; the *Language* setting with Automatic; a preference of the device.
- Each language in one place as keys and values; a unit test that everything required is filled in; English when a translation is missing; a text may stay in English on purpose.
- Small tasks, one after another. The change of the UI gets a prototype first.
- The translations are drafted by an agent and read by native speakers: the CEO for Slovak, a Czech colleague for Czech.
- German, Spanish, Polish and others later: only analyzed here ([further languages](../../product/specs/languages.md#out-of-scope)).

## What the analysis found

- About 600 texts (about 3,000 words) in about 75 files, without the sample songs and the AI prompt. No text is in one place today, although the inbox said so.
- The biggest part is moving the texts, not translating them. It is split by screens; after each task the app looks and works the same, in English, and can be published.
- 12 places fix their texts when the app starts and about ten files of the domain write sentences; both would keep English after a change of language ([notes](../../product/specs/languages.md#notes-for-design--engineering)).
- Slovak and Czech need three plural forms where the code has "1 song" and "songs"; the browser knows the rules.
- The fonts, the offline copy and the server are ready; the server needs only the reserved nicknames.

## Order

1. **Stage A — foundation and moving the texts** (T-254–T-262): nothing changes for the user. A list in the check names the files not moved yet; each task makes it shorter, the last one removes it.
2. **Stage B — Slovak** (T-263–T-267): the app offers Slovak from T-267 on, not earlier, so no half-translated app is published.
3. **Stage C — Czech** (T-268, T-269): one file and one row in the list of languages, and the test that the recipe for a further language works.

T-254 and T-255 come first; T-256–T-261 then do not depend on each other. No task that adds texts to the app should run next to stage A.

## Depends on

- [M101](M101-gig-ready.md), [M300](M300-live-room.md) and the other milestones that added texts are done, so the texts are translated once.

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-233 | Cleanup of the live room in the app, no change of behavior: one check of a setlist with exactly its songs (`domain/led-room.js`, `domain/guest-setlist.js`), one row of a person in the room (`views/room-view.js`, `components/play-room.js`), one wording of the connection's state (`components/led-rooms.js`, `member-room.js`, `play-room.js`), and `ui/play-rooms.js` renamed to `ui/play-room-link.js` (one letter from `ui/play-room.js`) | standard — small moves with tests in place | none | done | [#350](https://github.com/besnik/setlist/pull/350) |
| | **Stage A — foundation and moving the texts** | | | | |
| T-254 | The module `ui/texts.js` with `ui/texts/en.js` and `ui/texts/languages.js`: keys, placeholders, plural forms, sentences with `html` pieces, fallback to English. The unit test of a dictionary, tried on small made-up languages with two, three and four forms. First texts moved: the About screen, the tab bar and the shared words (*Cancel*, *Close*, *Back*). The rule "no text outside the dictionaries, no unknown or unused key" in `tools/check.js`, with the list of files still to move. ARCHITECTURE.md | hard — new module, a contract for every screen | [Fallback](../../product/specs/languages.md#fallback-m310), [Checks](../../product/specs/languages.md#checks-m310) | done | [#384](https://github.com/besnik/setlist/pull/384) |
| T-255 | The domain without sentences: errors of fields, tags, names and PINs, the backup reminder, the count label and the prepared e-mails return codes and values; the live room's lines and the day and time move to `ui/`, dates by `Intl.DateTimeFormat` with the same English result | hard — a shared contract of domain and UI, used in many places | [Sentences, numbers and dates](../../product/specs/languages.md#sentences-numbers-and-dates-m310) | done | [#385](https://github.com/besnik/setlist/pull/385) |
| T-256 | Move the texts: Songs screen, both More menus, search and tag filter, backup reminder, Export songs and Export setlists | standard — the pattern of T-254 | [What is translated](../../product/specs/languages.md#what-is-translated-m310) | done | [#386](https://github.com/besnik/setlist/pull/386) |
| T-257 | Move the texts: New song and Edit song — the form with its help, the start block, tags, the AI prompt window (not the prompt), unsaved changes | standard — the pattern of T-254; the help has sentences with formatting | [What is translated](../../product/specs/languages.md#what-is-translated-m310) | done | [#387](https://github.com/besnik/setlist/pull/387) |
| T-258 | Move the texts: Song view and play mode — stage bar, transpose, unreadable chords, private note, video, print (also the text in `print.css`). A sentence that names a notation ("In German notation…") is one key per notation: the word takes an ending | standard — the pattern of T-254 | [What is translated](../../product/specs/languages.md#what-is-translated-m310) | done | [#388](https://github.com/besnik/setlist/pull/388) |
| T-259 | Move the texts: Setlists, Setlist, Edit setlist, the song picker (its count and empty states are in `common.` already). Add to setlist moved with the Song view (T-258) | standard — the pattern of T-254 | [What is translated](../../product/specs/languages.md#what-is-translated-m310) | done | [#389](https://github.com/besnik/setlist/pull/389) |
| T-260 | Move the texts: import and its conflicts, sync and its conflicts. Sentences put together from pieces become whole sentences or a list of lines. *Unknown artist* comes from `artistName()` | hard — sentences with several counts, the wording is a design choice | [Sentences, numbers and dates](../../product/specs/languages.md#sentences-numbers-and-dates-m310) | done | [#390](https://github.com/besnik/setlist/pull/390) |
| T-261 | Move the texts: Band and the live room — start, join, the leader's room, members, following, the band access key, *Share link* and the e-mail | standard — the pattern of T-254 | [What is translated](../../product/specs/languages.md#what-is-translated-m310) | done | [#391](https://github.com/besnik/setlist/pull/391) |
| T-262 | Move the texts: Settings, Reset data, the error and update notices. The list of files still to move is gone, so the check covers the whole app. The heading *Live room* of Settings is `liveRoom.title` already | standard — the pattern of T-254 | [Checks](../../product/specs/languages.md#checks-m310) | done | [#392](https://github.com/besnik/setlist/pull/392) |
| | **Stage B — Slovak** | | | | |
| T-263 | Slovak, part 1: the vocabulary confirmed by the CEO, then the shared words, songs, the song form, Song view, play mode and setlists. The CEO reads the texts in a private table (English, Slovak, where it shows). Not offered in the app yet | standard — texts only | [Vocabulary](../../product/specs/languages.md#vocabulary) | done | [#393](https://github.com/besnik/setlist/pull/393) |
| T-264 | Slovak, part 2: import, export, sync, the live room, settings, About, the prepared e-mails, messages. The CEO reads them the same way. The dictionary is marked complete, so the unit test checks all of it | standard — texts only | [Checks](../../product/specs/languages.md#checks-m310) | done | [#394](https://github.com/besnik/setlist/pull/394) |
| T-265 | The Language setting: Automatic from the browser, the stored choice, the language loaded before the first screen, the change at once, `lang` of the page; of two quick choices the last one wins (`setLanguage` today: the one loaded last). Slovak is offered only in the tests, so the section does not show in the published app yet — prototype first (2–3 variants). Chosen (CEO, 2026-12-25): one row that opens a dialog, a globe at the heading, flags beside the names | hard — new mechanism at the start of the app, open design choice | [Choosing the language](../../product/specs/languages.md#choosing-the-language-m310) | done | [#395](https://github.com/besnik/setlist/pull/395) |
| T-266 | The layout with the longer texts: the sweep at 320 px also in Slovak, with the dialog of the Language setting open; fix what does not fit (a shorter word first, then the style) | standard — an existing test in one more language | [UX and visual design](../../product/specs/languages.md#ux-and-visual-design) | done | [#396](https://github.com/besnik/setlist/pull/396) |
| T-267 | Slovak is offered: the reserved nicknames in one list for the app and the server, a line on the language in the guide, the README. The CEO tries the whole app in Slovak on the preview before the merge | hard — touches the server's check of nicknames | [Reserved nicknames](../../product/specs/languages.md#reserved-nicknames-m310) | done | [#397](https://github.com/besnik/setlist/pull/397) |
| | **Stage C — Czech** | | | | |
| T-268 | Czech: the vocabulary and the whole dictionary, drafted from English with the Slovak one at hand, read by the CEO in the same kind of table; marked complete. With its flag (`components/flag.js`), which a test wants for every language of the list | standard — texts only | [Vocabulary](../../product/specs/languages.md#vocabulary) | done | [#399](https://github.com/besnik/setlist/pull/399) |
| T-269 | Czech is offered: its row in the list of languages set to offered once a Czech native speaker has read the texts ([rule](../../product/specs/languages.md#choosing-the-language-m310)), its reserved nickname, the layout sweep in Czech; the recipe *How to add a language* in ARCHITECTURE.md | standard — the pattern of T-266 and T-267 | [Choosing the language](../../product/specs/languages.md#choosing-the-language-m310) | done | [#400](https://github.com/besnik/setlist/pull/400) |
