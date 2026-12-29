# Languages

- **Status:** approved

## Purpose

A Slovak, Czech or German-speaking musician uses the whole app in their own language. English is the source of all texts and the fallback. Scope and the CEO's agreements: [M310](../../plan/milestones/M310-slovak-and-czech.md); how it is built: [ADR P-0017](../decisions/P-0017-translation-of-the-app.md). The guide and *Terms and privacy* follow the same languages: [user-guide.md — Languages](user-guide.md#languages-m311); the landing page: [landing-page.md — Languages](landing-page.md#languages).

## Behavior

### Choosing the language *(M310)*

- Rule: Settings has the setting **Language** with these values: **Automatic** (the default), then every offered language under its own name, whatever the app's language is: **English**, **Slovenčina**, **Čeština**, **Deutsch**. A language is offered only when its translation is complete and read by a native speaker. The one exception is German: the app offers it, and the guide, *Terms and privacy* and the landing page are published in it, before a native speaker has read the texts (CEO, 2026-12-26).
- Rule: given *Automatic*, then the app takes the first language of the browser's list of preferred languages that it offers (`sk-SK` counts as `sk`); given none is offered, then English. The setting shows which language *Automatic* means now, e.g. "Automatic (Slovenčina)".
- Rule: given the user chooses a language, then it is saved at once and the Settings screen shows in it at once, at the same scroll position and with the focus on the choice; every screen opened after it, also the one Back returns to, is in the new language. Nothing is reloaded: a live room stays connected. While a sync runs, the choice is disabled, as *Reset data…* waits for it too.
- Rule: given the app starts, then its very first picture with any text is already in the chosen language (no flash of English).
- Rule: the page's `lang` attribute is the language shown, so the browser does not offer to translate the app and hyphenates and reads it correctly.
- Rule: the setting belongs to the device, as the theme: remembered across restarts and updates, not in exported files, the backup or the sync, and *Reset data…* does not change it. Given the stored value cannot be read or is not an offered language, then *Automatic* is used; given the browser does not allow storage, the choice is kept while the app is open.
- Rule: a musician who already uses the app with a Slovak, Czech or German browser gets the translation with the update, without choosing anything.

### What is translated *(M310)*

- Rule: every text of the screens is translated: headings, buttons, menus, fields and their hints, messages, questions, names of buttons without a text (`aria-label`), the label of the key in print, the text of *Share link*, and the subject and the text of the prepared e-mails.
- Rule: these stay as they are in every language:
  - what the user wrote: songs, setlists, tags, notes, names;
  - the sample songs and the sample setlists, their names included (they are data, with the same ids on every device);
  - the AI prompt ([songs.md](songs.md#bringing-songs-in-m011)) and ChordPro directives;
  - names: Play Setlist and Setlist, ChordPro, YouTube, Google Drive, and the names of the languages in the *Language* setting;
  - the names of exported files, the log, the description of the page for search engines (`index.html`), and the technical line of the feedback e-mail.
- Rule: a text may stay in English on purpose where musicians use the English word or the language has no good one (CEO, 2026-12-25). Such a text is named in the language's own list, so it is told apart from a forgotten one.
- Rule *(M311)*: the guide and *Terms and privacy* open in the language the app shows; one not translated yet opens in English ([user-guide.md — Languages](user-guide.md#languages-m311)).
- Rule *(M311)*: the *Homepage* row of the About screen opens the landing page in the language the app shows.
- Rule: the language changes nothing else: neither the *Chord notation* nor the notation of a new song (it starts as German in every language), nor the order of songs, setlists and tags (accented letters stay with their base letter, [songs.md](songs.md)).

### Fallback *(M310)*

- Rule: given a text is missing in the chosen language, then the app shows it in English, a count with the English plural rules; the rest of the screen stays in the chosen language.
- Rule: given the file of the chosen language cannot be loaded, then the whole app starts in English, the log says so, and the choice stays stored for the next start.
- Rule: all languages are part of the offline copy of the app: a change of language works without a network.

### Sentences, numbers and dates *(M310)*

- Rule: a count has the form its language needs: "1 pieseň, 2 piesne, 5 piesní", "1 píseň, 2 písně, 5 písní". This holds for every message with a number, also inside a sentence.
- Rule: a sentence is translated whole, never put together from translated pieces, so each language can have its own word order. The one exception is a list after a colon whose items are complete phrases (the summary line of an import).
- Rule: dates follow the language: "12 December at 18:04", "12. decembra o 18:04", "12. prosince v 18:04"; the short dates of the song form too ("12 Dec 2026"); the time is always in 24 hours.
- Rule: a name the user chose (a nickname, a song, a room) stands in a sentence only where it needs no ending, e.g. in quotes; no sentence guesses the gender of a person ("Kapelník ťa odobral" is avoided).

### Reserved nicknames *(M310)*

- Rule: the word for the leader of a live room in every offered language is a reserved nickname on the server ([live-room.md](live-room.md)), whatever the language of the person who asks to join: "Leader", "Kapelník" (the same word in Slovak and Czech) and "Bandleader". They are one list in `domain/nickname.js` (`RESERVED_NICKNAMES`), read by the server; a unit test fails when the word of an offered language is not on it.

### German *(M312)*

Scope: [M312](../../plan/milestones/M312-german.md). All rules above hold for German too. In addition:

- Rule: there is one German for all countries, under the name **Deutsch**, with the flag of Germany; `de-DE`, `de-AT` and `de-CH` all count as `de`. It is written with `ß`, by the spelling of Germany and Austria.
- Rule: the reader is addressed with "du" ("Wähle Songs aus"), buttons are in the infinitive ("Speichern", "Abbrechen").
- Rule: a sentence avoids the gender of a person by its wording; no forms with a star, a colon or a slash ("Musiker*innen"). So *Bandleader* stands only as the label of the leader; a sentence speaks of the person who leads the room ("die Person, die den Raum leitet") or goes without them.
- Rule: quotes are „ and “.
- Rule: a long compound word that does not fit is replaced by a shorter word, as in the other languages. A word broken in the middle without a hyphen counts as one that does not fit; the layout sweep does not see it, so it is checked by eye on screenshots at 320 px.
- Rule: `ß` counts as `ss` in the search and in tags, and German names of song parts start a chord line; both in every language of the app ([songs.md](songs.md)).

### Checks *(M310)*

- Rule: a unit test fails, with the name of the key and the language, when in a language marked complete (a language is marked complete before it is offered; while its translation is being written, only the keys it already has are checked):
  - a key of English is missing and not on the list of texts left in English, or is in both;
  - a text is empty, or the same as in English and not on that list;
  - a key does not exist in English (a leftover);
  - its placeholders (`{name}`) are not those of the English text;
  - a plural form is missing (the forms the browser's rules give for whole numbers from 0 to 200 in that language) or one too many;
  - it holds HTML;
  - a key is written twice in its file, English too (the second would hide the first) *(T-272)*.
- Rule: `npm run check` fails when a file of `ui/` or `domain/` has a text for the user outside the dictionaries: letters between the tags of an `html` template or in its `aria-label`, `placeholder`, `title` or `alt`, or a string that reads as a sentence or a label (a capital letter first, or several words, also a number and a word), or a plural made in the code (`count === 1 ? 'song' : 'songs'`). Log lines, messages of thrown errors, values that are only compared, the AI prompt and a short list of names (Setlist, ChordPro, …) are left out. It also fails when the code asks for a key English does not have, when a file asks for a key without importing the function, when a key is put together in the code, and when a key is used nowhere.

## UX and visual design

- The *Language* section is the first one in Settings: who cannot read the app's language finds it without scrolling. Its heading has a **globe**, the same in every language, quiet (muted), before the word.
- **The look** (CEO, 2026-12-25): the card holds **one row** with the flag and the name of the language chosen now and an arrow at the end; it opens a **dialog** "Language" with the list. A choice closes the dialog and applies at once; *Close*, Escape and a tap outside change nothing.

```
 (globe) Language
┌────────────────────────────┐      ┌────────────────────────────┐
│ [SK] Automatic          ›  │  ──► │ Language                   │
│      (Slovenčina)          │      │ ◉ [SK] Automatic (Slovenč.)│
└────────────────────────────┘      │        The language of your│
                                    │        browser.            │
                                    │ ○ [GB] English             │
                                    │ ○ [SK] Slovenčina          │
                                    │ ○ [CZ] Čeština             │
                                    │ ○ [DE] Deutsch             │
                                    │                     Close  │
                                    └────────────────────────────┘
```

- A row of the dialog looks like a radio choice, but is a button (the chosen one `aria-current`, with the focus): with radios, the first press of an arrow key would choose and close.
- **Flags** (CEO, 2026-12-25): a small drawing beside the name, never alone, because a flag stands for a country and not for a language; not an emoji, which Windows does not show. English has the British one, as its dates are written the British way; *Automatic* has the flag of the language it means now. Asked again before a language of several countries (Spanish, Portuguese) is added. The look of the row, the dialog and the flags lives in `components/language-section.js`, `components/flag.js`, `styles/settings-screen.css` and, for the flag, `styles/base.css`.
- Not a row for every language in the card (it grows with each language) and not the system's drop-down list (it looks different on every device).
- Slovak, Czech and German texts are often longer than English ones. Every screen, dialog and panel passes the layout sweep at 320 px in each offered language: no sideways scroll, no cut label of a button or tab, touch targets of 44 px. Where a text does not fit, a shorter word comes first, then the style: the button *Add songs* in the bottom bar of a setlist is only "Pridať" in Slovak, because "Pridať piesne" does not fit beside "Pokračovať"; the heading of the song form moves below its buttons where it does not fit between them ([songs.md](songs.md#manage-songs-m005)).

### Vocabulary

One word for one thing in the whole app, in the guide, in *Terms and privacy* and on the landing page. Confirmed by the CEO: Slovak and Czech (2026-12-25), German (2026-12-26); a native reader of German may still advise a change of a word.

| English | Slovak | Czech | German *(M312)* |
|---|---|---|---|
| song, Songs | pieseň, Piesne | píseň, Písně | Song, Songs |
| songbook, library | knižnica | knihovna | Bibliothek |
| setlist, Setlists | setlist, Setlisty | setlist, Setlisty | Setlist, Setlists |
| Play, play mode | Hrať, režim hrania | Hrát, režim hraní | Spielen, Spielmodus |
| chord, chord notation | akord, zápis akordov | akord, zápis akordů | Akkord, Akkordschreibweise |
| key (of a song) | tónina | tónina | Tonart |
| transpose | transponovať | transponovat | transponieren |
| verse, chorus, intro | sloha, refrén, intro | sloka, refrén, intro | Strophe, Refrain, Intro |
| tag | tag | tag | Tag, Tags |
| private note | súkromná poznámka | soukromá poznámka | private Notiz |
| Band | Kapela | Kapela | Band |
| live room (heading / in a sentence) | Live room / miestnosť | Live room / místnost | Live room / Raum |
| leader, member | kapelník, člen | kapelník, člen | Bandleader (only as a label, see [German](#german-m312)), Mitglied |
| band access key | prístupový kľúč kapely | přístupový klíč kapely | Zugangsschlüssel der Band |
| nickname | prezývka | přezdívka | Spitzname |
| backup | záloha | záloha | Backup |
| sync | sync | sync | Sync |

- **The same in every further language** (CEO, 2026-12-25), so nobody has to ask again:
  - *tag*, *intro* and *sync* stay the English words, with the endings the language needs ("tagů", "syncu"). German too (CEO, 2026-12-26): "Tag, Tags", although "Tag" also means *day*; everybody understands it;
  - *songbook* and *library*, the user's own songs in the app, are both the language's word for a **library** ("knižnica", "knihovna"), not for a songbook. A printed songbook, as in the help of the notation, keeps its own word ("spevník", "zpěvník"). The landing page may say "spevník" and "pesničky" ("zpěvník", "písničky") where it introduces the app, because people search with these words ([landing-page.md](landing-page.md#search-and-sharing), T-302).
- **Tone:** the reader is addressed informally ("Vyber piesne", "Vyber písně"), as one musician talks to another; buttons are in the infinitive ("Uložiť", "Zrušiť").

## Notes for Design / Engineering

How it is built, the rules for a new text and *How to add a language*: [ARCHITECTURE.md — Texts and languages](../../../ARCHITECTURE.md#texts-and-languages) and the header comment of `app/src/ui/texts/en.js`.

## Out of scope

- Translating songs; a language per song; right-to-left languages.
- Help from volunteers through a translation service; the texts are drafted by an agent and read by a native speaker.
- **Further languages.** Adding one is cheap ([recipe](../../../ARCHITECTURE.md#how-to-add-a-language)). The order recommended by the analysis, each only when it has a native reader who plays and people who asked for it:

  | Order | Language | Why | What to look at |
  |---|---|---|---|
  | 1 | Polish | A neighbor with a similar language; `H` for B | Plural forms differ from Slovak: 22 takes the form of 2; `ł` in the search; names of song parts in chord lines |
  | 2 | Spanish | By far the most speakers | Notes are often called Do, Re, Mi: does the app need a third chord notation? Should a new song still start in German notation? Names of song parts in chord lines |
  | later | Portuguese (Brazil), Hungarian, French, Italian | The fonts are ready | French, Italian and Portuguese: the same question of Do, Re, Mi |
  | no | Ukrainian and others outside the Latin script | — | New fonts, so a bigger offline copy |

  Before the app is offered to an English-speaking public, ask again whether a new song should start in German notation.

## Open questions

None. *Automatic* as the default, the informal address, the sample songs staying untranslated, the heading *Live room* (sentences say *miestnosť* / *místnost*, the leader is *kapelník*) and German notation for a new song were decided by the CEO (2026-12-25).
