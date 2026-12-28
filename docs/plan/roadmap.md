# Roadmap

The **MVP** is milestones M001–M008: the first version the owner can really use at home and on a gig. Each milestone delivers one feature the CEO can try before the next one starts. Specs and tasks are written for the next milestone only (golden principle *Functionality first*).

## Phases

The roadmap is arranged by **phase** — who the app is for at that point (CEO, 2026-12-09). The app is made first for the CEO and offered as a free product later; paid features are a far future and only for what would cost the CEO money to give away.

**Milestone IDs:** `M` and three digits — the first digit is the phase, the last two the order inside it ([rules](README.md#milestones)). `M101` is the first milestone of phase 1. The milestones done before the phases (the *MVP* is M001–M008) form phase 0.

Renumbered on 2026-12-09 (old names stay in commits, pull requests and the [costs](costs/README.md)): M13 → M101, M14 → M102, M15 → M103, M20 → M104, M16 → M211, M17 → M212, M18 → M213, M30 → M310, M31 → M311, M19 → M300; and the phase 0 milestones M0–M12 → M000–M012. M301–M303 were used for a few hours on the same day and are not given to other milestones: the live room is M300 and the translations are M310 and M311 (the gap leaves room for more milestones in between). On 2026-12-15, before any of them was started, phase 2 was renumbered: the new M201 (polish the UI) and M202 (import testing) come first, and the earlier M201–M205 became M210–M214 (a gap for more milestones after M202). The IDs M201–M204 in the [costs](costs/README.md) and in older pull requests mean the old milestones: M201 = starter content (now M210), M202 = guide (M211), M203 = landing page (M212), M204 = terms and privacy (M213). Comments in `app/` still cite the old names (M3, M5, …) until their files change anyway.

| Phase | For | Condition to move on |
|---|---|---|
| **1 — Me** | The CEO's own use: English interface, sync through Google Drive, tech debt paid early | The CEO uses the app on gigs and across their devices |
| **2 — Friends** | A few friends, solo players; English is enough, the app says it is a test version | Friends use it without data loss and without help |
| **3 — Facebook group** | The Slovak and Czech community; Slovak and Czech interface, band features when demand shows | — |
| **4 — Future** | Paid features: whatever costs money per user (accounts, lasting bands, attachments, history of changes). No milestones yet; ideas go to the [inbox](inbox.md) | — |

Rule for phase 4: what costs the owner money per user goes to a paid plan; what costs nothing (for example another cloud connector) stays free.

### Phase 0 — MVP and its follow-ups (done)

| Milestone | Goal | Status |
|---|---|---|
| [M000 — Harness](milestones/M000-harness.md) | Rules, roles and knowledge base for agentic development | done |
| [M001 — Foundation and song list](milestones/M001-foundation-song-list.md) | Project skeleton, deployment, design foundation; list and search of sample songs | done |
| [M002 — Install and offline](milestones/M002-install-offline.md) | Installable PWA that works without a network | done |
| [M003 — Song view](milestones/M003-song-view.md) | Read a song full screen with highlighted chords and adjustable font size | done |
| [M004 — Song format](milestones/M004-song-format.md) | Decide and build the song format (ChordPro / plain text, B vs. H) | done |
| [M005 — Manage songs](milestones/M005-manage-songs.md) | Add, edit and delete songs; data saved on the device | done |
| [M006 — Setlists](milestones/M006-setlists.md) | Build and order setlists; bottom navigation | done |
| [M007 — Play mode](milestones/M007-play-mode.md) | Play a setlist song by song, one tap per action | done |
| [M008 — Import and export](milestones/M008-import-export.md) | Share songs and setlists as files; back up and restore all data | done |
| [M009 — Settings and data](milestones/M009-settings-data.md) | The Settings screen; reset the data to the sample songs and setlist | done |
| [M010 — Chord notation](milestones/M010-chord-notation.md) | Show chords as written, international or German (a setting); German spelled names (`Es`, `Fis`) recognized as chords | done |
| [M011 — Bringing songs in](milestones/M011-bringing-songs-in.md) | An easy way to create a new song: an AI prompt, Paste from clipboard and autofill of the New song form; built before M010 | done |
| [M012 — Lean and fast tests](milestones/M012-lean-and-fast-tests.md) | One e2e test per user flow by the e2e test audit (405 → about 105 tests) and a faster CI | done |

### Phase 1 — Me

| Milestone | Goal | Status |
|---|---|---|
| [M101 — Gig-ready](milestones/M101-gig-ready.md) | The app tells the musician when something unexpected breaks, reminds to back up the songbook, lets the user choose the theme, prints a song and has an About screen with feedback by e-mail | done |
| [M102 — Tech debt cleanup](milestones/M102-tech-debt.md) | Replace the *Leave guard* timer code of the router with a simpler design (Back keeps a draft), look at the other debts, and a check that no function grows too long | done |
| [M103 — Deploy and environments](milestones/M103-deploy-and-environments.md) | A preview of every pull request on Cloudflare Workers, each with its own address and data and visibly marked; prod moved from GitHub Pages to the Worker; the prod app findable by search engines | done |
| [M104 — Sync between devices](milestones/M104-sync.md) | The songs and setlists are the same on all of the musician's devices, through their own Google Drive and a *Sync now* button (no own domain needed for phase 1) | done |
| [M105 — Keyboard and foot pedal on stage](milestones/M105-keyboard-and-pedal.md) | A foot pedal that sends keys runs a gig: next and previous song, back to the setlist, the choice of a song with the arrows and its start with one key, and Follow in a live room | done |

### Phase 2 — Friends

| Milestone | Goal | Status |
|---|---|---|
| [M201 — Polish the user interface](milestones/M201-polish-ui.md) | The main screens (Songs, Song view, Setlists) polished one by one from prototypes, play mode in a short landscape window, an accent colour setting and the app icon, so the app looks and feels more professional; first in phase 2, so later milestones build on it | done |
| [M202 — Import testing with real song files](milestones/M202-import-testing.md) | Real ChordPro and plain-text songs from the web (never committed, or only anonymised) are run through the import and the paste path; the problems found are fixed or reported clearly; second in phase 2, before the starter content | done |
| [M203 — Song tags](milestones/M203-tags.md) | Short tags on songs (for example folk, Christmas), a filter by a tag in the song list and in the search; the tags travel in files, backups and sync | done |
| [M204 — Tech debt cleanup](milestones/M204-tech-debt.md) | Pay back the debt found by the M203 architecture review (the tag code) and the debts that grew, before the content milestones; no change of behavior | done |
| [M210 — Sample content](milestones/M210-sample-content.md) | The sample songs grow from 7 to 11 (6 English, 3 Slovak, 2 Czech; no copyright limits) and the sample setlist becomes two, so a friend finds songs in their language at the first start | done |
| [M211 — User guide](milestones/M211-user-guide.md) | A guide inside the app (English first, ready for Slovak and Czech in M311), available offline and released with the app | done |
| [M212 — Landing page](milestones/M212-landing-page.md) | A marketing page for Setlist on the Halite Studios website (its own public repository `halite-studios`, a Cloudflare Worker, today at `halitestudios.dev`), with the buttons *Open the app* and *Guide* | done |
| [M213 — Terms of use and privacy](milestones/M213-terms-and-privacy.md) | One short page *Terms and privacy* in English (Slovak and Czech in M311), linked from the app and the landing page, before the app goes public: no warranty and no liability (to the extent the law allows), the user's songs are their responsibility, the data stays on the device | done |
| [M214 — Google sign-in in Production](milestones/M214-google-production.md) | The Google project of sync moves from *Testing* to *In production* (without brand verification, which needs the own domain), so friends connect Google Drive without a test-user list or a weekly new consent | done |

### Phase 3 — Facebook group

Prod is on the own domain, `playsetlist.halitestudios.dev`, since [M314](milestones/M314-own-domain.md). More cloud providers for sync come only if people ask.

| Milestone | Goal | Status |
|---|---|---|
| [M300 — Live room](milestones/M300-live-room.md) | A band shares a setlist through a temporary room with a PIN, without accounts, the leader approves who joins, and the followers move along when the leader switches songs; rooms only for bands invited by the CEO (band access keys); a small server of ours on Durable Objects | done |
| [M310 — The app in Slovak and Czech](milestones/M310-slovak-and-czech.md) | The whole app in Slovak and Czech (English stays the source and the fallback); a *Language* choice in Settings; all texts first moved into one place; done last, before the app is shared with people | done |
| [M311 — Guide and landing page in Slovak and Czech](milestones/M311-guide-and-landing-translations.md) | The guide, the landing page and the terms and privacy page (M213) translated into Slovak and Czech, with a language switch; done last, before the app is shared with people | done |
| [M312 — Setlist in German](milestones/M312-german.md) | The app, the guide, *Terms and privacy* and the landing page in German, by the recipe of M310 and M311; `ß` in the search and German names of song parts in chord lines | done |
| [M313 — Usage statistics](milestones/M313-usage-statistics.md) | The CEO sees how much the app is opened, from which countries and on which devices, and where the visitors of the landing page come from; free, without cookies; before the app is shared in the Facebook group | done |
| [M314 — Own domain](milestones/M314-own-domain.md) | The app, the landing page and the contact e-mail on the own domain `halitestudios.dev`, before people install the app | in-progress |

### Phase 4 — Future

No milestones yet.

Statuses: `not started` · `in-progress` · `done`.

Small changes between and alongside milestones: [improvements.md](improvements.md).
