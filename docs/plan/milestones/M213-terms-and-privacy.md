# M213 — Terms of use and privacy

- **Status:** in progress — the analysis and the spec are in the spec PR [#305](https://github.com/besnik/setlist/pull/305) (2026-12-19). Numbered before M300 on purpose: the terms and the report contact must exist before the room puts content on a server.
- **Spec:** [terms-and-privacy.md](../../product/specs/terms-and-privacy.md) (draft).
- **ADR:** none expected. The CEO decides the wording and who checks it (a lawyer or not).
- **Not legal advice:** the texts are drafts written by agents. Their final wording is the CEO's decision, ideally after a check by a lawyer who knows Slovak law.

## Goal

Before the app is shown to the public, users can read in plain language what the app is, what it does with their data, and what is and is not the owner's responsibility — in particular for the content they put in, and for a gig where the app does not work.

## Outline

Agreed in chat (CEO, 2026-12-09):

- **Terms of use** — a short page: the app is provided *as is*, without a warranty; the user is responsible for the content (songs, lyrics, chords, videos) and for having the rights to it; no liability for damage or lost gig caused by the app, **to the extent the law allows**; a contact and a way to report a problem content; the governing law (Slovakia).
- **Privacy notice** — a short page: today the app keeps all data on the device and collects nothing; the hosting provider may log IP addresses; later the notice grows with each feature that sends data away (the room, sync — see below).
- **Languages (CEO, 2026-12-19):** only English in M213. The Slovak and the Czech versions are made together later in [M311](M311-guide-and-landing-translations.md), at the latest before stage 3 (the SK/CZ community). (The outline of 2026-12-09 planned Slovak here.)
- **Where they live (CEO, 2026-12-09):** in the app, as static pages next to the guide ([M211](M211-user-guide.md)): they change with the features, work offline and sit on the app's own domain. They are linked from *Settings* (since M101 the About screen, see the spec), from the footer of the landing page ([M212](M212-landing-page.md)) and, when it comes, from the Google sign-in registration of [M104](M104-sync.md). The page that Google checks (the homepage) links to them.
- **Prevention in the app and the guide:** a plain line in the guide: *before a gig open the setlist and check it; keep a backup (the M008 export) or a paper copy*. It lowers real damage more than any clause. Done already by M211 (the guide's chapter *Before a gig*); the terms repeat it in *Your data and backups*.
- **Later features extend the notice:** a temporary room with a code (what goes to the server, how long it stays, when it is deleted) and sync through the user's cloud (what the app reads and writes there) add their own lines when they are built.

- **Content strategy (moved here from [M210](M210-sample-content.md), CEO 2026-12-18):** how people get their own songs into the app in phase 2 (friends) and phase 3 (the Facebook group), and what the public app and the community may do without breaking copyright (sharing files between users, a shared room of [M300](M300-live-room.md)). The terms say what follows from it. The app's own sample songs hold only songs free of any rights ([songs.md — Sample songs](../../product/specs/songs.md#sample-songs)).

- **Operator and contact (CEO, 2026-12-13):** the operator named in the texts is *Slavomir Hudak · Halite Studios*, and the contact is `skippovic@gmail.com`; the same address is where problem content is reported. Whether this is enough for a private person who runs a free app, and the question about NBS (the employer), stay open — see the questions below.

## Questions for the analysis

- Who is the operator named in the texts, and what must be public about a private person who runs a free app? Is a business registration needed?
- Do the rules of the CEO's employer on side activities and conflicts of interest apply (a question for the CEO, outside the repository)?
- Which exclusions of liability does the law not allow (for example for intent), so that the text does not claim more than it may?
- Does the app need a note about copyright of songs, and a contact to report content, before the temporary room exists?
- The content strategy: how users bring in their own songs, and what the public app and the community may share without breaking copyright?
- Is a lawyer's check needed before the public stage (stage 3 in [inbox](../inbox.md): the Slovak and Czech community)?

## Analysis

Done by the GM on 2026-12-19 from the app's specs and code and from public sources. **Not legal advice**: the points marked *(lawyer)* are the ones a lawyer should confirm before stage 3.

### What leaves the device today

The privacy notice describes exactly these, and nothing else:

| Flow | When | Who receives what | Operator sees it? |
|---|---|---|---|
| Hosting (Cloudflare Workers) | Every download of the app and every update check | Cloudflare: IP address, address, time, user agent | No: no request logs are on (`wrangler.jsonc` has no observability; the CEO confirms it in the Cloudflare dashboard before T-196 is released), only the dashboard's aggregates |
| Sync (Google Drive, scope `drive.appdata`) | Only after *Connect* and *Sync now* | Google: the library file in the app's hidden folder; the device talks to Google directly | No |
| YouTube player (`youtube-nocookie.com`) | Only after a tap on *Play video* | Google: IP address, video, its own storage in the browser | No |
| Feedback e-mail (`mailto:`) | Only when the user sends one | The operator (a Gmail mailbox): address, message, app version, user agent | **Yes** — the only personal data the operator holds |

No analytics, no third-party scripts or fonts (the CSP allows only `www.googleapis.com` and the YouTube frame). Songs and settings sit in the browser's storage on the device.

### Answers to the questions

- **The operator and what must be public.** The operator is a private person running a free, non-commercial hobby app. *GDPR* still applies to the operator for the feedback e-mails (the household exemption, Art. 2(2)(c), does not cover a service offered to the public), so the privacy notice must give the controller's identity and contact (Art. 13): the name and the e-mail. The e-commerce act (Slovak Act No. 22/2004) asks for an imprint (name, address, ID number) from providers of *information society services*, which are services normally provided for remuneration; a free app without ads is most likely outside it *(lawyer)*. **No business registration:** a trade (*živnosť*, Act No. 455/1991, § 2) is an activity carried out systematically *for profit*; a free hobby app is not one. This all changes with paid features (phase 4): then the trade licence, consumer law, the imprint, the EU digital content rules and taxes come back as one review.
- **The employer's rules on side activities.** A question for the CEO, outside the repository: ask the employer's HR or compliance whether a free, non-commercial open-source app needs a notice or an approval — before stage 3, and again before any paid feature.
- **Which exclusions of liability the law does not allow.** The Slovak Civil Code makes an agreement that waives rights in advance invalid (§ 574(2)), and in consumer contracts an exclusion of liability for harm to life or health is an unfair term (§ 53). So the terms do not claim a full exclusion: they exclude liability *to the extent the law allows* and name what they do not exclude (intent, gross negligence, harm to life or health, mandatory consumer rights). Since the operator is not a trader, much of consumer law most likely does not apply, but the text is written so it holds even if it does *(lawyer)*. The new EU Product Liability Directive (2024/2853, from 9 December 2026) covers software but leaves out free and open-source software supplied outside a commercial activity (Art. 2(2)) — Setlist today. Real damage is lowered by prevention (a backup, a check before a gig), not by a clause.
- **Copyright note and a report contact before the room.** Yes, both, because they cost one paragraph each: the terms say the user is responsible for the content and must have the rights, and the e-mail is the report contact. Nothing more is needed now: the operator hosts no user content. A formal notice-and-action process (as the EU Digital Services Act expects from hosting services, Art. 16) is a question for M300, when content first passes through a server of ours; the DSA covers services normally provided for remuneration, so whether it applies to a free room is a question for that analysis *(lawyer)*.
- **The content strategy.** Users bring their own songs by typing, pasting (autofill, AI prompt) and importing files; the app ships only songs free of rights and has no catalogue and no public sharing. Copying lyrics for one's own personal use is generally allowed under the Slovak Copyright Act (No. 185/2015, the private copy, § 42); making them available to the public (posting song files in a Facebook group, a public site) needs the rights holders' licence. Chord progressions alone are usually not protected, the lyrics and the melody are. So: the app stays a personal songbook; every feature that shows songs to other people (the room of M300) gets its own review and a way to report and remove content; the project's own channels never post protected lyrics; a community group gets rules (own songs, free songs, or links). The rules are in the spec, *Content and copyright*.
- **A lawyer's check.** Not needed for stage 2 (friends get the link from the CEO). Recommended once, before stage 3, over the final English texts and the Slovak translation of M311 together, so the lawyer reads them once.

### Also found

- **No consent banner is needed:** the Slovak act on electronic communications (No. 452/2021, § 109) asks for consent to store information on a device except where it is strictly necessary for the service the user asked for — the app's storage is that. The YouTube player stores its own data only after the user's tap; the privacy notice says so.
- **Google's verification ([M214](M214-google-production.md))** needs a privacy policy on the verified domain that says how Google user data is used, with the *Limited Use* statement; the draft has it, so M214 only checks it and registers the address.
- **GDPR in plain language for Slovak users** (Art. 12) is the reason the Slovak text must exist before stage 3, as the CEO decided.

## Depends on

- [M103](M103-deploy-and-environments.md) (the app's own address and hosting), [M211](M211-user-guide.md) (the guide) and [M212](M212-landing-page.md) (the landing page): the pages need stable addresses.

## Tasks

Proposed in the spec PR; the CEO approves them by merging it. Order: T-196, then T-197 and T-198.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-196 | The two pages in English: `app/terms/index.html` and `app/privacy/index.html` with the agreed texts, the guide's style sheet, both in the service worker's file list (offline at every form of the address), a new `VERSION`; one e2e flow test (offline, links, no outside request), unit tests for the preview strip and `noindex` (`tools/build.js`) and the contact address. Light QA (offline and updates are a risky area). | standard — repeats the guide's page pattern, no new mechanism | [Where they live](../../product/specs/terms-and-privacy.md#where-they-live-m213), [Offline](../../product/specs/terms-and-privacy.md#offline-m213), [Look](../../product/specs/terms-and-privacy.md#look-m213), [Draft texts](../../product/specs/terms-and-privacy.md#draft-texts) | proposed | — |
| T-197 | The entrances in the app: the About screen (`app/src/ui/views/about-view.js`) links both pages (same window, offline) and the guide's chapter *Help and feedback* (`app/guide/index.html`) ends with a line linking them; `settings.md` and `user-guide.md` updated — prototype first (2–3 variants). | standard — a small change of an existing screen, its look chosen from the prototype | [Where they are linked from](../../product/specs/terms-and-privacy.md#where-they-are-linked-from-m213) | proposed | — |
| T-198 | The landing page footer (`halite-studios`, its own PR there) links *Terms of use* and *Privacy* to the prod pages; `landing-page.md` updated (the footer and stage 3). | standard — two links in another repository | [Where they are linked from](../../product/specs/terms-and-privacy.md#where-they-are-linked-from-m213), [landing-page.md](../../product/specs/landing-page.md) | proposed | — |
