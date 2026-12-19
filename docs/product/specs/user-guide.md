# User guide

- **Status:** draft

<!-- The guide inside the app (M211): where it lives, how it opens offline, what it says, how it is found.
     The entrance on the About screen: settings.md. Translations: M311. -->

## Purpose

A musician — at first a friend of the CEO, later anyone — can read how to install Setlist, how to keep their songs safe and how to get ready for a gig. The guide is part of the app: it is released with it, so it always describes the installed version, and it opens at a gig without a signal. Scope and the CEO's agreements: [M211](../../plan/milestones/M211-user-guide.md).

## Behavior

### Where it lives *(M211)*

- Rule: the guide is one static page of the app, `app/guide.html`, published with every version of the app. Prod has the prod guide and each preview the guide of its pull request; there is no choice of a guide version.
- Rule: the prod guide opens at `https://setlist.halitestudios.workers.dev/guide` (Cloudflare's address for `guide.html`; `…/guide.html` leads there too). A preview's guide is at the same path of the preview's address, e.g. `https://pr-212-setlist.halitestudios.workers.dev/guide`.
- Rule: the guide is one page with chapters, not one page per chapter: it can be read top to bottom, searched with the browser's *Find in page*, and printed or saved as a PDF in one go.
- Rule: the guide shows no app version: it comes from the same version as the app around it (the same offline copy), so it cannot describe another one.
- Rule: given the app's own scripts fail to start (an unexpected error, [app-shell.md](app-shell.md#unexpected-errors-m101)), then the guide still opens and reads in full: it is plain HTML and needs no JavaScript of the app.

### Opening and leaving it *(M211)*

- Rule: the guide is opened from the About screen, row **User guide** ([settings.md — About and feedback](settings.md#about-and-feedback-m101)). It opens **in the same window**, also in the installed app — never in a new tab: on iPhone, a new tab of a home screen app opens Safari, which keeps no copy of the app, so the guide would not open offline.
- Rule: the top of the guide has the link **← Back to Setlist**; it opens the app's start screen (Songs), as a new start of the app. The browser's Back button and the Android back gesture lead back to the About screen (the app loads again there). In the iPhone home screen app there is no Back button, so the link is the way back.
- Rule: a link in the guide to a place inside the guide (the contents, a chapter) stays on the page. A link to another website (the GitHub repository, a browser's help page) opens in a new tab and says so with an ↗ sign; the guide has as few of them as possible.

### Offline *(M211)*

- Rule: given the app was opened once with a network, when the guide is opened without a network (airplane mode), then it opens in full with its look and fonts — in the browser tab and in the installed app, at both of its addresses (`/guide` and `/guide.html`), also with a query after the address (e.g. `/guide?from=about`).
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
  1. **Install Setlist** — on Android (Chrome: *Install app*), on iPhone and iPad (Safari: *Share → Add to Home Screen*), on a computer (Chrome or Edge: the install icon in the address bar). Why to install: it opens like an app, works offline, and on iPhone keeps the songs safe from Safari's clean-up after about seven days ([install-offline.md](install-offline.md#good-to-know-affects-m005-and-m008)). That every address is its own app with its own songs.
  2. **Songs and setlists** — in a few lines each: add a song (the form, *Paste from clipboard*, the AI prompt), the chord format in one example, import a song file, make a setlist and play it in play mode. Points to *Help* (?) next to the fields for the details, so the guide does not repeat the form.
  3. **Keep your songs safe** — the songs live only on this device; *Back up everything* and where the file goes; restoring it with *Import*; the backup reminder; that a backup moves the songbook to another device or a new address; that removing the app from the iPhone home screen deletes its songs.
  4. **Sync between devices** — what sync is and is not (not a backup: a delete is synced too); connecting Google Drive in Settings; *Sync now*; conflicts in one sentence; disconnecting. While the Google project is in *Testing* ([M214](../../plan/milestones/M214-google-production.md)), one line that a friend must ask the author to be added first.
  5. **Before a gig** — a checklist: open the setlist on the device you will play from and go through it; open it once in airplane mode; charge the device and turn off its screen lock or let play mode keep the screen on; keep a fresh backup or a paper copy (*Print*); know where *Full screen* and the font size are.
  6. **What Setlist does not do** — no account and no server of ours, no tracking; no songs from the internet (bring your own); no audio, metronome or backing tracks; no band sharing yet; no automatic backup.
  7. **Help and feedback** — the contact e-mail (the same address as the About screen), what to write in a problem report (the e-mail from About fills in the version and the browser), and the source code on GitHub ↗.
- Rule: every chapter is a heading with its own anchor, so a chapter can be linked directly (e.g. `…/guide#before-a-gig`); the anchors are short English words that stay the same in every language.
- Rule: the guide names buttons and screens exactly as the app shows them (e.g. *Back up everything*, *Sync now*), in *italics*. It has no screenshots in the first version (text first: screenshots get old with every change of the look; an idea for automatic screenshots is in the [inbox](../../plan/inbox.md)).
- Rule: the guide describes only what the app does in that version: a chapter for a feature that is not built (the live room, [M300](../../plan/milestones/M300-live-room.md)) comes with the feature.

### Languages *(M211)*

- Rule: the first guide is in English, the default language of the app ([app-shell.md](app-shell.md#language)); its page says `lang="en"`.
- Rule: the guide is built ready for more languages (the translations come in [M311](../../plan/milestones/M311-guide-and-landing-translations.md)):
  - one file per language, `guide.html` (English), later `guide.sk.html` and `guide.cs.html`; each file holds only its text and the markup, and the look lives in one shared style sheet, so a translation never copies a style;
  - every link to a file of the app is relative (`./`, `styles/…`), so the same files work at every address — prod, previews, an own domain later; the only absolute address is the canonical link (see *Search engines*);
  - the chapter anchors are the same in every language (see *Contents*).

### Search engines *(M211)*

- Rule: the prod guide can be found by search engines: it has the title "Setlist user guide", a `<meta name="description">` and a `<link rel="canonical">` to `https://setlist.halitestudios.workers.dev/guide`, and real headings for its chapters.
- Rule: a preview's guide is `noindex`, as every file of a preview ([environments.md — Search engines](environments.md#search-engines-m103)).
- Rule: the guide is linked from the landing page when it comes ([M212](../../plan/milestones/M212-landing-page.md)); there is no second copy of its text there.

### Security *(M211)*

- Rule: the guide has the same strict Content Security Policy as `index.html`: only the app's own files load, and no inline script runs.

## UX and visual design

Tokens and components: [design guidelines](../design/guidelines.md). The guide is a **browse screen**: read before and between gigs, with full attention.

The look is **chosen from a prototype in the session of T-186** (a new screen; [new-feature](../../../.claude/skills/new-feature/SKILL.md), step 3a): 2–3 clickable variants with the real text of one or two chapters, on a phone and a computer, in light and dark. Candidate variants:

- **A — article:** one column of text in the app's colours; chapter headings in the display font; the contents a plain list at the top.
- **B — chapter cards:** every chapter in a surface card, as the sections of the Settings screen; the contents a card of link rows.
- **C — foldable chapters:** every chapter a heading that opens and closes its text (native `<details>`, no script); the contents are the headings themselves. Risk: *Find in page* and printing may not see a closed chapter.

Fixed whatever the variant:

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
- No new tokens; a new style sheet only for the guide's layout, which reuses `tokens.css`, `fonts.css` and `base.css`.

## Notes for Design / Engineering

Working notes for M211; removed when it closes.

- **Files.** `app/guide.html` (the English text and its markup) and `app/styles/guide.css` (the guide's layout, shared by every language later). The page loads `styles/fonts.css`, `styles/tokens.css`, `styles/base.css` (check that `base.css` brings nothing of the app shell that the guide does not want), `styles/guide.css`, and `theme-start.js` for the chosen theme and accent (a small classic script; given it fails, the system theme stays). No `src/` module. `ARCHITECTURE.md` (folders, line about a future `guide/` part; *Offline and updates*) is updated: the guide is a page of the app, not a part of its own.
- **Offline file list.** `guide.html` and `styles/guide.css` go into `FILES` of `sw.js`; `npm run check` already demands it (rule 7: every `.html` under `app/` is a published file).
- **Two addresses.** Cloudflare's static assets answer `/guide.html` with a redirect to `/guide` (checked on prod: `/index.html` → `307` to `/`). The service worker therefore answers both `/guide` and `/guide.html` from the cached `guide.html`, as it maps `./` and `index.html` to `index.html` today — one table of pages in `sw.js` (address → cache key), not a second special case, applied after the query is stripped (as today), so `/guide?x` is answered too. The cached copy is a new `Response` (as today), so a redirected response is never handed to a navigation. The app's link is the relative `guide`.
- **Dev server.** `tools/serve.js` answers `/guide` with `guide.html` too (an extensionless path that has a `.html` file), so development matches Cloudflare.
- **Updates.** A waiting new version must not activate because the user went from the app to the guide and back: check it in the e2e tests of offline and updates (`tests/app/e2e/offline.spec.js`): the guide opens offline at both addresses; going app → guide → app keeps the running version; after a new version was installed and is waiting, the guide still shows the old text until the next start.
- **Preview strip.** `tools/build.js` puts the strip into `guide.html` as into `index.html` (and later into every guide language file): one list of pages in the build. Today it inserts the strip before `<main id="app">` and throws without it; the insertion point is generalized (e.g. right after `<body>`), so it fits every page. Unit test: the preview's guide has the strip, prod's none.
- **Head of the page.** CSP meta copied from `index.html` (no `connect-src` or `frame-src` needed — the narrowest that works), `lang="en"`, title, description, canonical, `color-scheme`, `theme-color` pair, icons. A unit test checks the head (as the `index.html` test of T-132) and that every contents link points to an existing heading id.
- **Entrance (T-187).** `components/link-row.js` is external only (`target="_blank"`, ↗). The *User guide* row needs a same-window variant of it (no `target`, no ↗, no internet note) — never the external row, which would open Safari on iPhone and break offline. `about-view.js` drops the *Documentation* row and `tests/app/unit/about-view.test.js` follows.
- **Print.** `styles/print.css` or `guide.css` hides the back link; check it gives white paper also in dark theme.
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

1. **Entrance.** The milestone outline says "a link in *Settings*"; the About screen already has a planned **Documentation** row under *Links* (online only). Recommendation: a row **User guide** at the top of the *Help and feedback* card on the About screen (that is where a user looking for help goes), opening offline in the same window; the *Documentation* row is dropped, because the guide is that page; no row in Settings, which holds settings only. Alternative: an item *User guide* in the More menu, between *Settings* and *About Setlist* (easier to find, one more menu item on both list screens).
2. **Address.** Recommendation: `…/guide` (Cloudflare's own clean address; `…/guide.html` leads there). Later languages are `…/guide.sk` and `…/guide.cs`.
3. **Chapters.** Recommendation: the seven chapters above. The milestone outline had install, backup, the checklist and what the app does not do; added are *Songs and setlists* (a friend needs the basics before the checklist makes sense), *Sync* (M104 is done) and *Help and feedback*.
