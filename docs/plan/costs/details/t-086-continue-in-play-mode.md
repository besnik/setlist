# T-086 — Continue in play mode

- **Description:** Play mode remembers the song a setlist was left at; the Setlist screen shows Continue, marks the row and scrolls to it.
- **PR:** [#131](https://github.com/besnik/setlist/pull/131)
- **Date:** 2026-12-01

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Spec, design, implementation and tests | GM | n/a | n/a | n/a | n/a | not measured |
| QA (light, risky area: stored data) | qa-lead | standard | 39,745 | 0:26 | 3 | 1 blocking (fixed), 4 other (0 applied) |
| **Total** | | | **39,745** | **0:26** | **3** | |

## What drove cost

- Little: the CEO and the GM settled the rules in chat before any file was written; the change copies the font-size pattern of the settings repository. One design mistake (clearing the place on leaving, which the router's load order defeats) was found by the new e2e test and replaced by a simpler read-time rule.
