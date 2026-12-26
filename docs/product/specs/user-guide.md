# User guide

- **Status:** approved

<!-- The guide inside the app (M211): where it lives, how it opens offline, what it says, how it is found.
     The entrance on the About screen: settings.md. The languages of the static pages (this
     guide and Terms and privacy) are here too, M311. -->

## Purpose

A musician — at first a friend of the CEO, later anyone — can read how to install Setlist, how to keep their songs safe and how to get ready for a gig. The guide is part of the app: it is released with it, so it always describes the installed version, and it opens at a gig without a signal. Scope and the CEO's agreements: [M211](../../plan/milestones/M211-user-guide.md).

## Behavior

### Where it lives *(M211)*

- Rule: the guide is one static page of the app per language, in the folder `app/guide/` (English: `app/guide/index.html`), published with every version of the app. Everything of the guide lives in that folder. Prod has the prod guide and each preview the guide of its pull request; there is no choice of a guide version.
- Rule: the prod guide opens at `https://setlist.halitestudios.workers.dev/guide/` (Cloudflare's address for `guide/index.html`; `…/guide` and `…/guide/index.html` lead there too). A preview's guide is at the same path of the preview's address, e.g. `https://pr-212-setlist.halitestudios.workers.dev/guide/` (CEO, 2026-12-19: one folder, one file per language).
- Rule: the guide is one page with chapters, not one page per chapter: it can be read top to bottom, searched with the browser's *Find in page*, and printed or saved as a PDF in one go.
- Rule: the guide shows no app version: it comes from the same version as the app around it (the same offline copy), so it cannot describe another one.
- Rule: given the app's own scripts fail to start (an unexpected error, [app-shell.md](app-shell.md#unexpected-errors-m101)), then the guide still opens and reads in full: it is plain HTML and needs no JavaScript of the app.

### Opening and leaving it *(M211)*

- Rule: the guide is opened from the About screen, the **User guide** card ([settings.md — About and feedback](settings.md#about-and-feedback-m101)). It opens **in the same window**, also in the installed app — never in a new tab: on iPhone, a new tab of a home screen app opens Safari, which keeps no copy of the app, so the guide would not open offline.
- Rule: the top of the guide has the link **← Back** *(T-199)*. Given the guide was opened from the app or from the Halite Studios website (the landing page), then Back goes back in the history, like the browser's Back button: to the About screen, or to the landing page. Given it was opened from anywhere else (a direct link, a search engine, a browser that sends no referrer) or its script does not run, then Back opens the app's start screen (Songs), as a new start of the app. The browser's Back button and the Android back gesture lead back to where the guide was opened from (the app loads again there). In the iPhone home screen app there is no Back button, so the link is the way back.
- Rule: like the browser's Back button, Back first returns to an earlier place on the guide when a contents link was used before (each jump to a chapter is a step in the history). Accepted for a simple page (CEO, 2026-12-20).
- Rule: a link in the guide to a place inside the guide (the contents, a chapter) stays on the page. A link to another website (the GitHub repository, a browser's help page) opens in a new tab and says so with an ↗ sign; the guide has as few of them as possible.

### Offline *(M211)*

- Rule: given the app was opened once with a network, when the guide is opened without a network (airplane mode), then it opens in full with its look and fonts — in the browser tab and in the installed app, at each form of its address (`/guide/`, `/guide` and `/guide/index.html`), also with a query after the address (e.g. `/guide/?from=about`). `/guide` moves to `/guide/` first, as on the host, so the page's own relative links resolve inside its folder.
- Rule: given the guide is opened without a network on a device that never opened the app, then the browser shows its own error (as for the app itself, [install-offline.md](install-offline.md#offline)).
- Rule: the guide updates with the app by the rules of [Updates](install-offline.md#updates): a new text is read from the next start of the app.

### Look *(M211)*

- Rule: the guide uses the app's look — its fonts, colours, light and dark theme and accent colour — and follows the theme and accent colour chosen in Settings on that device; given the chosen theme cannot be read, then it follows the system's.
- Rule: it is readable on a 320 px phone in portrait without sideways scrolling, and on a tablet and a computer in one centered column.
- Rule: every preview's guide starts with the strip `Preview - GitHub PR-<number>`, as every screen of a preview ([environments.md — A preview is marked](environments.md#a-preview-is-marked-m103)).
- Rule: printing the guide (the browser's *Print*) gives the text on white paper, without the *Back* link.

### Contents *(M211)*

- Rule: the guide starts with its title "Setlist user guide", one line of what Setlist is, and a **contents** list linking every chapter.
- Rule: the chapters, in this order:
  1. **Install Setlist** — on Android (Chrome: *Install and create shortcut*, then *Install*), on iPhone and iPad (Safari: *Share → Add to Home Screen*, with *Open as Web App* left on; *Share* is in the menu next to the address or right in the bar), on a computer (Chrome or Edge: the install icon in the address bar, then *Next* or *Install* in the window that opens: Chrome asks *Next* first, Edge goes straight to *Install*, and the text names no browser for it). Every step has a picture (*UX and visual design*, T-281). Why to install: it opens like an app, works offline, and on iPhone keeps the songs safe from Safari's clean-up after about seven days ([install-offline.md](install-offline.md#good-to-know-affects-m005-and-m008)). That updates come by themselves, and what to do when the old version stays (T-282): open the app with a connection, close all its tabs and the installed app, open it again; a reload is not enough ([install-offline.md — Updates](install-offline.md#updates)); that the version is shown in *More → About Setlist*. That removing the app from the home screen deletes its songs. The languages of the app, where to change them, and that the guide is in the same languages, with the switch at its top (M311). Nothing about addresses, previews or test versions: they are not for the users of the guide (CEO, 2026-12-19).
  2. **Songs and setlists** — in a few lines each: add a song (the form, *Paste from clipboard*, the AI prompt), the chord format in one example, import a song file, make a setlist and play it in play mode. Points to *Help* (?) next to the fields for the details, so the guide does not repeat the form.
  3. **Keep your songs safe** — the songs live on this device unless the user shares or syncs them; *Back up everything* and where the file goes; restoring it with *Import*; a link to *Terms and privacy* ([terms-and-privacy.md](terms-and-privacy.md)) next to that line; the backup reminder; that a backup moves the songbook to another device or a new address; that removing the app from the iPhone home screen deletes its songs.
  4. **Sync between devices** — what sync is and is not (not a backup: a delete is synced too); connecting Google Drive in Settings; the first sync right after it and *Sync now*; conflicts in one sentence; disconnecting. No line about Google's test users: the Google project is in *Production* since [M214](../../plan/milestones/M214-google-production.md).
  5. **Live room** *(T-228)* — what a live room is and that it needs the internet but no account; starting a room (the band access key and how to ask for one, the PIN, letting people in, the right to switch, that the room plays the setlist as it was at the start); joining, and that who has the app on an iPhone types the PIN there; following in play mode, *Follow*, the *Room* button, a lost connection; *Lock*, *End room*, *Leave room* and the 24 hours; the setlist that stays on the device of everyone let in, that the next room replaces it and that it is not in the backup; a link to the privacy part of *Terms and privacy*. No limits and no messages: the app says them when they matter ([live-room.md](live-room.md)).
  6. **Keyboard and foot pedal** — what it says: [keyboard-and-pedal.md](keyboard-and-pedal.md#the-user-guide).
  7. **Before a gig** — a checklist: open the setlist on the device you will play from and go through it; open it once in airplane mode; charge the device and turn off its screen lock or let play mode keep the screen on; keep a fresh backup or a paper copy (*Print*); know where *Full screen* and the font size are; with a foot pedal, charge it, check its connection and mode and try each button on the setlist.
  8. **Help and feedback** — short: one sentence with the contact e-mail (the same address as the About screen) or an issue on GitHub ↗ (`https://github.com/besnik/setlist/issues`), and one tip that the e-mail from *More → About Setlist* already includes the app version (CEO, 2026-12-19).
- Rule: every chapter is a heading with its own anchor, so a chapter can be linked directly (e.g. `…/guide/#before-a-gig`, `…/guide/sk#before-a-gig`); the anchors are short English words that stay the same in every language.
- Rule: the guide names buttons and screens exactly as the app shows them (e.g. *Back up everything*, *Sync now*), in *italics*. It has no screenshots (they get old with every change of the look; an idea for automatic screenshots is in the [inbox](../../plan/inbox.md)); the steps of *Install Setlist* have drawn pictures *(T-281)*.
- Rule: the guide describes only what the app does in that version: a chapter for a feature that is not built comes with the feature.

### Tone of voice *(M211)*

What all public texts share (the person, the server, claims about data) is in the [writing style of public texts](../writing-style.md); here are the rules of the guide only.

The guide talks like a friend from the band: clear first, with a dry joke now and then (CEO, 2026-12-19: style B of three samples). Rejected: a plain, neutral manual (correct but cold for a free hobby app for guitarists) and a loud, slangy style (fun, but the information gets lost in it).

- Rule: every step, warning and name of a button or screen is plain and exact, with no joke in it or around it — e.g. *Removing the app from the home screen deletes its songs.* The guide is read before a gig, often in a hurry.
- Rule: at most one light remark per paragraph, never inside a list of steps that the user follows in order; a checklist item may end with one short remark after its plain instruction.
- Rule: the humour comes from a musician's life (the drummer, the battery, no signal in the club, a beer on the phone) and never laughs at the user.
- Rule: no puns, idioms or slang that do not translate: every remark must work in Slovak and Czech too ([M311](../../plan/milestones/M311-guide-and-landing-translations.md)).
- Rule: short sentences, contractions are fine (*you'll*, *don't*).
- Example (the agreed sample):

  > **Keep your songs safe**
  > Your songs live on this device, unless you share or sync them (*Terms and privacy*). That's the good news. The bad news: if your phone takes a swim in a beer, your songs go with it. So make a backup now and then: *More → Back up everything* puts all your songs and setlists in one file. Takes ten seconds, saves a gig.
  >
  > **Before a gig**
  > - Open the setlist on the device you'll actually play from. Not the laptop at home. That one.
  > - Switch on airplane mode and open it again. Venues are famous for great acoustics and zero signal.
  > - Charge the device. A dead phone plays a very short set.

### Languages *(M311)*

These rules hold for both static pages of the app, the guide and *Terms and privacy* ([terms-and-privacy.md](terms-and-privacy.md)).

- Rule: each page is in every language the app offers ([languages.md](languages.md)): English, Slovak, Czech and German. The guide in German is still planned ([M312](../../plan/milestones/M312-german.md), T-289); until then it opens in English there and says so. English is the source; a translation says the same, no more and no less.
- Rule: given the page is opened from the app, then it opens in the language the app shows now (with *Automatic* too). Given that language has no translation of the page yet, then it opens in English.
- Rule: given the page is opened by its address without a language (`…/guide/`, `…/terms/`), then it is in English, whatever the language of the browser or of the app. Nothing redirects (CEO, 2026-12-25).
- Rule: the top of the page has a **language switch**: a link for each language the page exists in, under the language's own name (English · Slovenčina · Čeština · Deutsch), the language shown now marked. The links are in a list that opens with one tap on the language shown now; the same tap, a tap outside the list or Escape closes it. It works without JavaScript (closed then only by the same tap) and offline. A page that exists in one language only has no switch.
- Rule: the switch changes only this page. The language of the app stays as chosen in Settings.
- Rule: the switch does not count for **← Back**: given the reader changed the language of the page, once or more, then Back leads where it would have led without the change (*Opening and leaving it*). Given the script does not run, Back opens the app, as everywhere. Accepted: after a jump to a chapter, Back first returns to the earlier places on the page, also in the language read before.
- Rule: a link between the two pages keeps the language: the Slovak guide links `../terms/sk`. Given the other page is not translated yet, it links the English one.
- Rule: a translation is published only after a native speaker has read it: the CEO for Slovak, a Czech colleague of the CEO for Czech, a native reader found by the CEO for German.
- Rule: the words are those of the app's [vocabulary](languages.md#vocabulary) and the reader is addressed informally ("Ťukni na *Uložiť*"). Names of buttons are the app's in that language; names of the browser and the phone are as Chrome, Edge and Safari show them in that language. The jokes are translated by their sense, not word by word.
- Rule: a pull request that changes the English text of a page changes its translations too.
- Rule: the files:
  - one file per language in `app/guide/`, named by the language code: `index.html` (English, the default) at `…/guide/`, `sk.html` at `…/guide/sk` and `cs.html` at `…/guide/cs`; a further language is one more file of the same kind (CEO, 2026-12-19);
  - each file holds only its text and the markup; the look lives in one shared style sheet, `app/guide/guide.css`, so a translation never copies a style;
  - all language files sit in the same folder, so they link the app's files by the same relative paths (`../`, `../styles/…`, `guide.css`) and a translation copies no path; the same files work at every address — prod, previews, an own domain later; the only absolute addresses are the canonical and the `hreflang` links (see *Search engines*);
  - the chapter anchors are the same in every language (see *Contents*).
- Rule: a unit test goes through every page of `app/guide/` *(T-273)* and fails when one has other chapters, or in another order, than the English one, when a name in italics is no text of the app in the language of the page (names of the browser and the phone are on a short list in the test), or when *Back* or the subject of the contact e-mail is not the app's text in that language.

### Search engines *(M211)*

- Rule: the prod guide can be found by search engines: it has the title "Setlist user guide", a `<meta name="description">` and a `<link rel="canonical">` to `https://setlist.halitestudios.workers.dev/guide/`, and real headings for its chapters.
- Rule *(M311)*: a page in another language has its own title, description and canonical link (`…/guide/sk`) in that language. Every page that exists in more languages names all of them, itself too, by `<link rel="alternate" hreflang="…">` with absolute prod addresses, and the English one also as `x-default`. The same holds for *Terms and privacy*.
- Rule: a preview's guide is `noindex`, as every file of a preview ([environments.md — Search engines](environments.md#search-engines-m103)).
- Rule: the guide is linked from the landing page ([landing-page.md](landing-page.md)); there is no second copy of its text there.

### Security *(M211)*

- Rule: the guide has the same strict Content Security Policy as `index.html`: only the app's own files load, and no inline script runs.

## UX and visual design

Tokens and components: [design guidelines](../design/guidelines.md). The guide is a **browse screen**: read before and between gigs, with full attention.

The look was **chosen from a prototype** in the session of T-186 (CEO, 2026-12-19): three clickable variants with the real text of *Install Setlist* and *Before a gig*, on a phone and a computer, in light and dark. Chosen: **B — chapter cards**.

- **The contents** are a surface card of link rows, as the cards of the Settings and About screens: each row the chapter's number (mono, in the colour of chords), its name (row text) and a chevron; rows divided by a line.
- **Every chapter** is its heading on the page (display font, heading size, the number before it) and its text in a surface card below it; subheadings inside the card in row text.
- **A warning** (e.g. *Removing the app from the home screen deletes its songs.*) is a plain line in bold on the page background inside the card, with an accent line on its start; no joke in it.
- **The pictures of the install steps** *(T-281; CEO, 2026-12-26, from a prototype)* are simplified drawings, not screenshots: each shows one step, with a ring or the accent button on the thing to tap and an arrow to it, in the accent colour. Two steps side by side where they fit, else below each other, each picture under its text.
  - Rule: they follow the theme and the accent colour, and are in the language of the page: the same drawing in every language, only its text is translated.
  - Rule: a name in a picture is the real one of the browser or the phone and is written in the step too. So the step reads in full without the picture, and a screen reader skips it.
  - Rejected: real screenshots with arrows drawn over them (one language and one theme for all readers, old after a change of the browser).
- **Back** is a pill on the surface colour with a back chevron, in the flow at the top.

Rejected:

- **A — article** (one column of text on the page background, chapters divided by a line): correct, but looks least like the app on a phone.
- **C — foldable chapters** (native `<details>`): the shortest page, but *Find in page* and printing may miss a closed chapter, which breaks the rule that the guide is searched and printed in one go.

The layout:

```
┌────────────────────────────────┐
│ ← Back                         │  link at the top, in the flow (scrolls away)
│                                │
│ Setlist user guide             │  h1
│ Your songs and setlists,       │  muted, one line of what Setlist is
│ ready for the stage.           │
│                                │
│ Contents                       │
│  1 Install Setlist             │  links to the chapters, each ≥ 44 px high
│  2 Songs and setlists          │
│  …                             │
│                                │
│ Install Setlist                │  h2 per chapter, with its anchor
│ …text, short lists…            │
└────────────────────────────────┘
```

- No new tokens; the guide's own layout is one style sheet (`guide/guide.css`) on top of the app's `tokens.css`, `fonts.css` and `base.css`.
- Print: white paper and black text also in the dark theme; no back link, no preview strip, the cards without their padding.

The sizes, spacing and line length live in `app/guide/guide.css`.

- **The language switch** *(M311; CEO, 2026-12-25, from a prototype)*: on the row of *Back*, at its other end, a pill like *Back* with the flag and the name of the language shown and an arrow down. It opens a card with a row for each language: flag, name, and a tick at the one shown. The flags are those of the *Language* setting ([languages.md](languages.md#ux-and-visual-design)), never alone: a flag stands for a country. Each row at least 44 px high; it fits a 320 px phone; it is not printed.
  - Not plain links beside *Back* (on a 320 px phone they fall to a line of their own) and not a bar with flags on a line of its own (it pushes the text down, and a fourth language does not fit a phone).

## Notes for Design / Engineering

How the pages in more languages, the switch and *Back* work, and what a further language needs: [ARCHITECTURE.md — Static pages and their languages](../../../ARCHITECTURE.md#static-pages-and-their-languages).

The files of the guide and the one rule for every form of a page's address (service worker and dev server) are described in [ARCHITECTURE.md](../../../ARCHITECTURE.md#offline-and-updates); the preview strip on every page in [ARCHITECTURE.md — Addresses](../../../ARCHITECTURE.md#addresses) (*CI*) and the header of `tools/build.js`.

## Out of scope

- A redirect by the browser's language; a language of the guide remembered for the next time; the switch keeping the place on the page (it opens the other language at its top).
- Screenshots, videos and animated pictures; pictures in the other chapters (later, maybe made by Playwright: [inbox](../../plan/inbox.md)).
- Help inside the screens beyond the existing *Help* (?) next to fields; a "first start" tour.
- A search box in the guide (the browser's *Find in page* serves).
- A version line, a changelog or "what's new".
- The terms of use and the privacy notice: one page of their own next to the guide ([terms-and-privacy.md](terms-and-privacy.md)).
- A chapter on what Setlist does not do (CEO, 2026-12-19: not in the guide).

## Open questions

None. Besides the tone of voice and the chapters above, the CEO decided the entrance and the address on 2026-12-19:

- **Entrance:** a **User guide card** right below the card of the app on the About screen, opening offline in the same window; no row in Settings (the milestone outline had Settings). Rejected: an item in the More menu.
- **Address and files:** one folder `app/guide/`, one file per language named by its code — `…/guide/` (English), `…/guide/sk`, `…/guide/cs`. Rejected: files at the root of the app (`guide.sk.html` at `…/guide.sk`: the root fills up with every language) and a subfolder per language (`…/guide/sk/`: English would sit one level higher, so the relative paths would differ per language).
