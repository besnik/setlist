# M102 — Tech debt cleanup

- **Status:** in progress — T-126 and T-127 merged, T-128 in review.
- **Spec:** [songs.md — Simpler leave](../../product/specs/songs.md#manage-songs-m005) (*Unsaved changes*); the other tasks change no behavior.
- **Debt list:** [tech-debt.md](../tech-debt.md).
- **ADR:** none: no new dependency and no new layer (the function length rule is one more rule of the check).

## Goal

Pay back the debt that carries the most risk (the *Leave guard*), look at the others, and stop functions from growing too long, so the code the next features build on stays simple and its tests stable.

## Outline

Agreed in chat (CEO, 2026-12-09):

- **Leave guard** (`ui/router.js`): Back and a typed address with unsaved changes are caught by putting the history entry back, with a retry on a timer. It is the hardest timing code of the app, about 70 lines of the router and half of the e2e tests of the forms. The simpler design: ask only on Cancel, Escape and closing the tab; Back leaves the form, and a draft kept in memory is offered when the form is opened again. It replaces a finished, tested mechanism and changes what the user sees, so it needs a spec and the CEO's decision.
- **Outdated storage** (`data/database.js`, `ui/router.js`): after the notice *The app was updated.*, opening another screen fails and the old screen stays. The unexpected-error message of M101 (T-121 in M101) and its rule that the update notice wins may close most of it, so this milestone starts by checking what is left.
- **The other rows** of [tech-debt.md](../tech-debt.md) are read at the start of the milestone; each is picked (with a reason) or left in the list.
- **Function length** (CEO, 2026-12-12): long functions are hard to maintain and hide duplicated code; check how long the functions are and split the ones that are too long.

## Debt review (GM, 2026-12-12)

Every row of [tech-debt.md](../tech-debt.md) read at the start of the milestone:

| Debt | Result |
|---|---|
| Leave guard | **picked** — T-126 |
| Outdated storage | **closed, no task** (recommended): since M101 the update notice wins over the error message and moves the screen down; the spec already says that after an update only Reload works ([app-shell.md](../../product/specs/app-shell.md#unexpected-errors-m101)). What is left — a tap on another screen does nothing while the notice asks to reload — is what the notice says. The row is removed in this PR |
| New song form (`ui/song-start.js`) | **picked, as part of T-128**: `startSongStart` is the longest function of the app (181 lines). T-128 split it (136 lines: the drawing into the form left it); the row stays in tech-debt.md for the module as a whole and its CSS, with its own trigger |
| Check rule 5, search of `ł`, screen lock release, section mark of a wrapped word, swipe while zoomed, play mode history, import `cancel`, song part panels, copy buttons | **stay**: each waits for its own trigger (a real song, a user, a third copy) and none has shown up |

## Function length (GM, 2026-12-12)

Measured over `app/src` and `tools` (a function's lines include the functions inside it): **no function has 300 lines or more**; the longest are `startSongStart` in `ui/song-start.js` (181), `createSetlistEditScreen` in `ui/screens/setlist-edit-screen.js` (178), `startRouter` in `ui/router.js` (152, about 100 after T-126), `createSongFormScreen` (131), `planImport` in `domain/import-plan.js` (117) and `createPlayScreen` (102). The long ones are screen factories whose inner functions are the screen's actions. Tests are left out: an e2e test is one flow by rule and may be long.

So instead of a one-off look, a rule of `npm run check` keeps every function under a limit from now on, and the few above it are split by their jobs.

## Questions

- Exceptions to the limit (CEO, 2026-12-12): allowed with a marker comment and a reason; the GM decides whether a case is a real exception (T-128).
- The limit of the function length rule: **200 lines** (CEO, 2026-12-12; recommended was 150) — it catches the real outliers today (two functions to split after T-126) without splitting screen factories that read well; 100 would split about seven functions, most of them only to meet the number; 300 (the CEO's first idea) catches nothing yet.
- *Simpler leave*: one draft in the app, memory only — as the spec's rules recommended (T-126, 2026-12-12).
- Is the current *Leave guard* still stable? No flaky test or bug of it since it was written (checked in the improvements and the log, 2026-12-12); it is replaced because it is the hardest code to change, as agreed in the outline.

## Key decisions

- Big mode: the spec is one PR, each task another (GM, 2026-12-12).
- T-126 starts with a clickable prototype of 2–3 variants of how the form shows a draft, in the task's session ([new-feature](../../../.claude/skills/new-feature/SKILL.md) 3a).
- T-128 comes after T-126, so the router is measured after its timer code is gone.
- T-126 look (CEO, 2026-12-12, from a prototype of three variants — a notice box, marked fields, a question on opening): the form asks when it opens with a draft, *Unsaved changes* with Discard and Continue editing; Continue editing is the accent button, last on the right, and the safe choice. The dialog component gets `safeLast` for it.
- T-126: `startRouter` went from 152 to about 60 lines (`router.js` 258 → 131).
- T-126 QA: `createSongFormScreen` grew with the draft (now among the longest functions): T-128 measures it again and splits it if it is above the limit.
- T-128 limit: **200 lines** (CEO, 2026-12-12, in review of the PR: 150 is borderline — the split screen factories stayed only 8–9 lines under it). The three splits stay: they serve the code, not only the number. The count needs no parser: a small scanner in `tools/check.js` blanks out comments, strings, template text and regular expressions and pairs the braces; it reads every `.js` file of the repository with balanced braces.
- T-128 splits (GM), each by its jobs, no marker needed: `startSongStart` 181 → 136 (drawing into the form: `writeFields`, `drawBlock`, `markField`), `createSetlistEditScreen` 178 → 141 (`renameAction`), `createSongFormScreen` 177 → 142 (`unsavedChanges`: the Cancel question, the browser's question and the draft on leaving; Save and Delete share one `write` instead of two copies of the same try/catch; `importedAt`).

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-126 | Simpler leave: Back, a typed address or a link leave the song form without a question and keep its changes as a draft in memory; the same form opened again shows the draft and offers to throw it away; Cancel and Escape still ask. Remove the router's put-back and retry code (`ui/router.js`, ~70 lines), add the draft module (e.g. `ui/song-draft.js`), update `ARCHITECTURE.md`; in `unsaved-changes.spec.js` the Back-question, late-close and quick-Backs tests go and one draft flow test comes — prototype first (2–3 variants) | hard — refactoring of the router (a shared contract) and an open UX choice | [Leaving by Back: a draft](../../product/specs/songs.md#manage-songs-m005) | in-progress | [#203](https://github.com/besnik/setlist/pull/203) |
| T-127 | Fold two e2e tests of M101 into their flow's test: *the screen shows the address, the links and the note* into the About flow (`about.spec.js`) and *Print song closes the menu and opens the print dialog* into the print test (`print-song.spec.js`), so M101's 10 e2e tests become 8. Tests only (commit type `test`) | standard — tests only, two files | [About and feedback](../../product/specs/settings.md#about-and-feedback-m101), [Print a song](../../product/specs/songs.md#print-a-song-m101) | in-progress | [#204](https://github.com/besnik/setlist/pull/204) |
| T-128 | Function length: a new rule of `npm run check` (`tools/check.js`, unit tests in `tests/tools/`) — no function in `app/src` or `tools` is longer than the approved limit (recommended 150 lines, the function's inner functions included); the message names the file, the function and its length. **Exceptions** (CEO, 2026-12-12): a function that is longer for a good reason (one job that reads better in one piece, e.g. a table of cases) is marked by a comment on the line above it, `// check: long function — <reason>`; the rule accepts it only with a reason. The GM (or the Engineering lead) decides whether a case is a real exception, and every new marker is named in its PR, so the CEO sees it; splitting stays the default. Without a new dependency: if a reliable count needs a JavaScript parser, stop and ask (a dependency is a CEO decision). Split the functions above the limit by their jobs, behavior unchanged — today `startSongStart` (`ui/song-start.js`, which also pays the *New song form* row of tech-debt.md) and `createSetlistEditScreen` (`ui/screens/setlist-edit-screen.js`). The rule goes into `ARCHITECTURE.md` with the other check rules. After T-126 | hard — a new check rule and a refactoring of two modules | none (no behavior change); [ARCHITECTURE.md](../../../ARCHITECTURE.md) | in-progress | [#205](https://github.com/besnik/setlist/pull/205) |
