# Improvements

Small changes that belong to no milestone: UX polish, bug fixes and small changes of behavior, usually found by the CEO while using the app. This list is never closed and never compacted; it is the light changelog agents read to learn what was changed and why. One row per task is the record, the specs say what is true now, and the PR holds the details.

- **Kind** is `fix` or `change`, and the commit type follows it (`fix:` or `feat:`):
  - `fix` — a bug: the app did not do what its spec says (or was plainly broken). Done with the `fix-bug` skill; the row says what was wrong, why, and how it is fixed. Every bug found in merged code gets a row here, whichever milestone is open; a bug in an open PR is fixed in that PR.
  - `change` — a change of behavior (the spec changes). Planned with the `new-feature` skill in 🟢 small mode: the spec change and the task row are approved in one chat message, then one PR holds the code, the spec and the row set to `done`.
- **Too big for this list** — a new screen, several tasks or an open design question: it goes into the scope of a milestone (the next one, or a new one); the GM proposes, the CEO decides.
- **After** is the last `done` milestone when the row was added: it tells which specs and code the change was made against. The date is in the PR.
- IDs, statuses, difficulty and reviews follow the [task rules](README.md#tasks).
- **Two tables:** [Open](#open) on top holds every task not yet closed (`proposed`, `approved`, `in-progress`), so new ideas are easy to find; [Closed](#closed) below holds the recently closed ones (`done`, `rejected`). A new row goes into Open; in the PR that sets a row to `done` (or when the CEO rejects it) the row moves to Closed. Both tables keep the order of IDs.
- **Archive:** from time to time, when the CEO asks, all rows of *Closed* move to [improvements-archive.md](improvements-archive.md), in the order of IDs, and the table stays here, empty. The GM may propose it once it has about 40 rows. The next free `T-NNN` counts the archive too.

## Open

| ID | Kind | Task | Difficulty | Spec | After | Status | PR |
|---|---|---|---|---|---|---|---|

## Closed

| ID | Kind | Task | Difficulty | Spec | After | Status | PR |
|---|---|---|---|---|---|---|---|
