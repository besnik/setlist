# Languages

- **Status:** approved

## Purpose

A Slovak or Czech musician uses the whole app in their own language. English is the source of all texts and the fallback. Scope and the CEO's agreements: [M310](../../plan/milestones/M310-slovak-and-czech.md); how it is built: [ADR P-0017](../decisions/P-0017-translation-of-the-app.md). The guide, the landing page and *Terms and privacy* are translated in [M311](../../plan/milestones/M311-guide-and-landing-translations.md).

## Behavior

### Choosing the language *(M310)*

- Rule: Settings has the setting **Language** with these values: **Automatic** (the default), then every offered language under its own name, whatever the app's language is: **English**, **Slovenčina**, **Čeština**. A language is offered only when its translation is complete and read by a native speaker.
- Rule: given *Automatic*, then the app takes the first language of the browser's list of preferred languages that it offers (`sk-SK` counts as `sk`); given none is offered, then English. The setting shows which language *Automatic* means now, e.g. "Automatic (Slovenčina)".
- Rule: given the user chooses a language, then it is saved at once and the Settings screen shows in it at once, at the same scroll position and with the focus on the choice; every screen opened after it, also the one Back returns to, is in the new language. Nothing is reloaded: a live room stays connected. While a sync runs, the choice is disabled, as *Reset data…* waits for it too.
- Rule: given the app starts, then its very first picture with any text is already in the chosen language (no flash of English).
- Rule: the page's `lang` attribute is the language shown, so the browser does not offer to translate the app and hyphenates and reads it correctly.
- Rule: the setting belongs to the device, as the theme: remembered across restarts and updates, not in exported files, the backup or the sync, and *Reset data…* does not change it. Given the stored value cannot be read or is not an offered language, then *Automatic* is used; given the browser does not allow storage, the choice is kept while the app is open.
- Rule: a musician who already uses the app with a Slovak or Czech browser gets the translation with the update, without choosing anything.

### What is translated *(M310)*

- Rule: every text of the screens is translated: headings, buttons, menus, fields and their hints, messages, questions, names of buttons without a text (`aria-label`), the label of the key in print, the text of *Share link*, and the subject and the text of the prepared e-mails.
- Rule: these stay as they are in every language:
  - what the user wrote: songs, setlists, tags, notes, names;
  - the sample songs and the sample setlists, their names included (they are data, with the same ids on every device);
  - the AI prompt ([songs.md](songs.md#bringing-songs-in-m011)) and ChordPro directives;
  - names: Setlist, ChordPro, YouTube, Google Drive, and the names of the languages in the *Language* setting;
  - the names of exported files, the log, the description of the page for search engines (`index.html`), and the technical line of the feedback e-mail.
- Rule: a text may stay in English on purpose where musicians use the English word or the language has no good one (CEO, 2026-12-25). Such a text is named in the language's own list, so it is told apart from a forgotten one.
- Rule: the guide and *Terms and privacy* open in English until [M311](../../plan/milestones/M311-guide-and-landing-translations.md).
- Rule: the language changes nothing else: neither the *Chord notation* nor the notation of a new song, nor the order of songs, setlists and tags (accented letters stay with their base letter, [songs.md](songs.md)).

### Fallback *(M310)*

- Rule: given a text is missing in the chosen language, then the app shows it in English, a count with the English plural rules; the rest of the screen stays in the chosen language.
- Rule: given the file of the chosen language cannot be loaded, then the whole app starts in English, the log says so, and the choice stays stored for the next start.
- Rule: all languages are part of the offline copy of the app: a change of language works without a network.

### Sentences, numbers and dates *(M310)*

- Rule: a count has the form its language needs: "1 pieseň, 2 piesne, 5 piesní", "1 píseň, 2 písně, 5 písní". This holds for every message with a number, also inside a sentence.
- Rule: a sentence is translated whole, never put together from translated pieces, so each language can have its own word order. The one exception is a list after a colon whose items are complete phrases (the summary line of an import).
- Rule: dates follow the language: "12 December at 18:04", "12. decembra o 18:04", "12. prosince v 18:04"; the short dates of the song form too ("12 Dec 2026"); the time is always in 24 hours. English shows the same dates as today.
- Rule: a name the user chose (a nickname, a song, a room) stands in a sentence only where it needs no ending, e.g. in quotes; no sentence guesses the gender of a person ("Kapelník ťa odobral" is avoided).

### Reserved nicknames *(M310)*

- Rule: the word for the leader of a live room in every offered language is a reserved nickname on the server, as "Leader" is today ([live-room.md](live-room.md)), whatever the language of the person who asks to join: "Leader" and "Kapelník" (the same word in Slovak and Czech). They are one list in `domain/nickname.js` (`RESERVED_NICKNAMES`), read by the server; a unit test fails when the word of an offered language is not on it.

### Checks *(M310)*

- Rule: a unit test fails, with the name of the key and the language, when in a language marked complete (a language is marked complete before it is offered; while its translation is being written, only the keys it already has are checked):
  - a key of English is missing and not on the list of texts left in English, or is in both;
  - a text is empty, or the same as in English and not on that list;
  - a key does not exist in English (a leftover);
  - its placeholders (`{name}`) are not those of the English text;
  - a plural form is missing (the forms the browser's rules give for whole numbers from 0 to 200 in that language) or one too many;
  - it holds HTML.
- Rule: `npm run check` fails when a file of `ui/` or `domain/` has a text for the user outside the dictionaries: letters between the tags of an `html` template or in its `aria-label`, `placeholder`, `title` or `alt`, or a string that reads as a sentence or a label (a capital letter first, or several words, also a number and a word), or a plural made in the code (`count === 1 ? 'song' : 'songs'`). Log lines, messages of thrown errors, values that are only compared, the AI prompt and a short list of names (Setlist, ChordPro, …) are left out. It also fails when the code asks for a key English does not have, when a file asks for a key without importing the function, when a key is put together in the code, when a key is used nowhere, and when English has a key twice.

## UX and visual design

- The *Language* section is the first one in Settings: who cannot read the app's language finds it without scrolling. Its heading has a **globe**, the same in every language, quiet (muted), before the word.
- **The look** (T-265; chosen by the CEO from a clickable prototype, 2026-12-25): the card holds **one row** with the flag and the name of the language chosen now and an arrow at the end; it opens a **dialog** "Language" with the list. A choice closes the dialog and applies at once; *Close*, Escape and a tap outside change nothing.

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
                                    │                     Close  │
                                    └────────────────────────────┘
```

- A row of the dialog looks like a radio choice, but is a button (the chosen one `aria-current`, with the focus): with radios, the first press of an arrow key would choose and close.
- **Flags** (CEO, 2026-12-25): a small drawing beside the name, never alone, because a flag stands for a country and not for a language; not an emoji, which Windows does not show. English has the British one, as its dates are written the British way; *Automatic* has the flag of the language it means now. Asked again before a language of several countries (Spanish, Portuguese) is added.
- Rejected: every language a row of its own in the card (grows with each language), the system's drop-down list (looks different on every device).
- Slovak and Czech texts are often longer than English ones. Every screen, dialog and panel passes the layout sweep at 320 px in each offered language: no sideways scroll, no cut label of a button or tab, touch targets of 44 px. Where a text does not fit, a shorter word comes first, then the style: the button *Add songs* in the bottom bar of a setlist is only "Pridať" in Slovak, because "Pridať piesne" does not fit beside "Pokračovať" (T-266).

### Vocabulary

One word for one thing in the whole app, later also in the guide. *Live room*, *miestnosť* and *kapelník* are decided (CEO, 2026-12-25); the Slovak and the Czech words are confirmed too (CEO, 2026-12-25, T-263 and T-268).

| English | Slovak | Czech |
|---|---|---|
| song, Songs | pieseň, Piesne | píseň, Písně |
| songbook, library | knižnica | knihovna |
| setlist, Setlists | setlist, Setlisty | setlist, Setlisty |
| Play, play mode | Hrať, režim hrania | Hrát, režim hraní |
| chord, chord notation | akord, zápis akordov | akord, zápis akordů |
| key (of a song) | tónina | tónina |
| transpose | transponovať | transponovat |
| verse, chorus, intro | sloha, refrén, intro | sloka, refrén, intro |
| tag | tag | tag |
| private note | súkromná poznámka | soukromá poznámka |
| Band | Kapela | Kapela |
| live room (heading / in a sentence) | Live room / miestnosť | Live room / místnost |
| leader, member | kapelník, člen | kapelník, člen |
| band access key | prístupový kľúč kapely | přístupový klíč kapely |
| nickname | prezývka | přezdívka |
| backup | záloha | záloha |
| sync | sync | sync |

- **The same in every further language** (CEO, 2026-12-25), so nobody has to ask again:
  - *tag*, *intro* and *sync* stay the English words, with the endings the language needs ("tagů", "syncu");
  - *songbook* and *library*, the user's own songs in the app, are both the language's word for a **library** ("knižnica", "knihovna"), not for a songbook. A printed songbook, as in the help of the notation, keeps its own word ("spevník", "zpěvník").
- **Tone:** the reader is addressed informally ("Vyber piesne", "Vyber písně"), as one musician talks to another; buttons are in the infinitive ("Uložiť", "Zrušiť").

## Notes for Design / Engineering

- **Files:** `ui/texts.js` (the module: `t(key, values)`; `tParts(key, pieces)` for a sentence with `html` pieces; loading and setting the language; the dates), `ui/texts/languages.js` (the list: code, own name, loader, complete or not, offered or not; a test can pass its own list), `ui/texts/en.js`, `sk.js`, `cs.js` (keys and values, and the list of texts left in English). `domain/language.js`: which language *Automatic* means (pure: the browser's list and the offered codes in, a code out). `ui/language.js`: the setting, the start and the choice. `components/language-section.js` and `components/flag.js`: the row, the dialog, the flags. The preference in `data/settings-repository.js`.
- Views and components may import `ui/texts.js` (rule 9 of the check gets one more allowed import). The current language is the only state it holds; it changes at the start and in Settings.
- **Keys** are flat, `<area>.<what>` (`setlists.empty.title`), shared words under `common.`. A key is always written out in the code, never put together, so the check can find it.
- **Placeholders** `{name}`; a plural is `{ one: '{count} song', other: '{count} songs' }`, chosen by `count`. A sentence that counts songs and setlists ("2 songs and 1 setlist that differ") has one placeholder `{items}` for the finished counts and its form is chosen by their total. The summary line of an import is a list of such parts, each a key of its own; no word may agree with these counts in gender or number, so the translation puts them last ("už máš 3 piesne a 1 setlist", "odlišné: 2 piesne"), so the English texts did not have to change (T-260).
- **Texts fixed when a module loads** become functions or keys, or they would keep the first language: the labels of `components/tab-bar.js` and `components/menu.js`, the options of `views/settings-view.js` and `views/song-form-view.js`, `LABELS` of `components/start-block.js`.
- **Messages of the domain** are codes with values, worded by the UI, the shared lines in `ui/wording/` (T-255; [ARCHITECTURE.md](../../../ARCHITECTURE.md#texts-and-languages)).
- **Text in CSS:** a style sheet holds no words; it shows a text from an attribute of the element (`attr()`), as `styles/print.css` does with "Key:" of the song header.
- **Settings after a change of language** (T-265): `settings-screen.js` draws the screen again without `show()`, which would scroll to the top and start the sync flow anew; the Sync card is moved over as it is (`redraw` of `sync-flow.js`), so what the flow waits for goes on. The flow tells the screen when it is busy (`onBusy`) and the row is disabled.
- A key missing in English is a mistake the check finds; if one gets through, the app logs it and shows the key rather than stopping in the middle of a gig.
- The fonts hold Latin and Latin Extended (`app/assets/fonts/README.md`), enough for every language of the table below.
- E2e tests run in English: `locale: 'en-US'` is written in `playwright.config.js`.

## Out of scope

- The guide, the landing page and *Terms and privacy* (M311); translating songs; a language per song; right-to-left languages.
- Help from volunteers through a translation service; the texts are drafted by an agent and read by a native speaker.
- **Further languages.** Not in M310, which makes adding one cheap. The order recommended by the analysis, each only when it has a native reader who plays and people who asked for it:

  | Order | Language | Why | What to look at |
  |---|---|---|---|
  | 1 | German | A large group of guitarists next door; `H` for B is already in the app; two plural forms | The longest words: layout at 320 px |
  | 2 | Polish | A neighbor with a similar language; `H` for B | Plural forms differ from Slovak: 22 takes the form of 2 |
  | 3 | Spanish | By far the most speakers | Notes are often called Do, Re, Mi: does the app need a third chord notation? |
  | later | Portuguese (Brazil), Hungarian, French, Italian | The fonts are ready | French, Italian and Portuguese: the same question of Do, Re, Mi |
  | no | Ukrainian and others outside the Latin script | — | New fonts, so a bigger offline copy |

## Open questions

None. Decided by the CEO on 2026-12-25, as recommended:

- Our own module and dictionaries as JavaScript files with only keys and values ([P-0017](../decisions/P-0017-translation-of-the-app.md)).
- *Automatic* (the browser's language) is the default.
- Informal address (tykanie) in Slovak and Czech.
- The heading stays *Live room*, sentences say *miestnosť* / *místnost*; the leader is *kapelník*.
- The sample songs and setlists are not translated.
- A new song's notation starts as German in every language, as today; to be asked again with Spanish or for an English-speaking public.
