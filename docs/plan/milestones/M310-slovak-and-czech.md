# M310 — The app in Slovak and Czech

- **Status:** not started — only the outline is written (CEO, 2026-12-09). The analysis, the ADR, the spec and the tasks are made when the milestone starts.
- **Spec:** none yet. It adds a *Language* choice to [settings.md](../../product/specs/settings.md).
- **ADR:** needed, decided by the CEO: how the texts are translated (a small system of our own or a library — a new dependency is a CEO decision) and where the language is kept.
- **Order:** **Phase 3** (the Facebook group; [roadmap](../roadmap.md#phases)): the translations come after the milestones that add texts (the live room [M300](M300-live-room.md) first), so the texts are translated once. The guide and the landing page are translated in [M311](M311-guide-and-landing-translations.md).

## Goal

A Slovak or Czech musician uses the whole app in their own language: the screens and the messages. English stays as the default and the fallback.

## Outline

Agreed in chat (CEO, 2026-12-09):

- **Languages:** English (the source), Slovak (`sk`) and Czech (`cs`). The *Language* row in *Settings*: Automatic (from the browser's language), English, Slovak, Czech. The choice is a device preference, kept by *Reset data* like the theme and the chord notation.
- **The texts are not in one place today.** The inbox says they are, but the English strings sit inline in the views, components, dialogs and in a few messages of `domain/` and `data/` (for example `library-message.js`, `setlists.js`, `setlist-repository.js`). The first task is to move every text the user sees into one place, in English, with no change of behavior; only then are the translations added. It is the biggest part of the milestone (a refactoring over many files: `hard`).
- **A small system of our own is the starting point** (no dependency): one dictionary per language, one `t(key, values)` function, English as the fallback for a missing key. A library only if the analysis shows a reason.
- **Plurals:** Slovak and Czech have three forms (1; 2–4; 5 and more), not two. `Intl.PluralRules` knows both languages, so no library is needed. Messages such as "3 songs" are checked in all three languages.
- **A check in `npm run check`:** every key exists in every language, and no text of the UI is left outside the dictionaries; a unit test for the plural forms.
- **The translations** are drafted by an agent and read by native speakers: the CEO for Slovak, a Czech colleague for Czech (an action for the CEO). The wording follows the vocabulary musicians use (`sloha`, `refrén`, `akord`, `predohra`, `setlist`).
- **The guide, the legal pages and the landing page** are translated in [M311](M311-guide-and-landing-translations.md), not here; they follow the language of the app once their translations exist.
- **Chord notation:** Slovak and Czech musicians mostly write `H` for B (the German notation of [M010](M010-chord-notation.md)). Should the language set the default notation (a question for the analysis, not a change of the *Chord notation* setting).
- **The service worker** includes the language files in its list, so the translations work offline.
- **The English texts are final first:** the app is translated when its texts stop changing, so no text is translated twice.

## Questions for the analysis

- How are the texts of `domain/` and `data/` handled: the layers return a key and values, and the UI translates (keeps the layers free of language)?
- Does a change of language apply at once, or after a reload?
- What is the language of a new song's sample text, the AI prompt of [M011](M011-bringing-songs-in.md) and the sample songs?
- Should the date and the number formats follow the language (`Intl`)?
- What does the *About* screen of [M101](M101-gig-ready.md) say, and in which languages is the contact text?

- "Leader" is a reserved nickname, written in the server (`worker/src/messages.js`) and in the app (`ui/play-room-link.js`). Once the app shows a translated word, a member could take that word as a nickname: which words are reserved, in one list in `domain/nickname.js` for both (M300 review)?
- Texts fixed when a module loads (`domain/room-messages.js`, the months of `domain/day-time.js`; the labels of `components/tab-bar.js` and `components/menu.js`, the options of `views/settings-view.js` and `views/song-form-view.js`, `END_LABEL` of `play-screen.js`; M105 review) do not follow a change of language without a reload, and sentences built from pieces (`import-message.js`, `sync-section.js`, `roomEndLine` of `components/play-room.js`) need keys of whole sentences. The numbers in the live room's messages ("3 live rooms", "50 songs") come from the limits as values (M300 review).

## Depends on

- [M101](M101-gig-ready.md) and the other milestones that add texts come first, so the texts are translated once.

## Tasks

The tasks of the translations get their IDs when the CEO approves the spec. The cleanup from the M300 architecture review comes first, before the texts move, so a text that stands twice moves once.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-233 | Cleanup of the live room in the app, no change of behavior: one check of a setlist with exactly its songs (`domain/led-room.js`, `domain/guest-setlist.js`), one row of a person in the room (`views/room-view.js`, `components/play-room.js`), one wording of the connection's state (`components/led-rooms.js`, `member-room.js`, `play-room.js`), and `ui/play-rooms.js` renamed to `ui/play-room-link.js` (one letter from `ui/play-room.js`) | standard — small moves with tests in place | none | done | [#350](https://github.com/besnik/setlist/pull/350) |
