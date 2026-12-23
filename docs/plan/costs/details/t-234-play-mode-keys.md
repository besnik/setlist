# T-234 — Keys of play mode

- **Description:** Page Down / Page Up, B and Backspace in play mode, a held key acts once, Enter never presses a tapped button; the new module `ui/keys.js`; the guide chapter *Keyboard and foot pedal*.
- **PR:** [#354](https://github.com/besnik/setlist/pull/354)
- **Date:** 2026-12-23

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Implementation, tests | GM | n/a | n/a | n/a | n/a | not measured |
| Light QA + structure questions (larger task: new module, more than ~5 code files) | qa-lead | standard | 74,059 | 1:13 | 11 | 0 blocking, 2 should-fix, 1 suggestion |
| **Total** | | | **74,059** | **1:13** | **11** | |

## What drove cost

- The change of `onKeys` reaches every screen that uses Escape, so the QA run read all of them.
