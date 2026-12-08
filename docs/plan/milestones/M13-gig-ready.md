# M13 — Gig-ready

- **Status:** not started — outline agreed in chat with the CEO (2026-12-08); spec and tasks wait for the CEO's approval (merging the spec PR). More tasks will be added by the CEO.
- **Spec:** [app-shell.md — Unexpected errors](../../product/specs/app-shell.md#unexpected-errors-m13) and [import-export.md — Backup reminder](../../product/specs/import-export.md#backup-reminder-m13). No ADR: no new dependency and no new layer; [ADR P-0007](../../product/decisions/P-0007-error-handling-and-logging.md) said that showing errors to the user needs its own spec, and this is it.

## Goal

The app can be trusted on a gig and at home: when something unexpected breaks, the musician is told instead of left with a silent screen, and the songbook does not sit for months without a backup.

## Try it

*(filled in when the tasks are done)*

## Scope

- **Unexpected errors:** a message on screen when an error nothing caught happens (today it is only logged, ADR P-0007).
- **Backup reminder:** a reminder when the songs changed and the last backup is 30 days old or older.
- More tasks of the CEO (the inbox idea *Play mode in a short landscape window* and the app version on the Settings screen are candidates).
- Not in scope: sending logs anywhere, automatic or cloud backup, sync ([inbox](../inbox.md)).

## Key decisions

- Big mode (CEO, 2026-12-08): the spec is one PR, each task another.
- **Both tasks start with a clickable prototype of 2–3 variants** in the session of the task (CEO, 2026-12-08); the spec leaves the look open and names the candidate variants. The chosen look goes into the spec's UX section in the task's PR.
- The backup reminder shows when the data changed since the last backup **and** the last backup is 30 days old or older (CEO, 2026-12-08).

## Tasks

One PR each. Statuses: `proposed` until the CEO approves the spec PR.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-120 | Message on screen when an unexpected error happens: a notice bar (shared with the update notice), shown once, with a button to reload; the log stays as it is. A clickable prototype of 2–3 variants first | standard — one new small module on the existing notice bar and the existing error boundary; the look is chosen in the prototype | [Unexpected errors](../../product/specs/app-shell.md#unexpected-errors-m13) | proposed | — |
| T-121 | Backup reminder: remember when the backup was last sent and when the data first changed after it (a device preference, set by the repositories' writes), a pure rule `domain/backup-reminder.js` (30 days, data changed) and the reminder on the Songs screen or in its More menu. A clickable prototype of 2–3 variants first | hard — a shared contract (every write of songs and setlists marks the change), a new stored preference, an open design choice (where it shows) | [Backup reminder](../../product/specs/import-export.md#backup-reminder-m13) | proposed | — |
