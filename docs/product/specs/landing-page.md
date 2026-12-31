# Landing page

- **Status:** approved

<!-- A marketing page, not a feature of the app: it lives in the repository besnik/halite-studios,
     folder playsetlist/ (built in M212). This spec says what it must be; the page itself is edited only there. -->

## Purpose

A visitor who hears about Setlist — from a friend now, from a community post later — gets one page that says what the app is and who it is for, shows it, and gives two clear ways on: **open the app** and **read the guide**. It answers the first questions (is it free, does it work offline, where are my songs, how do I install it) so the app itself does not have to.

## Behavior

### Address and place

- Rule: the page is `playsetlist/index.html` of the repository `besnik/halite-studios`, published at `https://halitestudios.dev/playsetlist/` (`…/playsetlist` leads there too, by Cloudflare's static assets). A pull request's preview has it at the same path of the preview's address.
- Rule: everything the page uses (styles, fonts, icon, screenshots) is in the `playsetlist/` folder and linked by relative paths, so the page works on prod and on every preview without a change. The only links to other pages of this site are the footer link to the studio home page and the language switch.
- Rule: the page is edited only in `halite-studios`; this repository holds only its spec. Nothing is copied or synced between the two repositories by a script. A Setlist session adds `halite-studios` to the session and opens the pull request there.

### Sections

The page is one column of these sections, in this order. Their texts are in *Copy* below.

1. **Header** — the Setlist icon and the full name "Play Setlist" in the two colours of the logo ([which name where](../writing-style.md#the-name-of-the-app), T-298), and on the right the language switch *(M311)*.
2. **Hero** — the headline, one line under it, the two buttons and, from 720 px wide, one screenshot.
   - Rule: *Open the app* is the primary (filled accent) button and opens the prod app `https://playsetlist.halitestudios.dev/` in the same tab. *Read the guide* is the secondary button and opens the prod guide `https://playsetlist.halitestudios.dev/guide/` in the same tab.
   - Rule: under the buttons a muted status line says that Setlist is ready to use and that it still grows (*free* stands in the line above the buttons, T-302), the same as the README (CEO, 2026-12-23).
3. **Video** *(T-304)* — the heading, the length and the picture of the video *What is Play Setlist* with a Play button: the visitor sees at once what the app does.
   - Rule: the video plays **in the place of its picture**, and nothing is asked from YouTube before the visitor starts it (CEO, 2026-12-31). The player is YouTube's privacy-friendly one (`www.youtube-nocookie.com`), as in the app ([songs.md](songs.md)). The line next to the heading names YouTube, so the visitor knows it before the tap.
   - Rule: the picture is an ordinary link to the video on YouTube in a new tab. Without JavaScript, or with a click that asks for a new tab, it works as one.
   - Rule: the English and the German page have the English video (`https://youtu.be/rz0bmeY5s24`), the Slovak and the Czech page the Slovak one (`https://youtu.be/WzEk9uRBAi4`). The German and the Czech page say in which language it is.
   - Rule: *Open the app* stays above the video, on a phone too, and is the only filled button of the page's first screen besides Play.
4. **How it works** — three steps, each with a short heading, one or two sentences and a screenshot: *Add your songs* → *Build a setlist* → *Play the gig*.
5. **Live room** — a section of its own (CEO, 2026-12-23, T-243): what a live room is, that nobody needs an account, and two screenshots (the leader's room, a member with *Follow*).
   - Rule: it says that starting a room is by invitation, with no contact next to it.
6. **What you get** — the features as a short list (heading and one line each), no more than in the README's *What you get*; nothing planned is described as done.
   - Rule: it stays short: eight items chosen by the CEO, the strongest first (CEO, 2026-12-23, T-245). Play mode, the stage settings and the color theme are left to the README.
7. **Install** — that there is nothing to download from a store; two numbered steps *(T-305)*: first open the app in the browser, with an *Open the app* button, then install it from there, with the three ways (Android, iPhone / iPad, computer) in one line each; that it works offline after the first visit. A link to the guide's install chapter for details. No addresses of previews or test versions.
   - Rule *(T-305; CEO, 2026-12-31)*: the section says plainly that this page is not the app and cannot be installed, and what to do when the browser says so. The page and the app have different addresses, so a browser cannot install the app from this page.
8. **Questions** (FAQ) — nine short answers: What is a setlist? *(T-302)* · Is it free? · Does it work without internet? · Where are my songs stored? (on the device; back them up; sync through the user's own Google Drive is optional; not a backup; what a live room sends to the server) · Do I need an account? (no, not even for a live room) · Which devices? · Which languages? *(M311)* · Which song formats? (chords over lyrics, ChordPro) · How do I get my songs in? Each answer is two or three sentences; anything longer links the guide.
9. **Author** — the name "Slavomir Hudak" alone (the brand is already in the header and the footer), a short story in the first person on why *(T-303: first made for personal use, then reworked for everyone; it says nothing about gigs of the author)*, and one line linking the guide's *Help and feedback* chapter, which is the only place that names the e-mail address (CEO, 2026-12-19: no address on the page).
   - Rule *(T-301)*: below that line stand the **profiles of Play Setlist on social networks**: a short label and three links in this order, each an icon with the name of the network: YouTube (`https://www.youtube.com/@playsetlist`), Instagram (`https://www.instagram.com/playsetlist`), Facebook (`https://www.facebook.com/playsetlist`). They open in a new tab, unlike the other links of the page (CEO, 2026-12-29), and are the same on the four language pages. They stand only here: not in the header or the hero (they would lead visitors away before they open the app), not in the footer and not on the studio home page (they belong to Setlist, not to the studio).
   - Rule *(T-301)*: the icons are part of the page's HTML; no script, picture or button comes from a social network, so nothing is asked from it until the visitor follows a link.
   - Rule: the page names no feedback channel itself; the guide's *Help and feedback* names both, the e-mail and the GitHub issues (CEO, 2026-12-19; before, e-mail was the only one, 2026-12-13).
10. **Footer** — only "© 2026 Slavomir Hudak · Halite Studios", the same footer as the studio home page (CEO, 2026-12-19); *Halite Studios* in it links the studio home page. From 2027 the year reads "2026–<current year>" (CEO, 2026-12-28, T-296).
   - Rule: a small script of the page's own folder writes the range from the visitor's date; without JavaScript the footer stays "© 2026". The studio home page has its own copy, so the two pages do not depend on each other (CEO, 2026-12-28).
   - Rule: links live in the section they belong to, each in one place: the source code in the answer *Is it free?* (`https://github.com/besnik/setlist`), *Terms and privacy* (`https://playsetlist.halitestudios.dev/terms/`, [terms-and-privacy.md](terms-and-privacy.md), M213; same tab) in the answer *Where are my songs stored?*, feedback in *Author*.

### Screenshots

- Rule: the page uses six of the README's screenshots (`docs/screenshots/`: song, song-edit, setlists, play, room, room-follow; 920 × 1720 px, light theme, phone), copied into `playsetlist/images/` of `halite-studios` as part of the page (the site is all rights reserved; the CEO made them). The hero uses one of them (*song* — a song with highlighted chords); *How it works* uses *song-edit*, *setlists* and *play*; *Live room* uses *room* and *room-follow*.
- Rule: the names of setlists and rooms in the screenshots (the README's too) are ones a musician would really type — *Friday gig*, *Band rehearsal*, *SK-CZ mix*, *Christmas* — not invented catchy ones (CEO, 2026-12-23).
- Rule: each screenshot has an `alt` text that says what it shows (as in the README), a fixed `width` and `height` so the page does not jump while it loads, and `loading="lazy"`. The hero's is lazy too *(T-304)*: a phone does not show it, and so does not download it.
- Rule: screenshots are served small enough for a phone: WebP, each image at most ~150 kB, a 1× and a 2× size by `srcset`.
- Rule *(M311)*: the Slovak and the Czech page show the same six screens with the app in their language (CEO, 2026-12-25), in `playsetlist/images/sk/` and `playsetlist/images/cs/`, with the names of the setlists, rooms and people, the tags and the artist *Traditional* in that language, and one of its songs from the samples in the hero. The README keeps the English ones.
- Rule *(M312, T-290)*: the German page (`playsetlist/de/`) follows the same rule, with its screenshots in `playsetlist/images/de/`; there is no German sample song, so its hero shows an English one.
- Rule *(T-304)*: the picture of the video is the CEO's, in two languages: `images/video-960.webp` and `video-1920.webp` (English) and the same names in `images/sk/` (Slovak), by the rules above. It has no Play button and no length in it; the page adds them. The words in the picture are the one exception to *every text of the page is in its HTML*: the German and the Czech page share the picture of the video they play.
- When the app's look changes a lot, the screenshots are retaken in a Setlist task and copied again — the README's and the page's together, in one step of that task.

### Languages

- Rule *(M311)*: the page is in English at `…/playsetlist/`, in Slovak at `…/playsetlist/sk/` (`playsetlist/sk/index.html`), in Czech at `…/playsetlist/cs/` and in German *(M312)* at `…/playsetlist/de/`. The address without a language stays English and nothing redirects; a post for a group in another language links its own page directly (CEO, 2026-12-25).
- Rule *(M311)*: every page has a **language switch** in the header: a link for each language under its own name (English · Slovenčina · Čeština · Deutsch), the one shown now marked.
- Rule *(M311)*: a translated page has the same sections in the same order, its own `lang`, title, description and canonical link. Every page names all of them by `<link rel="alternate" hreflang="…">` with absolute addresses, and the English one also as `x-default`.
- Rule *(M311)*: the words are those of the app's [vocabulary](languages.md#vocabulary), the reader is addressed informally, and a native speaker reads the page before it is published (German is the exception of [languages.md](languages.md#choosing-the-language-m310)). *Copy* below holds the English text only; the translations live in their files, and a change of the English copy changes them in the same pull request.
- Rule *(M311)*: the studio home page stays in English.
- Rule: every text of the page is in its HTML — none in CSS (`content:`) or in images, except the [picture of the video](#screenshots) — so a translation copies the HTML file and changes only texts; the styles, fonts and images are shared and linked by relative paths.
- Rule *(M311)*: the links to the guide and to *Terms and privacy* lead to the language of the page (`…/guide/sk`, `…/guide/sk#install`, `…/terms/sk`). *Open the app* has no language in its address: the app picks its own ([languages.md](languages.md#choosing-the-language-m310)).

### Search and sharing

- Rule: people who search for such an app find the page *(T-302; CEO, 2026-12-29 — before, search ranking was not a goal)*. The words they type stand in its visible text, above all in the title, the description and the hero: songs, chords, setlist, band, songbook, offline, free, no account. *Playlist* stands once, in the answer *What is a setlist?*: most people mean Spotify by it. No text is hidden from the reader.
- Rule *(T-302)*: the Slovak and the Czech page say *pesničky* / *písničky* and *spevník* / *zpěvník* in the title, the description, the first sentence and *What is a setlist?*, because people search with these words; the rest of the page keeps the words of the app ([vocabulary](languages.md#vocabulary)).
- Rule: the page has the title and the `<meta name="description">` of [*Copy*](#title-and-description) and a `<link rel="canonical">` to `https://halitestudios.dev/playsetlist/` (with the `hreflang` links the only absolute addresses of the site's own pages).
- Rule: headings are real headings (`h1` the headline, `h2` each section), so search engines and screen readers read the structure.
- Rule *(T-302)*: a shared link shows a preview (Open Graph and `twitter:card` tags): the page's own title and description, so a text has one source, and the picture `images/share.jpg` of the page's language (`images/sk/`, `images/cs/`, `images/de/`) — the orange banner with the logo, 1200 × 630 px, JPEG, at most ~150 kB. Its address is absolute, so a preview of a pull request names the picture of prod.
- Rule *(T-302)*: the page describes the app to search engines as a schema.org `WebApplication` (JSON-LD): free, its languages, the author, the profiles and the keywords of the language. It says only what the page says, and has no ratings, because there are none.
- Rule *(T-302)*: `playsetlist/sitemap.xml` names the pages of all languages. The CEO sends it to Google by hand (Search Console); a new language adds its page there.
- Rule: AI crawlers may read the page, for search, for answers to a user and for training (CEO, 2026-12-29), so AI assistants can find and recommend the app. Nothing blocks them: no rule in `robots.txt`, and the protections against AI bots of `halitestudios.dev` in Cloudflare are off (checked 2026-12-29; they hold for the whole domain, so for the app and its guide too).
- There is no copy of the guide on the page.

### Privacy and technology

- Rule: plain HTML and CSS. The page has two small scripts of its own, the year in the footer (T-296) and the start of the video (T-304), and works without them.
- Rule: no cookies, no third-party fonts and no third-party script but one: Cloudflare Web Analytics counts the visits *(T-293, [usage-statistics.md](usage-statistics.md#visits-of-the-landing-page-t-293))*. Without it the page makes no request outside `halitestudios.dev` until the visitor follows a link or starts the video, which loads YouTube's player *(T-304)*. What it collects is in [Terms and privacy](terms-and-privacy.md#text), and the two change together.
- Rule: the page works without a service worker and is not offline (it is a website, not the app).
- Rule: the fonts are published with their OFL licence files next to them; the site's own licence (all rights reserved) covers the page and the screenshots, not the fonts.
- No ADR, no dependency and no change of the app come with the page; the app only links it (About → *Homepage*, [settings.md](settings.md#about-and-feedback-m101)) and so does the README.

### Stages of publication

The [inbox](../../plan/inbox.md) plans four stages: 1 the CEO, 2 friends, 3 the SK/CZ community, 4 the international community.

- **Stage 2 (friends):** all sections above, that it is free and ready to use, e-mail as the feedback channel.
- **Stage 3 (SK/CZ community):** the Slovak and the Czech page are there ([M311](../../plan/milestones/M311-guide-and-landing-translations.md)). The profiles on social networks are in *Author* (T-301). A shared link shows a preview with a picture (T-302).
- **Stage 4:** nothing planned yet.

## UX and visual design

The look follows the app's [design guidelines](../design/guidelines.md): the page should feel like the app's own front door.

- **Tokens copied, not linked:** the page has its own `playsetlist/landing.css` with the colour, type and spacing values copied from the app's tokens — the Orange accent only, light and dark by `prefers-color-scheme` (no theme switch). The app's `tokens.css` is not linked across sites: the page must not break when the app's styles change.
- **Fonts:** Bricolage Grotesque 700 (headings) and DM Sans 400 and 600 (text), the app's WOFF2 files with their OFL licence files copied into `playsetlist/fonts/`; `font-display: swap`. No JetBrains Mono (no song text on the page).
- **Icon:** the app's icon (`icon-192.png`) in the header and its small logo (`favicon-48.png`) as the page's favicon, both copied from `app/assets/icons/`.
- **Column:** one centered column with the app's content width and gutters; some sections use a somewhat wider row. Mobile first from 320 px wide; nothing widens the page.
- **Buttons:** pill buttons at least 44 px high (the app's touch size); *Open the app* filled in the accent, *Read the guide* outlined. Both stay on one row from 360 px wide and stack below it.
- **Screenshots:** in a rounded frame with a thin line border, so the light screenshots read on the dark page too.
- **Contrast:** the pairs of the guidelines' *Contrast* table apply (ink and muted on bg and surface, on-accent on accent-fill); no new colour except the Play button on the picture of the video (T-304).

**Layout — B, split hero (CEO, 2026-12-19, from a prototype of three variants in T-194):**

- On a phone the page is one column and the hero has no screenshot, so the video comes right after the status line (T-304).
- On a wider screen the hero is two columns in the wider row: the headline, line, buttons and status line on the left, the *song* screenshot on the right, vertically centred. The header uses the same row, so the name and the language switch line up with the hero.
- *The language switch* (M311): the look of [the guide's switch](user-guide.md#ux-and-visual-design), fitted to this header, at its right end; the links are at least 44 px high. Below 480 px the closed switch shows the flag alone, so the header fits a 320 px phone. It has no script, so it closes only by a second tap on it.
- *Video (T-304; CEO, 2026-12-31, variant A2 of a prototype)*: a section of its own under the hero, in the wider row: the heading on the left, the length and *YouTube* in muted text on the right (under the heading where they do not fit), below them the picture over the whole width with a soft shadow. The Play button is a cream circle with an orange triangle in the middle of the picture, 104 px (60 px on a phone); under the mouse or with the keyboard focus it turns dark, grows a little and gets a light ring, and the focus outlines the whole picture. Its colours belong to the picture and are the same in both themes. Rejected: the video in the hero in place of the screenshot (it competes with the headline and *Open the app*), a small card over the screenshot with a player in a window, and a wide video right under a hero without a screenshot (the text and the buttons belong on the left).
- *How it works*: three cards, each a numbered heading (the number in an accent circle), the text and the screenshot; side by side on a computer, one under another on a phone.
- *Live room*: on a phone the text and under it the two screenshots side by side; from the hero's breakpoint two columns in the wider row, the text on the left and the screenshots on the right (CEO, 2026-12-23, from a prototype of two variants in T-243; the other one was a fourth step of *How it works*).
- *What you get*: the list in two columns on wider screens, each item with a thin rule at its start.
- *Install*: the two steps as headings with the numbers of *How it works* and *Open the app* as a filled button in the first *(T-305)*; the three ways as small cards in the second.
- *Author (T-301; CEO, 2026-12-28, variant A of a prototype; rejected: icons alone in the footer, and a section of its own with three cards)*: the label in semibold, under it the three links as outlined pills on the surface, at least 44 px high, 10 px apart, each a 22 px icon and the name; they wrap on a phone. The icons are in the colour of the text, not in the colours of the networks, so they fit both themes.
- *Questions*: each question opens its answer in place (`<details>`, no script), one per row with a + / – marker.
- Rule: the hero's headline, line and buttons fit the first screen of a phone.

The exact sizes, breakpoints and copied token values live in `playsetlist/landing.css` of `halite-studios`.

## Copy

*Approved by the CEO with this spec (2026-12-19), changed with T-243 and T-245 (2026-12-23), T-302 and T-303 (2026-12-29), T-304 and T-305 (2026-12-31). The page uses it word for word; a change of the copy is a change of this section. Before changing it, read the [writing style of public texts](../writing-style.md).*

### Title and description

- `<title>`: Play Setlist — songs, chords and setlist app for bands
- `<meta name="description">`: Songbook app for guitarists and bands: your songs with lyrics and chords, in setlists ready for the gig. Works offline, free, no account needed.
- The picture of a shared link: Play Setlist · Your songs, chords and setlists, ready for the gig

### Header

- Icon alt text: empty (decorative; the name stands next to it).
- Name: Play Setlist (*Play* in `--color-accent`)

### Hero

- Headline (`h1`): Your songs and setlists, ready for the gig
- Line: Play Setlist is a songbook app for guitarists and bands. Add your songs with chords, build a setlist and play it on stage — even offline. Free, no account needed.
- Buttons: **Open the app** · Read the guide
- Status line: Ready to use — I keep adding to it.
- Screenshot *song*, alt: A song with lyrics and highlighted chords

### Video

Heading (`h2`): What is Play Setlist

- Next to it: 44 seconds · YouTube
- Picture, alt: Play the video: What is Play Setlist, 44 seconds

In the translations: *Čo je Play Setlist*, 44 sekúnd · YouTube; *Co je Play Setlist*, 44 sekund · slovensky · YouTube; *Was ist Play Setlist*, 44 Sekunden · auf Englisch · YouTube.

### How it works

Heading (`h2`): How it works

1. **Add your songs.** Write a song as chords over lyrics or as ChordPro, or paste a ChordPro text and the form fills itself in.
   - Screenshot *song-edit*, alt: The Edit song form with title, artist, key, tags, format and notation
2. **Build a setlist.** Pick songs for a gig, a rehearsal or a jam and put them in order.
   - Screenshot *setlists*, alt: The Setlists screen: a list of setlists with the number of songs and a Play button on each
3. **Play the gig.** One song full screen, the next one a tap or swipe away. If you leave in the middle, Continue takes you back.
   - Screenshot *play*, alt: Play mode: one song full screen, with Previous and Next

### Live room

Heading (`h2`): Live room: share the setlist with the whole band

Start a room from a setlist and send the band its PIN or a link. You let each player in, and everyone gets the setlist on their own device. When you move to the next song, their screens move too.

Nobody needs an account. If the connection drops, everyone can keep playing: the setlist is already on their device.

Note (small, muted): Starting a room is by invitation for now. Joining one needs only the PIN.

- Screenshot *room*, alt: The leader's room screen: the PIN, Share link and Play, and three people in the room
- Screenshot *room-follow*, alt: Play mode of a member who moved to another song, with a Follow button back to the band's song

### What you get

Heading (`h2`): What you get

- **Songbook** — all your songs in one searchable list, with highlighted chords.
- **Setlists** — for gigs, rehearsals or jam sessions, in the order you want.
- **Live room** — share a setlist with your band; their screens follow yours from song to song. Starting a room is by invitation for now.
- **Hands-free with a foot pedal** — a Bluetooth pedal that sends keys, or any keyboard, changes the songs while your hands stay on the guitar.
- **Offline first** — your songs live on your device and play without a connection.
- **Transpose and notation** — change the key by semitones; show chords as B or as H.
- **Bring songs in** — paste ChordPro; a ready-made AI prompt helps turn a photo or PDF into such a text.
- **Backup and sync** — share songs and setlists as files, back up everything to one file, or sync your devices through your own Google Drive.

### Install

Heading (`h2`): Install

Intro: There is nothing to download from a store. You install Setlist from the browser, in two steps.

Step 1 (`h3`): Open the app in the browser

This page only tells you about Setlist and cannot be installed. The app has its own address.

Button: Open the app (to `https://playsetlist.halitestudios.dev/`)

Step 2 (`h3`): Install it from there

When you see the app on the screen:

- **Android (Chrome):** menu → Install and create shortcut.
- **iPhone / iPad (Safari):** Share → Add to Home Screen.
- **Computer (Chrome or Edge):** the install icon in the address bar.

Help: Does the browser say that the app cannot be installed? You are still on this page. Open the app first.

Note: Open it once with a connection; after that it starts without one.

Link: Install details in the guide (to `https://playsetlist.halitestudios.dev/guide/#install`)

### Questions

Heading (`h2`): Questions

- **What is a setlist?** A playlist for your band: the songs in the order you will play them at a gig, a rehearsal or a jam.
- **Is it free?** Yes. Setlist is free and [open source](https://github.com/besnik/setlist) under the MIT license.
- **Does it work without internet?** Yes. Open the app once with a connection so it can store itself; after that it starts and works offline. Only YouTube videos, sync and a live room need a connection; a setlist you got in a live room plays offline too.
- **Where are my songs stored?** On your device, in your browser. Back them up with Back up everything on the Songs screen, and keep a copy somewhere else. Sync through your own Google Drive is optional; it is not a backup. If you start a live room, its setlist with the songs goes through the app's server and is deleted there when the room ends, after 24 hours at the latest; the people you let in keep a copy. What Setlist does with your data: [Terms and privacy](https://playsetlist.halitestudios.dev/terms/).
- **Do I need an account?** No. There are no accounts in Setlist, not even for a live room. Only the optional sync uses your own Google account.
- **Which devices?** Any phone, tablet or computer with a modern browser. Install it on Android, iPhone / iPad or a computer for its own icon and window. On iPhone, add it to the home screen so Safari does not clear your songs.
- **Which languages?** The app, its guide and this page are in English, Slovak, Czech and German. The app starts in the language of your browser, and you can change it in Settings.
- **Which song formats?** Chords over lyrics, or ChordPro. Chords are highlighted either way.
- **How do I get my songs in?** Type them, or paste a ChordPro text and the form fills itself in. For a photo or PDF, the app has an AI prompt you can use in any AI chat. Details are in the guide.

### Author

Heading (`h2`): Author

Slavomir Hudak

I play the guitar and I write software. I first made Setlist for myself, to have my songs with chords always at hand and organized into setlists. Step by step I reworked it so it would be useful to others too, and now it is here for everyone.

If something is unclear or missing, [write to me](https://playsetlist.halitestudios.dev/guide/#help) (Help and feedback in the guide).

**Follow Play Setlist:** YouTube · Instagram · Facebook (T-301)

The label in the translations: Slovak and Czech *Sleduj Play Setlist:*, German *Folge Play Setlist:*.

### Footer

- © 2026 Slavomir Hudak · [Halite Studios](https://halitestudios.dev/) — nothing else. From 2027: © 2026–<current year>.

## Out of scope

- A translated studio home page.
- A theme switch, an accent colour choice, animation, a demo embedded in the page, a video other than the one in *Video* or one that plays on its own.
- Analytics other than [usage-statistics.md](usage-statistics.md), a newsletter, a contact form, posts or a feed of a social network shown on the page, buttons to share or like.
- A copy of the user guide or of the release history.

## Open questions

None.
