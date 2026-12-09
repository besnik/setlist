# T-097 — Autofill of the New song form

- **Description:** Part of M011 (Bringing songs in): `domain/song-autofill.js` (pure) decides which fields a pasted ChordPro text fills — empty ones and those autofill filled before, never one changed by hand; `ui/components/start-block.js` (pure) — the paste area and the result line with one polite status and Undo paste; `ui/song-start.js` — a paste that becomes the whole text (`insertFromPaste` / `insertFromDrop`), the filled and by-hand fields, the one step of undo. A Source filled by autofill sets the date of import at Save. Unit and e2e tests.
- **PR:** [#161](https://github.com/besnik/setlist/pull/161)
- **Date:** 2026-12-07

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Code, tests | GM | n/a | n/a | n/a | n/a | not measured; strong-tier session, no Engineering lead; 0 CEO stops |
| QA (larger task: new mechanism, 8 code files, stored data) | qa-lead | standard | 52,906 | 1:26 | 6 | 0 blocking, 7 suggestions — 5 applied (2 e2e tests, by-hand handler, file order, ARCHITECTURE, spec wording), 1 left for T-092 (skip redraw when nothing changed), 1 done when the PR opened (task status) |
| **Total** | | | **52,906** | **1:26** | **6** | |

## What drove cost

- The spec had settled the rules and the look, so the work was one pure decision module, one pure component and the event wiring.
- The first e2e run failed whole: the block's module read the form before it was drawn; one fix.
