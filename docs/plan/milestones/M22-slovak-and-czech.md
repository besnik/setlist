# M22 — Slovak and Czech

- **Status:** not started — only the outline is written (CEO, 2026-12-09). The analysis, the ADR, the spec and the tasks are made when the milestone starts.
- **Spec:** none yet. It adds a *Language* choice to [settings.md](../../product/specs/settings.md).
- **ADR:** needed, decided by the CEO: how the texts are translated (a small system of our own or a library — a new dependency is a CEO decision) and where the language is kept.
- **Order:** numbered M22 by the CEO (2026-12-09). It does not depend on M19 or M20, so the CEO may start it earlier — the app aims first at Slovak and Czech colleagues (stage 2 and 3 of the publication, [inbox](../inbox.md)), and a Slovak and Czech app is wanted before stage 3.

## Goal

A Slovak or Czech musician uses the whole app in their own language: the screens, the messages, the guide and the legal pages. English stays as the default and the fallback.

## Outline

Agreed in chat (CEO, 2026-12-09):

- **Languages:** English (the source), Slovak (`sk`) and Czech (`cs`). The *Language* row in *Settings*: Automatic (from the browser's language), English, Slovak, Czech. The choice is a device preference, kept by *Reset data* like the theme and the chord notation.
- **The texts are not in one place today.** The inbox says they are, but the English strings sit inline in the views, components, dialogs and in a few messages of `domain/` and `data/` (for example `library-message.js`, `setlists.js`, `setlist-repository.js`). The first task is to move every text the user sees into one place, in English, with no change of behavior; only then are the translations added. It is the biggest part of the milestone (a refactoring over many files: `hard`).
- **A small system of our own is the starting point** (no dependency): one dictionary per language, one `t(key, values)` function, English as the fallback for a missing key. A library only if the analysis shows a reason.
- **Plurals:** Slovak and Czech have three forms (1; 2–4; 5 and more), not two. `Intl.PluralRules` knows both languages, so no library is needed. Messages such as "3 songs" are checked in all three languages.
- **A check in `npm run check`:** every key exists in every language, and no text of the UI is left outside the dictionaries; a unit test for the plural forms.
- **The translations** are drafted by an agent and read by native speakers: the CEO for Slovak, a Czech colleague for Czech (an action for the CEO). The wording follows the vocabulary musicians use (`sloha`, `refrén`, `akord`, `predohra`, `setlist`).
- **The guide and the legal pages** ([M16](M16-user-guide.md), [M18](M18-terms-and-privacy.md)) follow the language of the app. Slovak and English are planned there; a Czech version of the legal texts is a question (see below).
- **Chord notation:** Slovak and Czech musicians mostly write `H` for B (the German notation of [M10](M10-chord-notation.md)). Should the language set the default notation (a question for the analysis, not a change of the *Chord notation* setting).
- **The service worker** includes the language files in its list, so the translations work offline.
- **The landing page** has its own language variants ([M17](M17-landing-page.md)); it is not part of this milestone.

## Questions for the analysis

- How are the texts of `domain/` and `data/` handled: the layers return a key and values, and the UI translates (keeps the layers free of language)?
- Does a change of language apply at once, or after a reload?
- What is the language of a new song's sample text, the AI prompt of [M11](M11-bringing-songs-in.md) and the sample songs?
- Are the legal texts of [M18](M18-terms-and-privacy.md) also needed in Czech, and does Czech consumer law need its own check by a lawyer?
- Should the date and the number formats follow the language (`Intl`)?
- What does the *About* screen of [M13](M13-gig-ready.md) say, and in which languages is the contact text?

## Depends on

- [M13](M13-gig-ready.md) is better done first: its tasks add many new texts (errors, the backup reminder, the theme, print, *About*), so they are translated once.
- The guide and the legal pages come from [M16](M16-user-guide.md) and [M18](M18-terms-and-privacy.md).

## Tasks

None yet. IDs are given when the CEO approves the spec.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
