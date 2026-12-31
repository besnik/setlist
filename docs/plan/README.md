# Planning

What we are doing now and next. *What the app does* lives in [product specs](../product/specs/); this folder tracks the work.

| File / folder | Purpose |
|---|---|
| [roadmap.md](roadmap.md) | Overview of milestones and their status |
| [milestones/](milestones/) | One file per milestone: goal, scope and its **task table** |
| [improvements.md](improvements.md) | Task tables for small changes that belong to no milestone: open tasks on top, recently closed ones (`done`, `rejected`) below, older ones in [improvements-archive.md](improvements-archive.md); never closed |
| [inbox.md](inbox.md) | Raw ideas, not yet turned into tasks |
| [tech-debt.md](tech-debt.md) | Known shortcuts and issues to clean up later |
| [costs/](costs/) | Tokens and time spent by leads, per feature and step |
| `plans/` | Execution plans for bigger tasks — created when the first one is needed |

## Which path

Every request from the CEO is routed before any work starts (table in `AGENTS.md`). The GM names the path in one line in its first reply and goes on; the CEO may redirect. Only the skill's own stops (🛑) wait for the CEO.

- **Bug or change?** A bug: the app does not do what its spec says, or is plainly broken → `fix-bug`. A change: the spec is silent or the CEO wants it different → `new-feature`. A bug in the code of an open PR is fixed in that PR.
- **Improvement or milestone?** The test is the **goal** of a milestone, not whether one is in progress: a change that serves the goal of the open or the next milestone becomes a task there; a small, independent change goes into [improvements.md](improvements.md), also while a milestone is open. Too big for improvements (a new screen, several tasks, a new data structure, an open design question) → a milestone (the next one, or a new one); the GM proposes, the CEO decides.
- **Not app behavior:** a harness or docs change is recorded by its PR (`update-harness`); a refactoring or other technical debt goes into [tech-debt.md](tech-debt.md) and becomes a cleanup task at a milestone close; an idea for later goes into [inbox.md](inbox.md).
- **Always tracked:** whatever the path, code that changes app behavior has a task row (`T-NNN`) and its spec is updated in the same PR — also for a clear instruction carried out right away.

## Tasks

A task is one row in a milestone's task table, or in [improvements.md](improvements.md):

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-042 | Reorder songs in a setlist | standard — extends the setlist view | `setlists.md#reorder` *(example)* | approved | — |

- **Difficulty** is `hard` or `standard` with a few words why ([task difficulty](../harness/operating-model.md#task-difficulty)); it picks the model for the session that builds the task. Tables written before this column was added have none.

- IDs are global and sequential: `T-001`, `T-002`, … Use them in branch names, commits and PRs.
- Acceptance criteria come from the linked spec section (plus anything written in the task row or plan).
- **Bigger tasks** (several PRs, open design questions) get an execution plan `plans/T-NNN-short-name.md` with steps, progress and a decision log. Small tasks need nothing more than the row.

## Task lifecycle

```
proposed ──► approved ──► in-progress ──► done
    │
    └──► rejected
```

| Status | Meaning | Who sets it |
|---|---|---|
| `proposed` | Written, waiting for CEO review | GM / leads |
| `approved` | CEO agreed — ready to be worked on | **CEO only** |
| `in-progress` | Being worked on in a branch | GM |
| `done` | Merged to `main` | GM (in the PR) |
| `rejected` | Not going to happen | **CEO only** |

**Only `approved` tasks may be worked on.** The CEO approves in chat or by merging a PR that changes the status. An explicit instruction from the CEO in chat counts as approval — the GM records the task row in the same PR.

## Milestones

- **ID: `M` and three digits** — the **first digit is the phase**, the **second and third digits are the order inside the phase**: `M101` is the first milestone of phase 1, `M202` the second of phase 2. File name `M<ID>-short-name.md`. The phases are defined in [roadmap.md](roadmap.md#phases): 0 = done before the phases (the MVP and its follow-ups, `M000`–`M012`), 1 = the CEO's own use, 2 = friends, 3 = the Facebook group, 4 = future.
  - **A new milestone:** choose its phase first, then take the next free number there. Leave gaps when order is not settled, so a milestone can be added between two others. The ID is the name: it is never reused, and when a milestone moves to another phase it gets a new ID there — the roadmap keeps a one-line mapping old → new.
  - **References** use the ID (`M101`), never "the next milestone" — the order is in the roadmap, not in the number alone.
- Every task belongs to exactly one milestone, or to [improvements.md](improvements.md): a small change that fits no milestone's goal (UX polish, a bug fix, a small change of behavior). Every bug found in merged code goes there (`fix-bug` skill), whichever milestone is open. A bigger change goes into a milestone's scope.
- A milestone becomes `done` only through the `close-milestone` skill: its [architecture review](../harness/operating-model.md#reviews) of the whole codebase, final statuses, open tasks moved into the next milestone, and its planning notes compacted. A done milestone holds only `done` and `rejected` tasks; the project's check command enforces it, and that the statuses in the roadmap, the ADR index and the spec index match their files.
