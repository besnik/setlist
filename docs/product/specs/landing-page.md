# Landing page

- **Status:** approved

<!-- A marketing page, not a feature of the app: it lives in the repository besnik/halite-studios,
     folder setlist/ (M212). This spec is its plan; the page itself is edited only there. -->

## Purpose

A visitor who hears about Setlist — from a friend now, from a community post later — gets one page that says what the app is and who it is for, shows it, and gives two clear ways on: **open the app** and **read the guide**. It answers the first questions (is it free, does it work offline, where are my songs, how do I install it) so the app itself does not have to.

## Behavior

### Address and place

- Rule: the page is `setlist/index.html` of the repository `besnik/halite-studios`, published at `https://www.halitestudios.workers.dev/setlist/` (`…/setlist` leads there too, by Cloudflare's static assets). A pull request's preview has it at the same path of the preview's address.
- Rule: everything the page uses (styles, fonts, icon, screenshots) is in the `setlist/` folder and linked by relative paths, so the page works on prod, on every preview and on a later own domain without a change. The only link to another page of this site is the header link to the studio home page (`../`).
- Rule: the page is edited only in `halite-studios`; this repository holds only its plan (this spec, [M212](../../plan/milestones/M212-landing-page.md)). Nothing is copied or synced between the two repositories by a script.

### Sections

The page is one column of these sections, in this order. Their texts are in *Copy* below.

1. **Header** — the Setlist icon and the name "Setlist", and on the right a small link *Halite Studios* to the studio home page.
2. **Hero** — the headline, one line under it, the two buttons and one screenshot.
   - Rule: *Open the app* is the primary (filled accent) button and opens the prod app `https://setlist.halitestudios.workers.dev/` in the same tab. *Read the guide* is the secondary button and opens the prod guide `https://setlist.halitestudios.workers.dev/guide/` in the same tab.
   - Rule: under the buttons a muted status line says that Setlist is free and in preview (it still grows), the same honesty as the README.
3. **How it works** — three steps, each with a short heading, one or two sentences and a screenshot: *Add your songs* → *Build a setlist* → *Play the gig*.
4. **What you get** — the features as a short list (heading and one line each), no more than in the README's *What you get*; nothing planned is described as done.
5. **Install** — that there is nothing to download from a store; the three ways (Android, iPhone / iPad, computer) in one line each; that it works offline after the first visit. A link to the guide's install chapter for details. No addresses of previews or test versions.
6. **Questions** (FAQ) — five to seven short answers, at least: Is it free? · Does it work without internet? · Where are my songs stored? (only on the device; back them up; sync through the user's own Google Drive is optional and in a test mode) · Do I need an account? (no) · Which devices? · Which song formats? (chords over lyrics, ChordPro) · How do I get my songs in? Each answer is two or three sentences; anything longer links the guide.
7. **Who makes it** — "Slavomir Hudak · Halite Studios" (the same line as the About screen of the app, [settings.md](settings.md)), one or two sentences in the first person on why (from the README's *Why Setlist?*), and the e-mail `skippovic@gmail.com` as the only feedback channel (a `mailto:` link).
8. **Footer** — "© 2026 Slavomir Hudak · Halite Studios", *Source code on GitHub* (`https://github.com/besnik/setlist`, the app is open source under MIT), and — once [M213](../../plan/milestones/M213-terms-and-privacy.md) has published them — *Terms of use* and *Privacy*.
   - Rule: the links to the terms and the privacy notice are not on the page while those pages do not exist; M213 adds them (no dead links, no placeholder).
   - Rule: the GitHub issues are not linked as a feedback channel; e-mail is the only one (CEO, 2026-12-13).

### Screenshots

- Rule: the page uses four of the README's screenshots (`docs/screenshots/`: song, song-edit, setlist, play; 920 × 1720 px, light theme, phone), copied into `setlist/images/` of `halite-studios` as part of the page (the site is all rights reserved; the CEO made them). The hero uses one of them (*song* — a song with highlighted chords); *How it works* uses *song-edit*, *setlist* and *play*.
- Rule: each screenshot has an `alt` text that says what it shows (as in the README), a fixed `width` and `height` so the page does not jump while it loads, and `loading="lazy"` except the hero's.
- Rule: screenshots are served small enough for a phone: each image at most ~150 kB (WebP, about 460 px wide at 1× and 920 px at 2× with `srcset`; the source PNGs are 147–183 kB, the WebP files 15–36 kB).
- When the app's look changes a lot, the screenshots are retaken in a Setlist task and copied again — the README's and the page's together, in one step of that task.

### Language

- Rule: the page is in English (`<html lang="en">`); Slovak and Czech come in [M311](../../plan/milestones/M311-guide-and-landing-translations.md) as their own pages next to it (`setlist/sk/`, `setlist/cs/`, by the `halite-studios` rules).
- Rule: every text of the page is in its HTML — none in CSS (`content:`) or in images — so a translation copies the HTML file and changes only texts; the styles, fonts and images are shared and linked by relative paths.
- Rule: the buttons lead to the app and the guide without a language in the address; the app picks its own language ([M310](../../plan/milestones/M310-slovak-and-czech.md)).

### Search and sharing

- Rule: the page has the title "Setlist — setlist and songbook app for guitarists and musicians", a `<meta name="description">` (one sentence from the hero) and a `<link rel="canonical">` to `https://www.halitestudios.workers.dev/setlist/` (the only absolute address of the site's own pages; it changes with an own domain).
- Rule: headings are real headings (`h1` the headline, `h2` each section), so search engines and screen readers read the structure.
- Search ranking is not a goal of the first version; there is no copy of the guide on the page.

### Privacy and technology

- Rule: plain HTML and CSS, no JavaScript — the page has nothing that needs it.
- Rule: no analytics, cookies, third-party scripts or fonts; the page makes no request outside `www.halitestudios.workers.dev` until the visitor follows a link.
- Rule: the page works without a service worker and is not offline (it is a website, not the app).

### Stages of publication

The [inbox](../../plan/inbox.md) plans four stages: 1 the CEO, 2 friends, 3 the SK/CZ community, 4 the international community.

- **Stage 2 (friends) — this spec, M212:** all sections above in English, the status line "free, in preview", e-mail as the feedback channel. No terms or privacy notice yet: friends get the link from the CEO.
- **Stage 3 (SK/CZ community):** the page needs, in addition, the links to the terms of use and the privacy notice (M213), the Slovak and Czech pages (M311), and the status line updated when the app leaves preview. A social channel, if the CEO opens one, is added to *Who makes it* then.
- **Stage 4:** an own domain (an [inbox](../../plan/inbox.md) decision); the site and the app move to it, and only the canonical link and the two button addresses change on this page.

## UX and visual design

The look follows the app's [design guidelines](../design/guidelines.md): the page should feel like the app's own front door.

- **Tokens copied, not linked:** the page has its own `setlist/landing.css` with the colour, type and spacing values copied from the app's tokens — the Orange accent only, light and dark by `prefers-color-scheme` (no theme switch). The app's `tokens.css` is not linked across sites: the page must not break when the app's styles change.
- **Fonts:** Bricolage Grotesque 700 (headings) and DM Sans 400 and 600 (text), the app's WOFF2 files with their OFL licence files copied into `setlist/fonts/`; `font-display: swap`. No JetBrains Mono (no song text on the page).
- **Icon:** the app's icon (`icon-192.png`) in the header and as the page's favicon.
- **Column:** one centered column of `--content-max` (720 px) with the app's gutters; *How it works* may show its three screenshots side by side from 900 px, inside a wider row of at most 960 px. Mobile first from 320 px wide; nothing widens the page.
- **Buttons:** pill buttons at least 44 px high (`--touch-min`); *Open the app* filled (`--color-accent-fill`, `--color-on-accent` text), *Read the guide* outlined in `--color-line` with `--color-ink` text. Both stay on one row from 360 px and stack below it.
- **Screenshots:** in a rounded frame (`--radius-card`) with a thin `--color-line` border, so the light screenshots read on the dark page too.
- **Contrast:** the pairs of the guidelines' *Contrast* table apply (ink and muted on bg and surface, on-accent on accent-fill); no new colour.

**Layout — B, split hero (CEO, 2026-12-19, from a prototype of three variants in T-194):**

- On a phone the page is one column; the hero screenshot is below the status line.
- From 720 px the hero is two columns inside the wider row of 960 px: the headline, line, buttons and status line on the left, the *song* screenshot (at most 300 px wide) on the right, vertically centred. The header uses the same 960 px row, so the name and the studio link line up with the hero.
- *How it works*: three cards (`--color-surface`, `--color-line` border, `--radius-card`), each a numbered heading (the number in an accent circle on `--color-tint`), the text and the screenshot; side by side from 900 px in the 960 px row, one under another below.
- *What you get*: the list in two columns from 640 px, each item with a thin `--color-line` rule at its start.
- *Install*: the three ways as small cards.
- *Questions*: each question opens its answer in place (`<details>`, no script), one per row with a + / – marker.
- Variants not chosen: A (classic column, the hero screenshot below the buttons also on a computer) and C (*How it works* as alternating rows) — A shows little of the app on the first screen of a computer; C makes the page about a quarter longer.

Self-check (confirmed in T-194 on layout B): at 320 px nothing scrolls sideways and both buttons are at least 44 px high; the hero's headline, line and buttons fit the first screen of a 360 × 640 phone; the screenshots read in both themes.

## Copy

*Draft by the Marketing lead (T-193); the CEO approves it with this spec. T-194 uses it word for word; a change of the copy later is a change of this section.*

### Title and description

- `<title>`: Setlist — setlist and songbook app for guitarists and musicians
- `<meta name="description">`: Setlist and songbook app for guitarists and musicians. Add your songs, create setlists and start your gig — even offline.

### Header

- Icon alt text: empty (decorative; the name stands next to it).
- Name: Setlist
- Link on the right: Halite Studios

### Hero

- Headline (`h1`): Your songs and setlists, ready for the gig
- Line: Setlist is a simple songbook app for guitarists and musicians. Add your songs, build a setlist and play it on stage — even offline.
- Buttons: **Open the app** · Read the guide
- Status line: Free and in preview — I keep adding to it.
- Screenshot *song*, alt: A song with lyrics and highlighted chords

### How it works

Heading (`h2`): How it works

1. **Add your songs.** Write a song as chords over lyrics or as ChordPro, or paste a ChordPro text and the form fills itself in.
   - Screenshot *song-edit*, alt: The Edit song form with title, artist, key, format, notation and text
2. **Build a setlist.** Pick songs for a gig, a rehearsal or a jam and put them in order.
   - Screenshot *setlist*, alt: A setlist with the second song marked as current and a Continue button
3. **Play the gig.** One song full screen, the next one a tap or swipe away. If you leave in the middle, Continue takes you back.
   - Screenshot *play*, alt: Play mode: one song full screen, with Previous and Next

### What you get

Heading (`h2`): What you get

- **Songbook** — all your songs in one searchable list, with highlighted chords.
- **Transpose and notation** — change the key by semitones; show chords as B or as H.
- **Bring songs in** — paste ChordPro; a ready-made AI prompt helps turn a photo or PDF into such a text.
- **Setlists** — for gigs, rehearsals or jam sessions, in the order you want.
- **Play mode** — one song at a time, with Continue where you left off.
- **Readable on stage** — font size, columns on wide screens, full screen, printing; the screen stays on.
- **Offline first** — songs live on your device and everything works without a connection.
- **Export and import** — share songs and setlists as files, back up everything to one file.
- **Color theme** — light, dark or automatic, with a choice of accent colours.
- **Sync (optional)** — through your own Google Drive; no server of mine, no accounts. In a test mode for now.

### Install

Heading (`h2`): Install

Intro: There is nothing to download from a store. Open Setlist in the browser, or install it so it opens in its own window with its own icon.

- **Android (Chrome):** menu → Install app.
- **iPhone / iPad (Safari):** Share → Add to Home Screen.
- **Computer (Chrome or Edge):** the install icon in the address bar.

Note: Open it once with a connection; after that it starts without one.

Link: Install details in the guide (to `https://setlist.halitestudios.workers.dev/guide/#install`)

### Questions

Heading (`h2`): Questions

- **Is it free?** Yes. Setlist is free and open source under the MIT license. It is in preview, so it still grows.
- **Does it work without internet?** Yes. Open the app once with a connection so it can store itself; after that it starts and works offline. Only YouTube videos linked in a song need a connection.
- **Where are my songs stored?** Only on your device, in your browser. Back them up with Back up everything on the Songs screen, and keep a copy somewhere else. Sync through your own Google Drive is optional and in a test mode; it is not a backup.
- **Do I need an account?** No. There are no accounts and no server of mine that holds your songs.
- **Which devices?** Any phone, tablet or computer with a modern browser. Install it on Android, iPhone / iPad or a computer for its own icon and window. On iPhone, add it to the home screen so Safari does not clear your songs.
- **Which song formats?** Chords over lyrics, or ChordPro. Chords are highlighted either way.
- **How do I get my songs in?** Type them, or paste a ChordPro text and the form fills itself in. For a photo or PDF, the app has an AI prompt you can use in any AI chat. Details are in the guide.

### Who makes it

Heading (`h2`): Who makes it

Slavomir Hudak · Halite Studios

I am a guitarist and a programmer. Paper songbooks get lost and most music apps need a connection just when the venue Wi-Fi fails, so I built one simple place for my songs that works on stage. Ideas and feedback are welcome: [skippovic@gmail.com](mailto:skippovic@gmail.com)

### Footer

- © 2026 Slavomir Hudak · Halite Studios
- Source code on GitHub (open source, MIT) — `https://github.com/besnik/setlist`
- Terms of use and Privacy: added by M213, not before.

## Notes for Design / Engineering

- **Files in `halite-studios`** (T-194, one pull request there, branch e.g. `feat/setlist-page`): `setlist/index.html` (the page), `setlist/landing.css` (its styles, the copied tokens), `setlist/fonts/` (from `app/assets/fonts/`: `bricolage-grotesque-700.woff2`, `dm-sans-400.woff2`, `dm-sans-600.woff2` and the two `OFL-*.txt` files of their families), `setlist/images/` (`app/assets/icons/icon-192.png` and the four screenshots). Nothing outside `setlist/`; the studio home page links the landing page in T-191.
- **Licences:** the OFL licence files must be published with the fonts (they are not Markdown, so `.assetsignore` does not hide them — that is right). The site's `LICENSE` (all rights reserved) covers the page and the screenshots; the fonts stay OFL.
- **Preview:** the `halite-studios` pull request gets its own preview (`pr-<number>-www.halitestudios.workers.dev/setlist/`); check the page there on a phone width and in both themes before review. Light QA: none needed beyond the self-check — a static page with no data, no script and no deployment change.
- **No ADR, no dependency, no change to the app.** The README link and the optional About link are T-195, in this repository.

## Out of scope

- Translations (M311), the terms and the privacy notice (M213), an own domain (inbox).
- A theme switch, an accent colour choice, animation, a video or a demo embedded in the page.
- Analytics, a newsletter, a contact form, a social channel.
- A copy of the user guide or of the release history.
- Open Graph / social preview images (an option for stage 3, when the page is shared on social networks).

## Open questions

None. Decided by the CEO (2026-12-19, T-194): the guide button is *Read the guide* (says what happens); the status line "Free and in preview" stays (honest for stage 2); an Open Graph image comes at stage 3, when the page is shared on social networks.
