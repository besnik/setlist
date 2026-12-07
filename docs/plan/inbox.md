# Idea inbox

Raw ideas go here — one line each, no filtering. The GM or Product lead turns them into tasks.

- Skill `implement-task` — approved task → branch → build → the check command and tests → QA review → PR (with the first code).
- Skill `cleanup` — a step-by-step procedure for the milestone-end [architecture review](../harness/operating-model.md#reviews): find deviations from golden principles, spaghetti code and tech debt, open small cleanup PRs. Write it after the first milestone-end review shows what it needs.
- Quality grades per area — later.
- Bluetooth page-turner pedals in play mode (they send PageUp / PageDown or arrow keys); test with a real pedal.
- Slovak UI translation (texts are kept in one place from M1, but no translation system yet).
- Linter and formatter for the code (a new development dependency — CEO decision).
- User guide screenshots generated automatically by Playwright, so they stay current.
- Signpost page at the root of the website (links to the app and the guide).
- Fuzzy search: tolerate typos and approximate matches (e.g. Levenshtein distance), on top of the accent-insensitive search from M1.
- Own domain for the app before the first public release, e.g. a free subdomain on Netlify or Vercel (`setlist.vercel.app`) or a custom domain — gives Setlist its own origin instead of sharing `besnik.github.io` (see ADR P-0005). Decide before the public release: moving later means users move their data with the backup and reinstall the app.
- Choice of the accent color in the app's Settings (not everyone likes orange). Colors are already CSS custom properties in `app/styles/tokens.css`, so a setting only overrides `--color-accent` and its related tokens; the app icon stays fixed (it cannot change per user).
- Theme setting in the app's Settings: Light, Dark, Automatic (follows the system; the default). Today the app always follows the system.
- App version on the Settings screen (today it is at the bottom of the Songs screen, install-offline.md), or a small About section there.
- Sync of songs and setlists between the CEO's own devices (laptop, tablet, phone), at first just for the CEO. The app has no backend today (ADR P-0004, app-shell.md out of scope). Steps from simple to complex: the M8 backup file moved by hand; a backup file in the user's own cloud folder (OneDrive, Google Drive); real sync through a cloud storage API or our own server (accounts, conflicts, privacy — a CEO decision and an ADR).
- Song categories or tags (e.g. folk, Christmas, Slovak & Czech), also for search and filtering of the song list. Decide whether one category or several tags per song; fits after *Manage songs* (M5).
- Tabs (guitar tablature) as song content, shown in a monospaced font: a new format tag, or tab blocks inside a ChordPro song (`{start_of_tab}` … `{end_of_tab}`, today kept in the text but not shown).
- Print a song (e.g. a *Print* action in the song view): the song on paper with its chords and lyrics. Probably a better print layout (print stylesheet) is enough, and hiding the UI elements (buttons, navigation) in print — the design is already clean. Still to analyze: what is printed (chords or not, font size, page breaks), and whether it needs a spec.
- A message on screen when the app hits an unexpected error (today it is only logged to the console, ADR P-0007) — e.g. "Something went wrong, reload the app"; needs a spec. Optionally a way to copy the log for a bug report (nothing is sent anywhere).
- Play mode in a short landscape window (a phone on its side): hide the top bar and the play bar there, so more lines of the song fit (today about 2–3 lines show on the first screen).
- Import: a choice per song in the conflict question (today one choice for all conflicts of an import; M8, CEO 2026-11-30).
- Export and import of `.cho` and `.txt` song files for other apps: a song as ChordPro (`{title}`, `{artist}`, `{key}` lines, then the text) or plain text (the spec draft T-077, rejected for the MVP, CEO 2026-11-30).
- A reminder to back up (e.g. "Last backup: 40 days ago" in the More menu); M8 has no reminder.
- Move the *Closed* table of `docs/plan/improvements.md` into its own archive file (e.g. `improvements-archive.md`) once it has about 40 rows, so agents reading the open tasks do not read the whole history (CEO 2026-12-01).
- User guide (was M9, moved to the inbox by the CEO, 2026-12-02) — a simple, minimal, text-first guide at `/setlist/guide/`, linked from the root of the website; not before the public release, no milestone, spec or tasks yet.
- Private importer of songs (CEO 2026-12-02): a separate private repository, not part of the public app. First an analysis of 3–4 Slovak and Czech chord websites by: `robots.txt` and terms of use, HTML structure, login and bot protection, quality of the chords. Output is a file in the M8 export format that the app only imports. Single songs chosen by the user, no bulk download. It also covers the former idea of an importer of single songs from public song websites (e.g. supermusic.cz): check copyright and terms of use first, no bulk download, keep the website's name as the song's source and store no link (ADR P-0008). This work lives in the private repository, not in the app (golden principle *The app shows and plays*); the app only reads its output.
- Starter pack of songs (CEO 2026-12-02): free content (folk songs, carols, the CEO's own songs) so the app is not empty at first launch. To analyze: sources, licenses, and how it is delivered (an import file, or part of the app).
- Content strategy for the next stages (CEO 2026-12-02): how people get songs in stage 2 (friends) and stage 3 (SK/CZ community), and the legal limits of distributing song texts. Main question: what may the public app and the community do without breaking copyright.
- Stages of publication and marketing (CEO 2026-12-02): 1 = the CEO, 2 = friends, 3 = SK/CZ community (Facebook and similar), 4 = international community. For each stage an entry condition (e.g. "used at 2–3 gigs without data loss") and the needed preparation (domain — see the own domain line above, README, landing page, guide, feedback channel, one social channel). Social networks later, and only one channel at first.
- ARCHITECTURE.md routing and closing-rule bullets grow with every screen (QA, T-087): consider a table of screens with their address and closing rule.
- Flaky WebKit e2e tests in CI (seen 2026-12-06 and 2026-12-07, each passed on a re-run): `transpose.spec.js` "quick taps are all saved" (a `dblclick` on the iPhone emulation; also against the golden principle *No timing edge cases*), `video-block.spec.js`, `columns.spec.js`, `setlists.spec.js` "a damaged setlist…". Judge each by the golden principle on flaky tests (fix, or disable with a tech-debt line).
