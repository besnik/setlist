# Roadmap

The **MVP** is milestones M1–M8: the first version the owner can really use at home and on a gig. Each milestone delivers one feature the CEO can try before the next one starts. Specs and tasks are written for the next milestone only (golden principle *Functionality first*).

## Phases

The roadmap is arranged by **phase** — who the app is for at that point (CEO, 2026-12-09). The app is made first for the CEO and offered as a free product later; paid features are a far future and only for what would cost the CEO money to give away.

**Milestone IDs:** `M` and three digits. The **first digit is the phase**, the **last two** order the milestone inside it (`M101` is the first milestone of phase 1; gaps are allowed, so a milestone can be added between two others). The milestones M0–M12 were done before this convention and keep their numbers (the *MVP*: M1–M8).

Renumbered on 2026-12-09 (old names stay in commits, pull requests and the [costs](costs/README.md)): M13 → M101, M14 → M102, M15 → M103, M20 → M104, M16 → M202, M17 → M203, M18 → M204, M30 → M301, M31 → M302, M19 → M303.

| Phase | For | Condition to move on |
|---|---|---|
| **1 — Me** | The CEO's own use: English interface, sync through Google Drive, tech debt paid early | The CEO uses the app on gigs and across their devices |
| **2 — Friends** | A few friends, solo players; English is enough, the app says it is a test version | Friends use it without data loss and without help |
| **3 — Facebook group** | The Slovak and Czech community; Slovak and Czech interface, the own domain, band features when demand shows | — |
| **4 — Future** | Paid features: whatever costs money per user (accounts, lasting bands, attachments, history of changes). No milestones yet; ideas go to the [inbox](inbox.md) | — |

Rule for phase 4: what costs the owner money per user goes to a paid plan; what costs nothing (for example another cloud connector) stays free.

### Phase 0 — MVP and its follow-ups (done)

| Milestone | Goal | Status |
|---|---|---|
| [M0 — Harness](milestones/M0-harness.md) | Rules, roles and knowledge base for agentic development | done |
| [M1 — Foundation and song list](milestones/M1-foundation-song-list.md) | Project skeleton, deployment, design foundation; list and search of sample songs | done |
| [M2 — Install and offline](milestones/M2-install-offline.md) | Installable PWA that works without a network | done |
| [M3 — Song view](milestones/M3-song-view.md) | Read a song full screen with highlighted chords and adjustable font size | done |
| [M4 — Song format](milestones/M4-song-format.md) | Decide and build the song format (ChordPro / plain text, B vs. H) | done |
| [M5 — Manage songs](milestones/M5-manage-songs.md) | Add, edit and delete songs; data saved on the device | done |
| [M6 — Setlists](milestones/M6-setlists.md) | Build and order setlists; bottom navigation | done |
| [M7 — Play mode](milestones/M7-play-mode.md) | Play a setlist song by song, one tap per action | done |
| [M8 — Import and export](milestones/M8-import-export.md) | Share songs and setlists as files; back up and restore all data | done |
| [M9 — Settings and data](milestones/M9-settings-data.md) | The Settings screen; reset the data to the sample songs and setlist | done |
| [M10 — Chord notation](milestones/M10-chord-notation.md) | Show chords as written, international or German (a setting); German spelled names (`Es`, `Fis`) recognized as chords | done |
| [M11 — Bringing songs in](milestones/M11-bringing-songs-in.md) | An easy way to create a new song: an AI prompt, Paste from clipboard and autofill of the New song form; built before M10 | done |
| [M12 — Lean and fast tests](milestones/M12-lean-and-fast-tests.md) | One e2e test per user flow by the e2e test audit (405 → about 105 tests) and a faster CI | done |

### Phase 1 — Me

| Milestone | Goal | Status |
|---|---|---|
| [M101 — Gig-ready](milestones/M101-gig-ready.md) | The app tells the musician when something unexpected breaks, and reminds to back up the songbook | not started |
| [M102 — Tech debt cleanup](milestones/M102-tech-debt.md) | Replace the *Leave guard* timer code of the router with a simpler design; look at *Outdated storage* after M101 and at the other debts | not started |
| [M103 — Deploy and environments](milestones/M103-deploy-and-environments.md) | A test app and a prod app, each on its own address, published from this repository through Cloudflare Pages; the test app is visibly marked; the own domain comes before the public stage | not started |
| [M104 — Sync between devices](milestones/M104-sync.md) | The songs and setlists are the same on all of the musician's devices, through their own Google Drive and a *Sync now* button; far ahead, needs the app's own domain | not started |

### Phase 2 — Friends

| Milestone | Goal | Status |
|---|---|---|
| [M201 — Starter content](milestones/M201-starter-content.md) | Free starter songs so the app is not empty at first launch, a content strategy within copyright, and the analysis of a private importer | not started |
| [M202 — User guide](milestones/M202-user-guide.md) | A guide inside the app (Slovak and English), available offline and released with the app | not started |
| [M203 — Landing page](milestones/M203-landing-page.md) | A marketing page in its own repository, with the buttons *Open the app* and *Guide* | not started |
| [M204 — Terms of use and privacy](milestones/M204-terms-and-privacy.md) | Short terms of use and a privacy notice in Slovak and English, linked from the landing page and the app, before the app goes public; the user is responsible for the content, no liability for a gig where the app fails (to the extent the law allows) | not started |

### Phase 3 — Facebook group

The own domain comes before this phase ([M103](milestones/M103-deploy-and-environments.md)). More cloud providers for sync come only if people ask.

| Milestone | Goal | Status |
|---|---|---|
| [M301 — The app in Slovak and Czech](milestones/M301-slovak-and-czech.md) | The whole app in Slovak and Czech (English stays the default); a *Language* choice in Settings; all texts first moved into one place; done last, before the app is shared with people | not started |
| [M302 — Guide and landing page in Slovak and Czech](milestones/M302-guide-and-landing-translations.md) | The guide and the landing page translated into Slovak and Czech, with a language switch; done last, before the app is shared with people | not started |
| [M303 — Live room](milestones/M303-live-room.md) | A band shares a setlist through a temporary room with a code, without accounts, and the followers move along when the leader switches songs; needs a small server of ours | not started |

### Phase 4 — Future

No milestones yet.

Statuses: `not started` · `in-progress` · `done`.

Small changes between and alongside milestones: [improvements.md](improvements.md).
