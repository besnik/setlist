# T-094 — AI prompt in the New song form

- **Description:** Part of M011 (Bringing songs in): the link *No ChordPro yet? Use the AI prompt* in the paste area of the start block opens the AI prompt window — the instruction, the prompt of the ChordPro contract (`domain/ai-prompt.js`, a unit test keeps it equal to the contract) in a read-only box, Close and Copy to clipboard ("Copied" for 2 s; on failure the message and the whole prompt selected). The dialog component got a button kind that does not close the dialog. Unit and e2e tests.
- **PR:** [#163](https://github.com/besnik/setlist/pull/163)
- **Date:** 2026-12-07

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Code, tests | GM | n/a | n/a | n/a | n/a | not measured; no Engineering lead; 0 CEO stops |
| QA (larger task: 8 code files, a shared component, `sw.js`) | qa-lead | standard | 38,317 | 2:25 | 6 | 0 blocking, 2 suggestions — 1 applied (the 2 s test runs on Playwright's clock), 1 left (no test of reopening within 2 s; code read, no bug) |
| **Total** | | | **38,317** | **2:25** | **6** | |

## What drove cost

- The spec and the contract had settled the wording and the look; the T-092 clipboard pattern and the dialog component were reused, so the work was one constant, one pure component and a small wiring module.
