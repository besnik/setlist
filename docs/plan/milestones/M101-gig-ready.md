# M101 — Gig-ready

- **Status:** done — outline agreed in chat with the CEO (2026-12-08); spec and tasks approved with the spec PR [#190](https://github.com/besnik/setlist/pull/190) (2026-12-09); T-121–T-125 done (2026-12-11).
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

- **Theme:** ⋯ → Settings… → *Theme*: choose Light or Dark — the whole app changes at once and starts in that color next time, whatever the system says; *Automatic* follows the system again.
- **Print:** open a song, ⋯ → **Print song**: the print preview shows only the song, black on white, in two columns at 10 pt.
- **About:** ⋯ → **About Setlist** on the Songs or the Setlists screen: the card with the version, *Help and feedback* with the address (a mailto link with the version and the browser filled in) and *Copy address*, and the *Source code* link.
- **Backup reminder:** change a song, then wait 30 days without a backup (or set the device's clock forward): a card on the Songs screen says how long ago the last backup was, with *Not now* (7 days) and *Back up*.
- **Unexpected error:** shows only on a bug — a dialog "Something went wrong" with Close and Reload, once per start.

## Scope

- **Unexpected errors:** a message on screen when an error nothing caught happens.
- **Backup reminder:** a reminder when the songs changed and the last backup is 30 days old or older.
- **Theme:** Automatic, Light or Dark in the Settings screen.
- **Print a song:** a *Print song* item in the Song view's More menu and a print layout.
- **About and feedback:** an About screen and a simple way to write to the author by e-mail, for a musician who does not know GitHub.
- Not in scope: sending logs anywhere, automatic or cloud backup, sync ([inbox](../inbox.md)).

## Key decisions

- Big mode (CEO, 2026-12-08): the spec is one PR, each task another. The theme (T-123), printing (T-124) and About and feedback (T-125) were added by the CEO in chat (2026-12-08); About and feedback is one task, not two.
- **T-121, T-122, T-124 and T-125 started with a clickable prototype of 2–3 variants** in the session of the task (CEO, 2026-12-08); the theme had none — one more radio choice has no real variants (GM, 2026-12-08). The chosen looks (CEO, 2026-12-11) are in the specs' UX sections.
- **Release blocker:** the placeholder contact address (`feedback@example.com`, T-125) is replaced before the first release to friends (CEO, 2026-12-08); an open question of [settings.md](../../product/specs/settings.md#open-questions).
- The contact is an e-mail address, not GitHub (CEO, 2026-12-08); one address, one feedback block (CEO, 2026-12-11).
- The backup reminder: data changed **and** the last backup 30 days old or older (CEO, 2026-12-08); *Not now* puts it off for a fixed 7 days (CEO, 2026-12-11).
- About Setlist is an item of the More menus, not a row of the Settings screen (CEO, 2026-12-11).
- The print does not follow the columns of the screen (CEO, 2026-12-11).

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-121 | Unexpected errors: a dialog with Close and Reload, once per start; the update notice wins and now moves the page down instead of covering its buttons (found in the prototype). One e2e flow; the update notice's checks went into its existing tests | standard | [Unexpected errors](../../product/specs/app-shell.md#unexpected-errors-m101) | done | [#195](https://github.com/besnik/setlist/pull/195) |
| T-122 | Backup reminder: a card on the Songs screen with *Not now* and *Back up*; one place in `data/database.js` marks every saved write as a change; the rule is a pure module, unit-tested at the 30-day and 7-day edges | hard | [Backup reminder](../../product/specs/import-export.md#backup-reminder-m101) | done | [#197](https://github.com/besnik/setlist/pull/197) |
| T-123 | Theme setting Automatic / Light / Dark: a `data-theme` choice that wins over the system, the first picture already in the chosen colors through a start script (the CSP forbids inline scripts), the browser's bar follows. An e2e test reads the colors before the app's own code runs | hard | [Theme](../../product/specs/settings.md#theme-m101) | done | [#198](https://github.com/besnik/setlist/pull/198) |
| T-124 | Print a song: *Print song* in the Song view's More menu and a print stylesheet in the compact layout chosen in the prototype (10 pt, two columns filled one after the other, black on white). E2e checks the print styles; how sections fall on pages is checked by hand on a print preview | standard | [Print a song](../../product/specs/songs.md#print-a-song-m101) | done | [#199](https://github.com/besnik/setlist/pull/199) |
| T-125 | About and feedback: *About Setlist* in the More menus, the About screen `#/about` in the business card layout (version moved here from the Songs screen, *Help and feedback* with a mailto link and *Copy address*, Links), the mailto built by a unit-tested pure function | hard | [About and feedback](../../product/specs/settings.md#about-and-feedback-m101) | done | [#200](https://github.com/besnik/setlist/pull/200) |

## End-of-milestone architecture check

Engineering lead, 2026-12-11: the structure holds — the new rules are pure domain modules (`theme.js`, `backup-reminder.js`, `feedback-mail.js`), `theme-start.js` sits outside the layers like `sw.js`, and the backup mark is made in one place. `ARCHITECTURE.md` got the missing `domain/theme.js`, `ui/theme.js`, `print.css` and the start-up order of `main.js` in the close PR. Two of M101's 10 e2e tests should be steps of their flow's test: a cleanup proposed in [M102](M102-tech-debt.md). *Outdated storage* and the copy-button duplication stay in [tech-debt.md](../tech-debt.md). To watch: `data/settings-repository.js` (~290 lines, two mechanisms — split it with a third shared record) and `domain/feedback-mail.js`, which also holds the About links (rename it when M103 fills the homepage).
