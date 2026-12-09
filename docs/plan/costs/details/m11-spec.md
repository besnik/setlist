# M011 spec — Bringing songs in

- **Description:** Spec of M011 (start block of the New song form, reader of the ChordPro header, autofill, Paste from clipboard, AI prompt) and the standalone contract [ChordPro for Setlist](../../../product/chordpro-contract.md) for whoever makes songs for the app (an AI chat, the CEO's private scripts); tasks T-096, T-097, T-092, T-094 approved with the PR.
- **PR:** [#158](https://github.com/besnik/setlist/pull/158)
- **Date:** 2026-12-07

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Spec, design, contract, tasks | GM | n/a | n/a | n/a | n/a | not measured; 2 CEO stops (three decisions in one answer; the choice of variant C) |
| Clickable prototype of the start block (3 variants, outside the repository) | GM | n/a | n/a | n/a | n/a | asked by the CEO after the spec; variant C chosen. Lesson (CEO): a prototype belongs to the task session that builds the UI, when that suits |
| Light QA of the spec | qa-lead | standard | 38,415 | 0:37 | 2 | 1 blocking, 9 other — all addressed except the anchors of the contract (kept: absolute GitHub links added instead) |
| **Total** | | | **38,415** | **0:37** | **2** | |

## What drove cost

- The outline of M011 was agreed before, so the spec went to the three open choices (where the contract lives, when autofill runs, where the start block is) in one question.
- The blocking QA finding: "paste into the empty field" alone could not refresh a field after a second paste; the rule became "the paste becomes the whole text".
