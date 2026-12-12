# T-126 — Leaving by Back: a draft

- **Description:** Back, a typed address or a link leave the song form at once and keep its fields as a draft in memory; the same form opened again asks *Unsaved changes* (Discard, Continue editing) — the question chosen in a prototype of three variants. Cancel and Escape still ask *Discard changes?*. The router's put-back and retry code is removed (258 → 131 lines).
- **PR:** [#203](https://github.com/besnik/setlist/pull/203)
- **Date:** 2026-12-12

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Prototype (3 variants), implementation, tests, docs | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA plus the structure questions (larger task: router refactoring, new module) | qa-lead | `sonnet` | 51,386 | 2:02 | 10 | not ready: 2 blocking (status rows of the roadmap and the spec index — fixed), 0 should-fix, 4 nits (1 fixed, 1 noted for T-128, 2 left) |
| **Total** | | | **51,386** | **2:02** | **10** | |

## What drove cost

- Two short CEO rounds on the chosen variant (the order and look of the buttons), each a quick prototype update. The GM's edit of the two status rows was lost in a blocked commit and only QA caught it: run `npm run check` right before the commit, not before an earlier step.
