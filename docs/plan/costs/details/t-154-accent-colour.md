# T-154 — Accent colour setting

- **Description:** Two rounds of a throwaway prototype (today's screens in 7 colours, then 4 two-colour pairs with a blend on filled buttons and a round swatch picker); the *Accent colour* setting with ten colours in the Theme section of Settings, stored on the device, on the first picture, a unit test of the contrast of every colour.
- **PR:** [#249](https://github.com/besnik/setlist/pull/249)
- **Date:** 2026-12-16

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Prototype, spec and implementation | GM | n/a | n/a | n/a | n/a | not measured; strong-tier session (task marked `hard`), 2 CEO stops (colours, then the pairs) |
| Light QA + structure questions | qa-lead | standard | 47,050 | 1:07 | 16 | 0 blocking, 0 should fix, 2 suggestions (both done: a swatch test, a comment); added a unit test that Reset data keeps the accent |
| **Total (recorded)** | | | **47,050** | **1:07** | **16** | |

## What drove cost

- The CEO asked for a second prototype round with two-colour pairs; the screenshots of the real app with injected tokens (no copy of the app) kept each round cheap.
- Putting the per-colour values behind `--light-*` / `--dark-*` kept one block per colour and left the theme blocks unchanged.
