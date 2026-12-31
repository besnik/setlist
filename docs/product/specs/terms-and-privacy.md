# Terms and privacy

- **Status:** approved

<!-- One short page inside the app (M213): the terms of use and the privacy notice together.
     Scope and the CEO's decisions: M213; the languages: M311, German: M312. -->

## Purpose

A user can read in a minute what Setlist is, that it comes with no warranty and no liability, that their songs are their own responsibility, and that their data stays on their device. Setlist is a free hobby app of a private person, not a business (CEO, 2026-12-19): the page is short and plain. Scope: [M213](../../plan/milestones/M213-terms-and-privacy.md).

## Behavior

### Where it lives *(M213)*

- Rule: **one** static page of the app per language (English: `app/terms/index.html`), titled "Terms and privacy", published with every version of the app (CEO, 2026-12-19: one page, not two). Prod address: `https://playsetlist.halitestudios.dev/terms/` (`…/terms` and `…/terms/index.html` lead there too); a preview has it at the same path of its address.
- Rule: the privacy part has its own anchor, `…/terms/#privacy`, so it can be given as the privacy policy address (Google sign-in of sync, [M214](../../plan/milestones/M214-google-production.md)).
- Rule: it is the same version as the app around it and opens without the app's JavaScript, as the guide ([user-guide.md — Where it lives](user-guide.md#where-it-lives-m211)).

### Opening and leaving it *(M213)*

- Rule: it opens **in the same window**, also in the installed app (as the guide: a new tab of an iPhone home screen app opens Safari, which has no offline copy).
- Rule: the top has the link **← Back** *(T-199)*, as in the guide: opened from the app or the landing page, it goes back in the history (to the About screen or the landing page); opened from anywhere else, it opens the app's start screen. A link to another website opens in a new tab with an ↗ sign.

### Where it is linked from *(M213)*

- Rule: the **About** screen has one row **Terms and privacy** ([settings.md — About and feedback](settings.md#about-and-feedback-m101)) that looks like the Homepage row (with its ↗ icon) but opens the page in the same window.
- Rule: the guide links the page (`../terms/`) in its chapter **Keep your songs safe**, next to the line that the songs live on this device, not in *Help and feedback* (CEO, 2026-12-19).
- Rule: the landing page links *Terms and privacy* to the prod page in its answer *Where are my songs stored?*, not in the footer ([landing-page.md](landing-page.md); edited in `halite-studios`; CEO, 2026-12-19).

### Offline, look, search engines, security *(M213)*

- Rule: given the app was opened once with a network, then the page opens without a network at every form of its address, as the guide ([user-guide.md — Offline](user-guide.md#offline-m211)); it updates with the app ([Updates](install-offline.md#updates)).
- Rule: the page uses the guide's look (fonts, colours, theme, accent colour; one column; readable at 320 px; prints on white paper without the back link) and has the preview strip on a preview ([environments.md](environments.md#a-preview-is-marked-m103)).
- Rule: the prod page has a title, a `<meta name="description">` and a canonical link to its prod address; a preview's page is `noindex` ([environments.md — Search engines](environments.md#search-engines-m103)).
- Rule: the page has the guide's strict Content Security Policy: only the app's own files, no inline script.

### Languages *(M311)*

- Rule: the page is in English (`…/terms/`), Slovak (`terms/sk.html` at `…/terms/sk`), Czech (`terms/cs.html` at `…/terms/cs`) and, since M312, German (`terms/de.html` at `…/terms/de`), with the language switch, *Back* and the `hreflang` links by the rules of [user-guide.md — Languages](user-guide.md#languages-m311).
- Rule: the anchors are the same in every language, so `…/terms/sk#privacy` works too. The address given to Google stays `…/terms/#privacy`.
- Rule: given the versions differ, then the **English one applies**. Every version says so in one sentence, in its own language (CEO, 2026-12-25).
- Rule: *Last updated* is the same date in every version, written the way of its language. A change of the text changes all versions in the same pull request.
- Rule: *Text* below holds the English text only; the translations live in their files. The rules of person and tone hold in every language.
- Rule: a unit test goes through every page of `app/terms/` *(T-273)* and fails when one has other sections, or in another order, than the English one, another date, or when *Back* or a name in italics is not the app's text in the language of the page.

### Contents *(M213)*

- Rule: the English page holds exactly the text in *Text* below: a title, a muted *Last updated* line, and short sections in plain sentences, no jokes.
- Rule: person, tone and claims about data follow the [writing style of public texts](../writing-style.md) (CEO, 2026-12-24).
- Rule: when the app starts to send data somewhere new (as the live room of [M300](../../plan/milestones/M300-live-room.md) did in T-222), to count something new (as the openings of the app, T-292, and the visits of the landing page, T-293), to load something from another service (as the video of the landing page, T-304) or to read personal data from another service (as the e-mail address of the Google account, T-251), the same pull request adds a line to *Privacy* and changes the date.

## UX and visual design

The guide's look (chosen from a prototype in T-186): the *Back* pill with the [language switch](user-guide.md#ux-and-visual-design) at the other end of its row *(M311)*, the title, then each section as a heading on the page with its text in a surface card. No new tokens or components. The About entrance is one link row in the existing *Links* card, after *Homepage*. The values live in `app/guide/guide.css` and the About screen's styles.

## Notes for Design / Engineering

How the page is built and served: [ARCHITECTURE.md](../../../ARCHITECTURE.md) (`app/terms/`, *Pages and their addresses*) and the comment at the top of `app/terms/index.html`; the languages and the switch: [Static pages and their languages](../../../ARCHITECTURE.md#static-pages-and-their-languages).

## Out of scope

- A second page, a consent banner or an "I agree" step.
- A way to report content: the app holds no content of ours and publishes nothing (CEO, 2026-12-19).
- A lawyer's check, a postal address or a business ID (CEO, 2026-12-19: a hobby app, not a business).

## Open questions

None.

## Text

`<date>` is the date of the release that publishes it. Links marked ↗ open in a new tab.

> **Terms and privacy**
> Last updated <date>
>
> **What Play Setlist is.** Play Setlist, or Setlist for short, is a free, open-source app for guitarists and musicians. By using it you accept this page. Slovak law applies. This page is in several languages; if they differ, the English version applies.
>
> **No warranty, no liability.** Setlist is provided as it is, without any warranty. To the full extent the law allows, the author of Setlist is not liable for any damage caused by using it or by not being able to use it — lost songs, a failed gig or anything else. It may change or stop at any time.
>
> **Your songs.** What you add is yours and your responsibility, including having the right to use it. Keep a backup (*Back up everything*) and check your setlist before a gig.
>
> **Privacy** *(anchor `#privacy`)*
> - Your songs, setlists and settings stay on your device, where the author cannot see them. If you export them or sync them through Google Drive, the author cannot see them either. A live room is the exception, described below.
> - The app is hosted by Cloudflare ↗, which receives the usual data of any web request (such as your IP address). Cloudflare keeps logs of requests to Setlist's server for up to 7 days.
> - When you open the app with a network, Setlist's server counts the opening, with the country, the kind of device, the system and the browser. It stores no IP address and no identifier with it. The author uses these counts only to see how much the app is used; they are deleted after three months.
> - If you connect Google Drive, the app stores one file in its own hidden folder of your Drive and talks to Google directly; it never sees your other files. It also reads the e-mail address of your Google account, to show you which account is connected and to sign you in to it again. The address is kept only on your device, until you disconnect; it is never sent to the author or to Setlist's server. Setlist's use of information received from Google APIs adheres to the Google API Services User Data Policy ↗, including the Limited Use requirements.
> - If you start or join a live room, the app sends to its server at Cloudflare what the band needs: the setlist of the room with its songs (without your private notes), the room name, your nickname and, to start a room, your band access key. The room is deleted when it ends, at most 24 hours after it started. The setlist stays on the devices of the people the leader let in. Cloudflare can restore deleted data for up to 30 days. Of live rooms, the server otherwise keeps only a record of each band access key and daily counts, without names or songs. If you ask for a band access key by e-mail, the author keeps your band's name and contact to manage the key and deletes them when you ask.
> - The Setlist page on the Halite Studios website counts visits with Cloudflare Web Analytics: the page, the country, the device, the system, the browser, the website you came from and how fast the page loaded. It uses no cookies. The app does not contain this tool.
> - A YouTube video in the app loads from YouTube only when you tap *Play video*, and the video on the Setlist page of the Halite Studios website only when you tap its picture. YouTube then receives the usual data of a web request (such as your IP address).