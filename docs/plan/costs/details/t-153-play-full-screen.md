# T-153 — Full screen in play mode

- **Description:** Prototype of play mode on a phone on its side (today, A one compact bar, B bars hidden in a short window, C side bars; D a Full screen button added at the CEO's request). The CEO chose D: a Full screen toggle that hides both bars in any window, a tap on the song brings them back for 4 s, small Previous / Next and the position in the corners, remembered on the device.
- **PR:** [#244](https://github.com/besnik/setlist/pull/244)
- **Date:** 2026-12-15

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Prototype, spec, build | GM | n/a | n/a | n/a | n/a | not measured; 2 CEO stops (a fourth variant D asked; D chosen, remembered) |
| Revision after the CEO tried the PR | GM | n/a | n/a | n/a | n/a | not measured; 4 CEO stops (a plain way to leave full screen, also with a mouse; Escape leaves full screen first; the bars hide after 2 s, not 4 s; then no automatic bars at all: on and off only by the toggle, with an accent ring) |
| Light QA and structure questions | qa-lead | standard | 48,080 | 1:33 | 12 | 0 blocking, 1 should fix (three e2e tests merged into one flow), 3 nits (all fixed); added a step that leaving play mode leaves no full-screen look |
| **Total (recorded)** | | | **48,080** | **1:33** | **12** | |

## What drove cost

- The CEO was unsure about the feature, so the prototype was the deciding step; a fourth variant came from the CEO's question after the first round.
