# User guide

- **Status:** draft

<!-- The guide inside the app (M211): where it lives, how it opens offline, what it says, how it is found.
     The entrance on the About screen: settings.md. Translations: M311. -->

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

- Rule: the guide is opened from the About screen, row **User guide** ([settings.md — About and feedback](settings.md#about-and-feedback-m101)). It opens **in the same window**, also in the installed app — never in a new tab: on iPhone, a new tab of a home screen app opens Safari, which keeps no copy of the app, so the guide would not open offline.
- Rule: the top of the guide has the link **← Back to Setlist**; it opens the app's start screen (Songs), as a new start of the app. The browser's Back button and the Android back gesture lead back to the About screen (the app loads again there). In the iPhone home screen app there is no Back button, so the link is the way back.
- Rule: a link in the guide to a place inside the guide (the contents, a chapter) stays on the page. A link to another website (the GitHub repository, a browser's help page) opens in a new tab and says so with an ↗ sign; the guide has as few of them as possible.

### Offline *(M211)*

- Rule: given the app was opened once with a network, when the guide is opened without a network (airplane mode), then it opens in full with its look and fonts — in the browser tab and in the installed app, at each form of its address (`/guide/`, `/guide` and `/guide/index.html`), also with a query after the address (e.g. `/guide/?from=about`). `/guide` moves to `/guide/` first, as on the host, so the page's own relative links resolve inside its folder.
- Rule: given the guide is opened without a network on a device that never opened the app, then the browser shows its own error (as for the app itself, [install-offline.md](install-offline.md#offline)).
- Rule: the guide updates with the app by the rules of [Updates](install-offline.md#updates): a new text is read from the next start of the app.

### Look *(M211)*

- Rule: the guide uses the app's look — its fonts, colours, light and dark theme and accent colour — and follows the theme and accent colour chosen in Settings on that device; given the chosen theme cannot be read, then it follows the system's.
- Rule: it is readable on a 320 px phone in portrait without sideways scrolling, and on a tablet and a computer in one centered column.
- Rule: every preview's guide starts with the strip `Preview - GitHub PR-<number>`, as every screen of a preview ([environments.md — A preview is marked](environments.md#a-preview-is-marked-m103)).
- Rule: printing the guide (the browser's *Print*) gives the text on white paper, without the *Back to Setlist* link.

### Contents *(M211)*

- Rule: the guide starts with its title "Setlist user guide", one line of what Setlist is, and a **contents** list linking every chapter.
- Rule: the chapters, in this order:
  1. **Install Setlist** — on Android (Chrome: *Install app*), on iPhone and iPad (Safari: *Share → Add to Home Screen*), on a computer (Chrome or Edge: the install icon in the address bar). Why to install: it opens like an app, works offline, and on iPhone keeps the songs safe from Safari's clean-up after about seven days ([install-offline.md](install-offline.md#good-to-know-affects-m005-and-m008)). That removing the app from the home screen deletes its songs. Nothing about addresses, previews or test versions: they are not for the users of the guide (CEO, 2026-12-19).
  2. **Songs and setlists** — in a few lines each: add a song (the form, *Paste from clipboard*, the AI prompt), the chord format in one example, import a song file, make a setlist and play it in play mode. Points to *Help* (?) next to the fields for the details, so the guide does not repeat the form.
  3. **Keep your songs safe** — the songs live only on this device; *Back up everything* and where the file goes; restoring it with *Import*; the backup reminder; that a backup moves the songbook to another device or a new address; that removing the app from the iPhone home screen deletes its songs.
  4. **Sync between devices** — what sync is and is not (not a backup: a delete is synced too); connecting Google Drive in Settings; *Sync now*; conflicts in one sentence; disconnecting. While the Google project is in *Testing* ([M214](../../plan/milestones/M214-google-production.md)), one line that a friend must ask the author to be added first.
  5. **Before a gig** — a checklist: open the setlist on the device you will play from and go through it; open it once in airplane mode; charge the device and turn off its screen lock or let play mode keep the screen on; keep a fresh backup or a paper copy (*Print*); know where *Full screen* and the font size are.
  6. **What Setlist does not do** — no account and no server of ours, no tracking; no songs from the internet (bring your own); no audio, metronome or backing tracks; no band sharing yet; no automatic backup.
  7. **Help and feedback** — the contact e-mail (the same address as the About screen), what to write in a problem report (the e-mail from About fills in the version and the browser), and the source code on GitHub ↗.
- Rule: every chapter is a heading with its own anchor, so a chapter can be linked directly (e.g. `…/guide/#before-a-gig`, later `…/guide/sk#before-a-gig`); the anchors are short English words that stay the same in every language.
- Rule: the guide names buttons and screens exactly as the app shows them (e.g. *Back up everything*, *Sync now*), in *italics*. It has no screenshots in the first version (text first: screenshots get old with every change of the look; an idea for automatic screenshots is in the [inbox](../../plan/inbox.md)).
- Rule: the guide describes only what the app does in that version: a chapter for a feature that is not built (the live room, [M300](../../plan/milestones/M300-live-room.md)) comes with the feature.

### Tone of voice *(M211)*

The guide talks like a friend from the band: clear first, with a dry joke now and then (CEO, 2026-12-19: style B of three samples). Rejected: a plain, neutral manual (correct but cold for a free hobby app for guitarists) and a loud, slangy style (fun, but the information gets lost in it).

- Rule: every step, warning and name of a button or screen is plain and exact, with no joke in it or around it — e.g. *Removing the app from the home screen deletes its songs.* The guide is read before a gig, often in a hurry.
- Rule: at most one light remark per paragraph, never inside a list of steps that the user follows in order; a checklist item may end with one short remark after its plain instruction.
- Rule: the humour comes from a musician's life (the drummer, the battery, no signal in the club, a beer on the phone) and never laughs at the user.
- Rule: no puns, idioms or slang that do not translate: every remark must work in Slovak and Czech too ([M311](../../plan/milestones/M311-guide-and-landing-translations.md)).
- Rule: short sentences, the user is *you*, contractions are fine (*you'll*, *don't*).
- Example (the agreed sample):

  > **Keep your songs safe**
  > Your songs live only on this device — no account, no cloud of ours, nobody watching. That's the good news. The bad news: if your phone takes a swim in a beer, your songs go with it. So make a backup now and then: *More → Back up everything* puts all your songs and setlists in one file. Takes ten seconds, saves a gig.
  >
  > **Before a gig**
  > - Open the setlist on the device you'll actually play from. Not the laptop at home. That one.
  > - Switch on airplane mode and open it again. Venues are famous for great acoustics and zero signal.
  > - Charge the device. A dead phone plays a very short set.

### Languages *(M211)*

- Rule: the first guide is in English, the default language of the app ([app-shell.md](app-shell.md#language)); its page says `lang="en"`.
- Rule: the guide is built ready for more languages (the translations come in [M311](../../plan/milestones/M311-guide-and-landing-translations.md)):
  - one file per language in `app/guide/`, named by the language code: `index.html` (English, the default) at `…/guide/`, later `sk.html` at `…/guide/sk` and `cs.html` at `…/guide/cs`; a further language is one more file of the same kind (CEO, 2026-12-19);
  - each file holds only its text and the markup; the look lives in one shared style sheet, `app/guide/guide.css`, so a translation never copies a style;
  - all language files sit in the same folder, so they link the app's files by the same relative paths (`../`, `../styles/…`, `guide.css`) and a translation copies no path; the same files work at every address — prod, previews, an own domain later; the only absolute address is the canonical link (see *Search engines*);
  - the chapter anchors are the same in every language (see *Contents*).

### Search engines *(M211)*

- Rule: the prod guide can be found by search engines: it has the title "Setlist user guide", a `<meta name="description">` and a `<link rel="canonical">` to `https://setlist.halitestudios.workers.dev/guide/`, and real headings for its chapters.
- Rule: a preview's guide is `noindex`, as every file of a preview ([environments.md — Search engines](environments.md#search-engines-m103)).
- Rule: the guide is linked from the landing page when it comes ([M212](../../plan/milestones/M212-landing-page.md)); there is no second copy of its text there.

### Security *(M211)*

- Rule: the guide has the same strict Content Security Policy as `index.html`: only the app's own files load, and no inline script runs.

## UX and visual design

Tokens and components: [design guidelines](../design/guidelines.md). The guide is a **browse screen**: read before and between gigs, with full attention.

The look was **chosen from a prototype** in the session of T-186 (CEO, 2026-12-19): three clickable variants with the real text of *Install Setlist* and *Before a gig*, on a phone and a computer, in light and dark. Chosen: **B — chapter cards**.

- **The contents** are a surface card of link rows, as the cards of the Settings and About screens: each row the chapter's number (mono, in the colour of chords), its name (row text) and a chevron; rows divided by a line.
- **Every chapter** is its heading on the page (display font, heading size, the number before it) and its text in a surface card below it; subheadings inside the card in row text.
- **A warning** (e.g. *Removing the app from the home screen deletes its songs.*) is a plain line in bold on the page background inside the card, with an accent line on its start; no joke in it.
- **Back to Setlist** is a pill on the surface colour with a back chevron, in the flow at the top.

Rejected:

- **A — article** (one column of text on the page background, chapters divided by a line): correct, but looks least like the app on a phone.
- **C — foldable chapters** (native `<details>`): the shortest page, but *Find in page* and printing may miss a closed chapter, which breaks the rule that the guide is searched and printed in one go.

The layout:

```
┌────────────────────────────────┐
│ ← Back to Setlist              │  link at the top, in the flow (scrolls away)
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

- Body text in the app's body size, line length at most about 70 characters on a computer.
- Every link and the contents rows at least `--touch-min` (44 px) high.
- No new tokens; a new style sheet only for the guide's layout (`guide/guide.css`), which reuses `tokens.css`, `fonts.css` and `base.css`.
- Print: white paper and black text also in the dark theme; no back link, no preview strip, the cards without their padding.

## Notes for Design / Engineering

Working notes for M211; removed when it closes.

- **Files.** `app/guide/index.html` (the English text and its markup) and `app/guide/guide.css` (the guide's layout, shared by every language later). The page loads `../styles/fonts.css`, `../styles/tokens.css`, `../styles/base.css` (check that `base.css` brings nothing of the app shell that the guide does not want), `guide.css`, and `../theme-start.js` for the chosen theme and accent (a small classic script; given it fails, the system theme stays); icons from `../assets/icons/`. No `src/` module. `ARCHITECTURE.md` (folders: the line about a future `guide/` part becomes `app/guide/`, a folder of pages inside the app, not a part of its own; *Offline and updates*) is updated.
- **Offline file list.** `guide/index.html` and `guide/guide.css` go into `FILES` of `sw.js`; `npm run check` already demands it (rule 7: every `.html` under `app/` is a published file).
- **Forms of an address.** Cloudflare's static assets (default `auto-trailing-slash`) serve `x/index.html` at `x/` and `x/sk.html` at `x/sk`, and redirect the other forms there (checked on prod: `/index.html` → `307` to `/`). The service worker follows the same rule for every page in `FILES`, in one place, not a special case per page: a path ending in `/` is `index.html` of that folder; a path without an extension is that `.html` file, or `index.html` of that folder (`/guide` → `guide/index.html`); a path with `.html` is the file itself. It replaces today's `START_PAGES` (`./` and `index.html`) and serves the later languages and the pages of M213 without a change; applied after the query is stripped (as today). The cached copy is a new `Response` (as today), so a redirected response is never handed to a navigation. The app's link is the relative `guide/`.
- **Dev server.** `tools/serve.js` follows the same rule (today it answers a folder only with its `index.html`; it adds `/guide` → `guide/index.html` and `/guide/sk` → `guide/sk.html`), so development matches Cloudflare.
- **Updates.** A waiting new version must not activate because the user went from the app to the guide and back: check it in the e2e tests of offline and updates (`tests/app/e2e/offline.spec.js`): the guide opens offline at each form of its address; going app → guide → app keeps the running version; after a new version was installed and is waiting, the guide still shows the old text until the next start.
- **Preview strip.** `tools/build.js` puts the strip into every `.html` page it publishes (`index.html`, `guide/index.html`, later every language file), not a list to keep up to date. Today it inserts the strip before `<main id="app">` and throws without it; the insertion point is generalized (e.g. right after `<body>`), so it fits every page. Unit test: the preview's guide has the strip, prod's none.
- **Head of the page.** CSP meta copied from `index.html` (no `connect-src` or `frame-src` needed — the narrowest that works), `lang="en"`, title, description, canonical, `color-scheme`, `theme-color` pair, icons. A unit test checks the head (as the `index.html` test of T-132) and that every contents link points to an existing heading id.
- **Entrance (T-187, done).** `components/link-row.js` is external only (`target="_blank"`, ↗) and a plain row reads like text, so the entrance is its own element, the guide card in `about-view.js` (a plain link to `guide/`, no `target`) — never the external row, which would open Safari on iPhone and break offline. A first try with a same-window variant of the link row was rejected by the CEO (nobody saw it could be tapped); four looks were compared in a prototype and the card was chosen, with the note "New here? Learn how to use Setlist." (not "install", because the guide is more than the install chapter). `about-view.js` drops the *Documentation* row and `tests/app/unit/about-view.test.js` follows.
- **Print.** `guide/guide.css` hides the back link; check it gives white paper also in dark theme.
- **Review.** Offline and updates is a risky area: light QA for T-186 (QA lead, [reviews](../../harness/operating-model.md#reviews)).

## Out of scope

- A guide in Slovak and Czech ([M311](../../plan/milestones/M311-guide-and-landing-translations.md)), a language switch and `hreflang` links (with the translations).
- Screenshots, videos and animated pictures (later, maybe made by Playwright: [inbox](../../plan/inbox.md)).
- Help inside the screens beyond the existing *Help* (?) next to fields; a "first start" tour.
- A search box in the guide (the browser's *Find in page* serves).
- A version line, a changelog or "what's new".
- The terms of use and the privacy notice: their own pages next to the guide in [M213](../../plan/milestones/M213-terms-and-privacy.md) (CEO, 2026-12-09).
- The chapters for the live room ([M300](../../plan/milestones/M300-live-room.md)): with that feature.

## Open questions

None. Decided by the CEO on 2026-12-19:

- **Entrance:** a **User guide card** right below the card of the app on the About screen (the section below it is now called *Feedback*), opening offline in the same window; the planned *Documentation* row is dropped; no row in Settings (the milestone outline had Settings). Rejected: an item in the More menu.
- **Address and files:** one folder `app/guide/`, one file per language named by its code — `…/guide/` (English), later `…/guide/sk`, `…/guide/cs`. Rejected: files at the root of the app (`guide.sk.html` at `…/guide.sk`: the root fills up with every language) and a subfolder per language (`…/guide/sk/`: English would sit one level higher, so the relative paths would differ per language).
- **Tone of voice:** style B, a friend from the band (see *Tone of voice*).
- **Chapters:** the seven above (the outline's install, backup, checklist and what the app does not do, plus *Songs and setlists*, *Sync* and *Help and feedback*).
