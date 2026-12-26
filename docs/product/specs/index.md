# Product specs

The **source of truth for what Setlist does.** One file per functional area, describing current and planned behavior.

- Specs describe behavior from the user's point of view, not implementation.
- Every PR that changes app behavior updates the matching spec.
- Tasks in [docs/plan/](../../plan/) link to the spec sections they implement.
- New spec: copy [_template.md](_template.md).
- *Notes for Design / Engineering*, exact UX values and self-checks are working notes for the milestone being built. When it closes, they are compacted (`close-milestone` skill): the behavior rules stay; what the code, the tests and `ARCHITECTURE.md` now hold is removed.

## Specs

| Spec | Area | Status |
|---|---|---|
| [app-shell.md](app-shell.md) | Start, address, language, theme, screen sizes, navigation | approved |
| [install-offline.md](install-offline.md) | Install as an app, offline use, updates | approved |
| [songs.md](songs.md) | Song list, search, song view (transpose, video), song format, chord notation, managing songs, bringing songs in (autofill, Paste from clipboard, AI prompt), song tags | draft |
| [setlists.md](setlists.md) | Navigation, setlists, choosing songs (with a tag filter, M203), sample setlist | draft |
| [play-mode.md](play-mode.md) | Playing a setlist song by song; full screen | approved |
| [keyboard-and-pedal.md](keyboard-and-pedal.md) | Which key does what on which screen; playing a gig with a foot pedal (M105) | approved |
| [import-export.md](import-export.md) | More menu, backup, export and import of songs and setlists | draft |
| [environments.md](environments.md) | Previews and prod: addresses, previews, publishing, search engines, the marks of a preview | approved |
| [live-room.md](live-room.md) | Live room of a band (M300): Band tab, band access key, start and join a room, letting people in, following in play mode, guest setlist, lifetime, limits, privacy | approved |
| [sync.md](sync.md) | Sync between devices through the user's own cloud: connect, Sync now, merge, conflicts, disconnect | draft |
| [user-guide.md](user-guide.md) | The user guide inside the app: address, offline, look, chapters, languages, search engines (M211) | approved |
| [landing-page.md](landing-page.md) | The Setlist landing page on the Halite Studios site: sections, copy, screenshots, look, languages, stages of publication (M212) | approved |
| [terms-and-privacy.md](terms-and-privacy.md) | One page *Terms and privacy* inside the app: address, offline, links, text (M213) | approved |
| [settings.md](settings.md) | Settings screen, chord notation, play mode, theme and accent colour settings, reset data | approved |
| [languages.md](languages.md) | Languages of the app (M310): the Language setting, what is translated, fallback, plurals and dates, vocabulary, checks | approved |
| [usage-statistics.md](usage-statistics.md) | Usage statistics (M313): openings of the app, visits of the landing page, looking at the numbers, privacy text | approved |

Statuses: `draft` (being written) · `approved` (CEO agreed) · `implemented` (matches the app).
