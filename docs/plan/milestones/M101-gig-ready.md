# M101 — Gig-ready

- **Status:** in progress — outline agreed in chat with the CEO (2026-12-08); spec and tasks approved with the spec PR [#190](https://github.com/besnik/setlist/pull/190) (2026-12-09). More tasks will be added by the CEO.
- **Spec:**
  - [app-shell.md — Unexpected errors](../../product/specs/app-shell.md#unexpected-errors-m101)
  - [import-export.md — Backup reminder](../../product/specs/import-export.md#backup-reminder-m101)
  - [settings.md — Theme](../../product/specs/settings.md#theme-m101)
  - [songs.md — Print a song](../../product/specs/songs.md#print-a-song-m101)
  - [settings.md — About and feedback](../../product/specs/settings.md#about-and-feedback-m101)
- **ADR:** none: no new dependency and no new layer; [ADR P-0007](../../product/decisions/P-0007-error-handling-and-logging.md) said that showing errors to the user needs its own spec, and this is it.

## Goal

The app can be trusted on a gig and at home: when something unexpected breaks, the musician is told instead of left with a silent screen, the songbook does not sit for months without a backup, the colors suit the room (a theme choice), and a song can be put on paper.

## Try it

*(filled in when the tasks are done)*

## Scope

- **Unexpected errors:** a message on screen when an error nothing caught happens (today it is only logged, ADR P-0007).
- **Backup reminder:** a reminder when the songs changed and the last backup is 30 days old or older.
- **Theme:** Automatic, Light or Dark in the Settings screen (the app only follows the system today).
- **Print a song:** a *Print song* item in the Song view's More menu and a print layout.
- **About and feedback:** an About screen (a short text, the version, links to the homepage and the documentation once they exist) and a simple way to write to the author by e-mail, for a musician who does not know GitHub.
- More tasks of the CEO (the inbox idea *Play mode in a short landscape window* is a candidate).
- Not in scope: sending logs anywhere, automatic or cloud backup, sync ([inbox](../inbox.md)).

## Key decisions

- Big mode (CEO, 2026-12-08): the spec is one PR, each task another.
- **T-121, T-122, T-124 and T-125 start with a clickable prototype of 2–3 variants** in the session of the task (CEO, 2026-12-08); the spec leaves the look open and names the candidate variants. The chosen look goes into the spec's UX section in the task's PR.
- Added by the CEO in chat (2026-12-08): the theme choice (T-123) and printing a song (T-124).
- **Release blocker:** the placeholder contact address (T-125) is replaced before the first release to friends.
- Added by the CEO in chat (2026-12-08): About and feedback (T-125). The contact is an e-mail address, not GitHub; the address is a placeholder for now (CEO, 2026-12-08). One task, not two (CEO, 2026-12-08); the version moves from the Songs screen to About.
- The theme choice has **no prototype** (GM, 2026-12-08): it is one more radio choice of the Settings screen, in the same look as Chord notation, so it has no real variants. The print layout has a prototype of 2–3 layouts.
- **T-121 look** (CEO, 2026-12-11, from the prototype): the error message is a dialog (variant C) with Close and Reload; the update notice stays a bar with Reload only (no *Later*: the tab cannot work without a reload), its Reload an accent outline pill, and the page moves down below the bar so it covers no button (found in the prototype).
- **T-124 look** (CEO, 2026-12-11, from the prototype): the compact layout (variant B): 10 pt, two columns filled one after the other, so that as much as possible fits on one A4; chords bold in black; the browser's own header and footer of the print are left to its dialog. The print does not follow the columns of the screen.
- **T-125 look** (CEO, 2026-12-11, from the prototype): the business card layout (variant B): a card with the icon, the name, one line and the version chip, then Help and feedback, Links and a note. Feedback is **one block** — the line "A problem, a question or an idea:", the address as a mailto link and *Copy address* — not three rows (one author, one address). The Links section stays: today it shows *Source code* (GitHub), Homepage and Documentation once those pages exist. **About Setlist is an item of the More menus** after Settings…, not a row of the Settings screen.
- The backup reminder shows when the data changed since the last backup **and** the last backup is 30 days old or older (CEO, 2026-12-08).
- **T-122 look** (CEO, 2026-12-11, from the prototype): the reminder is a card on the Songs screen between the header and the search field (variant B) with *Not now* and *Back up*; *Not now* puts it off for a fixed 7 days (not until the next start, which an installed app makes unpredictable).

## Tasks

One PR each.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-121 | Message on screen when an unexpected error happens: a dialog with Close and Reload (chosen in the prototype), shown once per start; the update notice wins and moves the page down; the log stays as it is. A clickable prototype of 2–3 variants first | standard — one new small module on the existing notice bar and the existing error boundary; the look is chosen in the prototype | [Unexpected errors](../../product/specs/app-shell.md#unexpected-errors-m101) | done | [#195](https://github.com/besnik/setlist/pull/195) |
| T-122 | Backup reminder: remember when the backup was last sent and when the data first changed after it (a device preference, set by the repositories' writes), a pure rule `domain/backup-reminder.js` (30 days, data changed) and the reminder on the Songs screen or in its More menu. A clickable prototype of 2–3 variants first | hard — a shared contract (every write of songs and setlists marks the change), a new stored preference, an open design choice (where it shows) | [Backup reminder](../../product/specs/import-export.md#backup-reminder-m101) | done | [#197](https://github.com/besnik/setlist/pull/197) |
| T-123 | Theme setting (Automatic / Light / Dark) in the Settings screen: a `data-theme` choice (new files: `ui/theme.js` and the small script of the first picture, known to rule 5 of `npm run check`; ARCHITECTURE.md and the design guidelines updated) that wins over the system setting in `tokens.css`, a first picture without a flash, the browser's theme color, and a device preference | hard — the colors of every screen depend on it (a shared contract), the start-up order of the app (no flash under the CSP, which forbids inline scripts) and the theme-color meta | [Theme](../../product/specs/settings.md#theme-m101) | done | [#198](https://github.com/besnik/setlist/pull/198) |
| T-124 | Print a song: a *Print song* item in the Song view's More menu and a print stylesheet (`app/styles/print.css`, loaded by `index.html` and listed in the service worker's files for rule 5 of `npm run check`: black on white, only the song, no chrome, sections not split), in the compact layout chosen in the prototype (10 pt, two columns filled one after the other) | standard — one additive stylesheet and one menu item; the layout is chosen by the CEO in the prototype before any code | [Print a song](../../product/specs/songs.md#print-a-song-m101) | done | [#199](https://github.com/besnik/setlist/pull/199) |
| T-125 | About and feedback: *About Setlist* as the last item of the More menus of the Songs and the Setlists screen, the About screen `#/about` (`ui/screens/about-screen.js`, its view and stylesheet, the address in ARCHITECTURE.md) in the business card layout chosen in the prototype (the icon, the name, one line, the version moved from the Songs screen; Links: the homepage and the documentation shown only when they exist, the source code) and *Help and feedback* (one line, the placeholder address as a mailto link with a prefilled subject, the version and the browser, and *Copy address*) | hard — a new screen and address (routing is a shared contract), the version moves out of the Songs screen, an open design choice | [About and feedback](../../product/specs/settings.md#about-and-feedback-m101) | in-progress | [#200](https://github.com/besnik/setlist/pull/200) |
