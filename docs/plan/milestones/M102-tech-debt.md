# M102 — Tech debt cleanup

- **Status:** not started — only the outline is written (CEO, 2026-12-09). The spec and the tasks are made when the milestone starts.
- **Spec:** none yet; the *Leave guard* change would change what Back does in a form and needs a spec section.
- **Debt list:** [tech-debt.md](../tech-debt.md).

## Goal

Pay back the two debts that carry the most risk, and look at the others, so the code the next features build on stays simple and its tests stable.

## Outline

Agreed in chat (CEO, 2026-12-09):

- **Leave guard** (`ui/router.js`): Back and a typed address with unsaved changes are caught by putting the history entry back, with a retry on a timer. It is the hardest timing code of the app, about 70 lines of the router and half of the e2e tests of the forms. The simpler design: ask only on Cancel, Escape and closing the tab; Back leaves the form, and a draft kept in memory is offered when the form is opened again. It replaces a finished, tested mechanism and changes what the user sees, so it needs a spec and the CEO's decision.
- **Outdated storage** (`data/database.js`, `ui/router.js`): after the notice *The app was updated.*, opening another screen fails and the old screen stays. The unexpected-error message of M101 (T-121 in M101) and its rule that the update notice wins may close most of it, so this milestone starts by checking what is left.
- **The other rows** of [tech-debt.md](../tech-debt.md) are read at the start of the milestone; each is picked (with a reason) or left in the list.

## Questions

- After M101, is *Outdated storage* still a problem, and what is left of it? (The M101 architecture review: still open — the router awaits a screen's load without a catch; the error message no longer shows over the update notice.)
- Is the draft of the simpler *Leave guard* acceptable for the user (a form that comes back with its text), and where does it live (memory only, or the device's storage)?
- Is the current mechanism still stable on current browsers, or has a flaky test or a bug shown up since the debt was written (the condition the debt itself names for replacing it)?

## Likely tasks (not tasks yet)

1. A look at the debt list after M101: what is closed, what is still open.
2. *Outdated storage*: a message when a screen cannot load its data, if M101 left it open.
3. *Leave guard*: the spec, then the simpler mechanism and the removal of the router's timer code and the e2e tests that it made unnecessary.
4. Cleanup proposed by the M101 architecture review (standard — tests only, no app change): fold two e2e tests of M101 into their flow's test — *the screen shows the address, the links and the note* into the About flow (`about.spec.js`; the mailto and the view are unit-tested) and *Print song closes the menu and opens the print dialog* into the print test (`print-song.spec.js`), so M101's 10 new e2e tests become 8.

## Tasks

None yet. IDs are given when the CEO approves the spec.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
