# Terms of use and privacy

- **Status:** draft

<!-- The two legal pages inside the app (M213): where they live, how they open offline, what they say,
     where they are linked from, and the content and copyright rules behind them.
     The analysis (law, operator, liability, copyright): M213. Translations: M311. -->

## Purpose

Before Setlist is shown to people outside the CEO's friends, a user can read in plain language what the app is, what it does with their data, and what is and is not the operator's responsibility — above all for the songs they put in and for a gig where the app does not work. Scope, the analysis and the CEO's agreements: [M213](../../plan/milestones/M213-terms-and-privacy.md).

**Not legal advice.** The texts below are drafts written by agents from public sources. Their final wording is the CEO's decision, ideally after a check by a lawyer who knows Slovak law ([M213 — Analysis](../../plan/milestones/M213-terms-and-privacy.md#analysis)).

## Behavior

### Where they live *(M213)*

- Rule: there are two pages, **Terms of use** and **Privacy**, each a static page of the app in its own folder, as the guide ([user-guide.md — Where it lives](user-guide.md#where-it-lives-m211)): `app/terms/index.html` and `app/privacy/index.html`, published with every version of the app (CEO, 2026-12-09: in the app, next to the guide — they change with the features, work offline and sit on the app's own domain).
- Rule: the prod pages open at `https://setlist.halitestudios.workers.dev/terms/` and `https://setlist.halitestudios.workers.dev/privacy/` (`…/terms`, `…/terms/index.html` and the same forms of `privacy` lead there too). A preview has them at the same paths of its address.
- Rule: each page is one page, not one per section: it can be read top to bottom, searched with *Find in page* and printed in one go.
- Rule: given the app's own scripts fail to start, then both pages still open and read in full: plain HTML, no JavaScript of the app.
- Rule: the pages are the same version as the app around them, so the installed app always shows the terms and the privacy notice that describe it.

### Opening and leaving them *(M213)*

- Rule: both pages open **in the same window**, also in the installed app, never in a new tab (the reason as for the guide: a new tab of an iPhone home screen app opens Safari, which has no offline copy).
- Rule: the top of each page has the link **← Back to Setlist** (the app's start screen, as in the guide). The browser's Back button leads back to where the page was opened from.
- Rule: each page links the other one (*Terms of use* ↔ *Privacy*) and the guide's chapter *Help and feedback*; links inside the app stay in the same window. A link to another website (Google's, Cloudflare's or YouTube's privacy policy, the MIT licence on GitHub, the data protection authority) opens in a new tab and says so with an ↗ sign.

### Where they are linked from *(M213)*

- Rule: the **About** screen of the app links both pages ([settings.md — About and feedback](settings.md#about-and-feedback-m101)); they open in the same window, without "Needs an internet connection" and without ↗. The look is an open UX question (see *UX and visual design*).
- Rule: the guide's chapter **Help and feedback** ends with one line linking *Terms of use* and *Privacy* (relative links `../terms/` and `../privacy/`).
- Rule: the footer of the landing page links *Terms of use* and *Privacy* to the prod pages ([landing-page.md — Footer](landing-page.md); the landing page is edited in `halite-studios`).
- Rule: the Settings screen has no link of its own: About is the screen for who makes the app and how to reach them (CEO, 2026-12-11), so the outline's "linked from Settings" means About.
- Rule: the Google sign-in of sync is registered with the prod privacy address (an action for the CEO in the Google Cloud console, needed by [M214](../../plan/milestones/M214-google-production.md); the homepage that Google checks — the landing page — links it from its footer).

### Offline *(M213)*

- Rule: given the app was opened once with a network, when either page is opened without a network, then it opens in full with its look and fonts, at each form of its address, also with a query after it — as the guide ([user-guide.md — Offline](user-guide.md#offline-m211)).
- Rule: the pages update with the app by the rules of [Updates](install-offline.md#updates).

### Look *(M213)*

- Rule: the pages use the look of the guide: the app's fonts, colours, light and dark theme and accent colour chosen in Settings; a title, a muted *Last updated* line, a short **In short** box, then numbered sections, each a heading with its own anchor (e.g. `…/privacy/#sync`). No new tokens or components.
- Rule: readable on a 320 px phone in portrait without sideways scrolling; one centered column on a tablet and a computer.
- Rule: every preview's page starts with the strip `Preview - GitHub PR-<number>`, as every page of a preview ([environments.md](environments.md#a-preview-is-marked-m103)).
- Rule: printing gives the text on white paper, without the *Back to Setlist* link.
- Rule: the text is plain and exact: no jokes (unlike the guide's tone), short sentences, the user is *you*, the operator is *we* (one person; the page says so once).

### Search engines and security *(M213)*

- Rule: the prod pages can be found by search engines: title, `<meta name="description">`, `<link rel="canonical">` to their prod address; a preview's pages are `noindex` ([environments.md — Search engines](environments.md#search-engines-m103)).
- Rule: the pages have the same strict Content Security Policy as the guide: only the app's own files load, no inline script runs, nothing is loaded from another site.

### Languages *(M213)*

- Rule: in M213 the pages are **only in English**, `lang="en"` (CEO, 2026-12-19). The Slovak and the Czech versions come together later, in [M311](../../plan/milestones/M311-guide-and-landing-translations.md), at the latest before stage 3 (the SK/CZ community), when they are needed for users in Slovakia and Czechia who read the texts in their own language.
- Rule: the pages are built ready for more languages, by the guide's pattern: one file per language in the page's folder (`index.html` English, later `sk.html` at `…/terms/sk`, `cs.html` at `…/terms/cs`), the same relative paths, the same section anchors in every language.

### Keeping them true *(M213)*

- Rule: a change of the app that changes what leaves the device, which outside service receives it, or what the operator receives, updates the privacy notice in the same pull request, with a new *Last updated* date. Known coming changes: the live room ([M300](../../plan/milestones/M300-live-room.md): what goes to the server, how long it stays, how content is reported and removed), Google *Production* ([M214](../../plan/milestones/M214-google-production.md)), analytics if ever added (an [inbox](../../plan/inbox.md) idea; a CEO decision).
- Rule: a change of what the operator promises or excludes updates the terms in the same way. The *Last updated* date changes only when the meaning changes, not for a typo.

### Contents of the terms of use *(M213)*

- Rule: an unnumbered **In short** box — free, provided as it is; your songs are your responsibility; keep a backup — then the numbered sections, in this order (the draft text: *Draft texts — Terms of use*):
  1. **Who we are** — the operator (*Slavomir Hudak · Halite Studios*), a private person; a free hobby project, no fee, no account; using the app means accepting the terms.
  2. **Your songs** — the user is responsible for the content they add (songs, lyrics, chords, notes, video links) and for having the right to use it; personal use vs. sharing in public; the operator does not see, check or store the content.
  3. **Sample songs** — traditional songs free of copyright ([songs.md — Sample songs](songs.md#sample-songs)).
  4. **Your data and backups** — the data lives on the device and can be lost; sync is not a backup; before a gig check the setlist, keep a backup or a paper copy.
  5. **Other services** — YouTube and Google Drive are third-party services under their own terms.
  6. **No warranty** — *as is*, no promise of availability or of the future; the app may change or stop.
  7. **Liability** — excluded **to the extent the law allows**, and the text names what it does not exclude (intent, gross negligence, harm to life or health, mandatory rights).
  8. **Source code** — the code is under the MIT licence; the terms are about using the app.
  9. **Contact and reports** — the e-mail; a report of content that breaks someone's rights.
  10. **Changes** — the date at the top.
  11. **Law** — Slovak law; mandatory protection of the user's own country stays.

### Contents of the privacy notice *(M213)*

- Rule: an unnumbered **In short** box (`#summary`), then the numbered sections, in this order (the draft text: *Draft texts — Privacy*), each with its anchor. *In short:* songs stay on the device; no account, no analytics, no tracking, no server of ours that stores songs; data leaves the device only when the user chooses (sync, a YouTube video, an e-mail) or as any web request does (hosting).
  1. **Who is responsible** (`#controller`) — the operator and the contact e-mail.
  2. **On your device** (`#device`) — songs, setlists and settings in the browser's storage; the operator cannot see them; no consent banner because the storage is needed for the app to work and nothing tracks.
  3. **Hosting** (`#hosting`) — Cloudflare receives the usual data of a web request (IP address, address asked for, time, user agent); no request logs turned on; only Cloudflare's aggregated statistics are seen.
  4. **Sync with Google Drive** (`#sync`) — only when connected; access only to the app's own hidden folder; the device talks to Google directly, nothing passes through the operator; the e-mail address of the account stays on the device; disconnecting and removing access; the Google API *Limited Use* statement.
  5. **YouTube videos** (`#youtube`) — only after a tap on *Play video*; YouTube's privacy-enhanced mode; what YouTube receives; *Open in YouTube* leaves the app.
  6. **E-mail to us** (`#email`) — what the operator receives, why (legal basis), how long it is kept, where the mailbox is.
  7. **What we don't do** (`#never`) — no analytics, ads, tracking cookies, profiling, selling or sharing of data, third-party scripts.
  8. **Your rights** (`#rights`) — the GDPR rights and the right to complain to the Slovak data protection authority or the one of the user's country.
  9. **Changes** (`#changes`) — the notice changes with the features; the date at the top.

### Content and copyright *(M213)*

The content strategy (moved here from M210, CEO 2026-12-18): how people get their own songs into the app and what the app and the community may share. The reasoning is in [M213 — Analysis](../../plan/milestones/M213-terms-and-privacy.md#analysis).

- Rule: the app ships only songs free of any rights ([songs.md — Sample songs](songs.md#sample-songs)); it has no song catalogue and fetches no songs from the internet (golden principle *The app shows and plays*).
- Rule: users bring their own songs by the ways the app has today: typing or pasting (with the autofill and the AI prompt), importing a song file or a backup. Keeping lyrics and chords for one's own use is the user's matter; the terms say that sharing them in public needs the rights.
- Rule: the app has no way to publish songs to the public. A feature that would put songs in front of people other than the user's own devices (the live room of M300, any sharing) gets its own copyright and privacy review in its milestone, and a way to report and remove content before it is released.
- Rule: the operator and the project's own channels (the landing page, the README, a social channel of stage 3) never publish song texts that are not free of rights. A community group of stage 3 gets rules: share your own songs, songs free of rights, or links to the sites that publish them — not copies of protected lyrics (a text for the Marketing lead when the group is opened; [inbox](../../plan/inbox.md)).

## UX and visual design

Tokens and components: [design guidelines](../design/guidelines.md). The pages are **browse screens**, read with full attention, as the guide.

- **The pages** reuse the guide's look (chosen from a prototype in T-186): the *Back to Setlist* pill at the top, the title, then the text. Each section is a heading on the page with its text in a surface card below it, as a guide chapter. *In short* is the first card. *Last updated* is a muted line under the title. No contents list: the pages are short; the anchors serve direct links.
- **The entrance on the About screen** is an open UX question, decided from a prototype in the session of T-197 (2–3 variants, on the real About screen), for example:
  - **A** — two more rows in a card, *Terms of use* and *Privacy*, with a chevron (the rows open in the same window, no ↗), in a section **Legal** after *Links*;
  - **B** — the two rows added to the existing *Links* card, after *Homepage* (the card then mixes a new-tab row with same-window rows);
  - **C** — two small text links, *Terms of use · Privacy*, in the muted line at the bottom of the screen, after "No account and no tracking: your songs stay on this device."

```
┌────────────────────────────────┐
│ ← Back to Setlist              │  pill at the top, in the flow
│                                │
│ Privacy                        │  h1
│ Last updated 2027-01-…         │  muted
│ ┌────────────────────────────┐ │
│ │ In short                   │ │  first card
│ │ Your songs stay on your…   │ │
│ └────────────────────────────┘ │
│ 1 Who is responsible           │  h2 with its anchor
│ ┌────────────────────────────┐ │
│ │ …                          │ │
│ └────────────────────────────┘ │
│ …                              │
│ Terms of use · User guide      │  links at the end, same window
└────────────────────────────────┘
```

Self-check: the pages add no new size, colour or text style; the guide's 320 px, landscape and print rules hold for them because they use its style sheet.

## Notes for Design / Engineering

- **Files:** `app/terms/index.html` and `app/privacy/index.html` — markup and text only. The look: the guide's style sheet, linked by a relative path (`../guide/guide.css`), so one style sheet keeps the look of every document page; no copy. Moving it to a shared place (e.g. `styles/`) belongs to the cleanup T-189 of [M311](../../plan/milestones/M311-guide-and-landing-translations.md), together with the guide's hard-coded contact address — the legal pages hard-code the same address (a static page cannot import JavaScript); the cleanup covers them too.
- **Offline:** both files in the service worker's file list (`app/sw.js`), served by the existing `pageOf` rule (folders with `index.html`; no `terms.html` beside a `terms/` folder, so the [tech-debt](../../plan/tech-debt.md) pair of a page and a folder does not arise). A new `VERSION`.
- **Build:** `tools/build.js` adds the preview strip and `noindex` to every page already; check that the two new pages get them (e2e).
- **No new mechanism, no ADR, no dependency.** The task repeats the guide's pattern.
- **Tests:** one e2e flow test with `test.step`s, by the guide's pattern — both pages open offline at every form of the address, the links between the pages and to the guide stay in the same window, no request goes to another site. The preview strip and `noindex` of the new pages in a unit test of `tools/build.js`; the contact address on the pages equals the app's constant in a unit test.

## Out of scope

- The Slovak and Czech versions ([M311](../../plan/milestones/M311-guide-and-landing-translations.md); CEO, 2026-12-19).
- A consent banner, a cookie notice or a "I agree" step: the app stores only what it needs to work and has no account to agree with.
- A postal address or an identification number of the operator (see the open questions).
- Sections for features that are not built: the live room, analytics, paid features — each adds its own lines when it is built.
- Rules of a community group (stage 3) and a notice-and-action process for hosted content (with M300).
- A lawyer's check itself (an action for the CEO).

## Open questions

1. **A lawyer's check — when?** Recommendation: not for stage 2 (friends, who get the link from the CEO); a one-off check of the English texts before stage 3, together with the Slovak translation of M311, so the lawyer reads the final texts once.
2. **How long is feedback e-mail kept?** Recommendation: as long as needed to answer and follow up, and deleted at the latest **two years** after the last message (the draft says so).
3. **Is a name and an e-mail enough to identify the operator,** or must the texts give a postal address? Recommendation: name and e-mail for now (no business, no fee — see the analysis); a question for the lawyer before stage 3. A home address is not published unless the lawyer says it must be.
4. **The employer's rules on side activities** (the CEO's own question, outside the repository; [M213 — Analysis](../../plan/milestones/M213-terms-and-privacy.md#analysis)). Recommendation: the CEO asks before stage 3, and again before any paid feature.
5. **The entrance on the About screen** — decided from a prototype in T-197 (see *UX and visual design*).

## Draft texts

The texts the pages will hold, for the CEO's review in the spec PR. `<date>` is the date of the release that publishes them. Links marked ↗ open in a new tab.

### Terms of use

> **Terms of use**
> Last updated <date>
>
> **In short.** Setlist is free and provided as it is. Your songs are your responsibility: make sure you may use them, and keep a backup.
>
> **1. Who we are.** Setlist is a free, open-source web app made by Slavomir Hudak (Halite Studios), a private person, as a hobby project. "We" in these terms means him. Setlist has no fee and no account. By using it you accept these terms. Setlist is in preview: it may change at any time.
>
> **2. Your songs.** The songs, lyrics, chords, notes and video links you add are yours, and you are responsible for them. Make sure you have the right to use them. Lyrics and music are usually protected by copyright. Keeping them for your own use is generally fine; sharing them in public — posting them online, publishing them, handing them out — usually needs the permission of the people who hold the rights. Do not use Setlist to break the rights of others. We do not see, check or store your songs: they stay on your device and, if you use sync, in your own Google Drive.
>
> **3. Sample songs.** The songs that come with Setlist are traditional songs or songs old enough to be free of copyright. You may use them as you like.
>
> **4. Your data and backups.** Your songs live only on your device, and they can be lost: a lost or broken device, a browser that clears its storage, removing the app. Sync is not a backup: a delete is synced too. Back up now and then (on the *Songs* screen, *⋯ More → Back up everything*). Before a gig, open your setlist on the device you will play from, and keep a fresh backup or a paper copy.
>
> **5. Other services.** Videos are played by YouTube, and sync uses Google Drive. They are services of other companies, under their own terms. We are not responsible for them, and they may change or stop.
>
> **6. No warranty.** Setlist is provided "as is" and "as available", free of charge. We do not promise that it works without errors, at every moment, on every device, or that it will be available in the future. We may change it or stop it.
>
> **7. Liability.** To the extent the law allows, we are not liable for any damage caused by using Setlist or by not being able to use it — for example lost songs or data, a gig that did not go as planned, or lost income. Nothing in these terms limits a liability that the law does not allow to limit, such as for damage caused on purpose or by gross negligence, or for harm to life or health, and nothing takes away the rights that the law gives you as a consumer.
>
> **8. Source code.** The source code of Setlist is open under the MIT licence ↗. These terms are about using the app; the licence is about the code.
>
> **9. Contact and reports.** Write to skippovic@gmail.com — also if you think something in Setlist breaks your rights. We will look into it and answer.
>
> **10. Changes.** When these terms change, the date at the top changes. The terms that come with your version of the app are the ones that apply to it.
>
> **11. Law.** These terms are governed by the law of the Slovak Republic. If you live in another country, you keep the protection that the mandatory law of your country gives you.

### Privacy

> **Privacy**
> Last updated <date>
>
> *(Anchors: In short `#summary`, 1 `#controller`, 2 `#device`, 3 `#hosting`, 4 `#sync`, 5 `#youtube`, 6 `#email`, 7 `#never`, 8 `#rights`, 9 `#changes`.)*
>
> **In short.** Setlist keeps your songs and setlists on your device. There is no account, no analytics and no tracking, and no server of ours stores your songs. Data leaves your device only when you choose — when you sync with your Google Drive, play a YouTube video or write us an e-mail — and, as with any website, when your device downloads the app.
>
> **1. Who is responsible.** Slavomir Hudak (Halite Studios), a private person who makes Setlist as a free hobby project. Contact: skippovic@gmail.com.
>
> **2. On your device.** Your songs, setlists and settings are saved in your browser's storage on your device. We cannot see them. They are deleted when you remove the app or clear the site's data in your browser. This storage is needed for the app to work and is not used to track you, so the app asks no consent for it.
>
> **3. Hosting.** The app is delivered by Cloudflare ↗. When your device downloads the app or checks for an update, Cloudflare receives what every web request carries: your IP address, the address asked for, the time and your browser and system details (the user agent). Cloudflare uses it to deliver and protect the service, and may process it outside the EU under the safeguards of its data processing terms. We do not turn on request logs; we see only Cloudflare's summary statistics (for example the number of requests), which do not identify you.
>
> **4. Sync with Google Drive.** Only if you connect it in *Settings → Sync*. You sign in with Google, and Setlist asks only for access to its own hidden folder in your Google Drive — never to your other files. It keeps there one file with your songs and setlists. Your device talks to Google directly: your songs never pass through us, and we never see them. The app shows the e-mail address of the connected account and keeps it only on your device. *Disconnect* in Settings forgets the connection on the device; the file in your Drive stays until you delete it. To remove the app's access, use your Google Account's settings ↗. Google's privacy policy ↗ applies to Google's part. Setlist's use and transfer of information received from Google APIs adheres to the Google API Services User Data Policy ↗, including the Limited Use requirements.
>
> **5. YouTube videos.** Nothing is loaded from YouTube until you tap *Play video*. Then the player is loaded from YouTube in its privacy-enhanced mode (youtube-nocookie.com), and YouTube (Google) receives your IP address and which video you play, and may store data in your browser. Google's privacy policy ↗ applies. *Open in YouTube* opens YouTube itself.
>
> **6. E-mail to us.** If you write to us, we receive your e-mail address, your message, and what the app adds to it (the app's version and your browser and system details, the user agent — you see it before you send). We use it only to answer you and to fix problems. The legal basis is our legitimate interest in answering you (Article 6(1)(f) GDPR). The mailbox is a Gmail account (Google). We keep the messages as long as needed to answer and follow up, and delete them at the latest two years after the last message. We share them with no one.
>
> **7. What we don't do.** No analytics, no ads, no tracking cookies, no profiling, no third-party scripts; we do not sell or share your data.
>
> **8. Your rights.** Under the GDPR you may ask us for access to your personal data, its correction or deletion, a restriction of its use, or its copy, and you may object to its use — write to the contact above. You may also complain to the Office for Personal Data Protection of the Slovak Republic ↗ (dataprotection.gov.sk) or to the data protection authority of your country. The data on your device is in your hands: you can export, change or delete it in the app at any time.
>
> **9. Changes.** This notice changes when Setlist changes what it sends or to whom; the date at the top changes with it. The notice that comes with your version of the app describes that version.
