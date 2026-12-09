# Roadmap

The **MVP** is milestones M1–M8: the first version the owner can really use at home and on a gig. Each milestone delivers one feature the CEO can try before the next one starts. Specs and tasks are written for the next milestone only (golden principle *Functionality first*).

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
| [M13 — Gig-ready](milestones/M13-gig-ready.md) | The app tells the musician when something unexpected breaks, and reminds to back up the songbook | not started |
| [M14 — Tech debt cleanup](milestones/M14-tech-debt.md) | Replace the *Leave guard* timer code of the router with a simpler design; look at *Outdated storage* after M13 and at the other debts | not started |
| [M15 — Deploy and environments](milestones/M15-deploy-and-environments.md) | A test app and a prod app, each on its own address, published from this repository through Cloudflare Pages; the test app is visibly marked; the own domain comes before the public stage | not started |
| [M16 — User guide](milestones/M16-user-guide.md) | A guide inside the app (Slovak and English), available offline and released with the app | not started |
| [M17 — Landing page](milestones/M17-landing-page.md) | A marketing page in its own repository, with the buttons *Open the app* and *Guide* | not started |
| [M18 — Terms of use and privacy](milestones/M18-terms-and-privacy.md) | Short terms of use and a privacy notice in Slovak and English, linked from the landing page and the app, before the app goes public; the user is responsible for the content, no liability for a gig where the app fails (to the extent the law allows) | not started |
| [M19 — Live room](milestones/M19-live-room.md) | A band shares a setlist through a temporary room with a code, without accounts, and the followers move along when the leader switches songs; needs a small server of ours | not started |
| [M20 — Sync between devices](milestones/M20-sync.md) | The songs and setlists are the same on all of the musician's devices, through their own Google Drive and a *Sync now* button; far ahead, needs the app's own domain | not started |
| [M30 — The app in Slovak and Czech](milestones/M30-slovak-and-czech.md) | The whole app in Slovak and Czech (English stays the default); a *Language* choice in Settings; all texts first moved into one place; done last, before the app is shared with people | not started |
| [M31 — Guide and landing page in Slovak and Czech](milestones/M31-guide-and-landing-translations.md) | The guide and the landing page translated into Slovak and Czech, with a language switch; done last, before the app is shared with people | not started |

Statuses: `not started` · `in-progress` · `done`.

Small changes between and alongside milestones: [improvements.md](improvements.md).
