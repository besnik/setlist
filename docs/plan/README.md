# Planning

What we are doing now and next. *What the app does* lives in [product specs](../product-specs/); this folder tracks the work.

| File / folder | Purpose |
|---|---|
| [roadmap.md](roadmap.md) | Overview of milestones and their status |
| [milestones/](milestones/) | One file per milestone: goal, scope and its **task table** |
| [improvements.md](improvements.md) | Task table for small changes that belong to no milestone; never closed |
| [inbox.md](inbox.md) | Raw ideas, not yet turned into tasks |
| [tech-debt.md](tech-debt.md) | Known shortcuts and issues to clean up later |
| [costs/](costs/) | Tokens and time spent by leads, per feature and step |
| `plans/` | Execution plans for bigger tasks — created when the first one is needed |

## Tasks

A task is one row in a milestone's task table, or in [improvements.md](improvements.md):

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-042 | Reorder songs in a setlist | standard — extends the setlist view | `setlists.md#reorder` *(example)* | approved | — |

- **Difficulty** is `hard` or `standard` with a few words why ([task difficulty](../company/operating-model.md#task-difficulty)); it picks the model for the session that builds the task. Tables written before this column was added have none.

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

- IDs `M0`, `M1`, … — file name `MN-short-name.md`.
- Every task belongs to exactly one milestone, or to [improvements.md](improvements.md): a small change that fits no milestone's goal (UX polish, a bug fix, a small change of behavior). Every bug found in merged code goes there (`fix-bug` skill), whichever milestone is open. A bigger change goes into a milestone's scope.
- A milestone becomes `done` only through the `close-milestone` skill: its [architecture review](../company/operating-model.md#reviews) of the whole codebase, final statuses, open tasks moved into the next milestone, and its planning notes compacted. A done milestone holds only `done` and `rejected` tasks; the project's check command enforces it, and that the statuses in the roadmap, the ADR index and the spec index match their files.
