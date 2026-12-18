# T-181 — Split the song form

- **Description:** `readClipboard` into `ui/clipboard.js`, the Paste from clipboard action into `ui/clipboard-paste.js`, the "from text" marks into `ui/from-text-marks.js`; `song-form-screen.css` split into `tag-field.css`, `start-block.css` and `ai-prompt.css`. No change of behavior or look.
- **PR:** [#281](https://github.com/besnik/setlist/pull/281)
- **Date:** 2026-12-18

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Implementation, tests, comparison of computed styles against `main` | GM | n/a | n/a | n/a | n/a | not measured |
| QA + structure questions (larger task: more than ~5 code files) | qa-lead | standard | 36,758 | 0:21 | 3 | 0 blocking, 1 cosmetic (order in the `sw.js` list, which is not sorted: left as it is) |
| **Total** | | | **36,758** | **0:21** | **3** | |

## What drove cost

- A move of code and CSS rules without new logic; the computed-style comparison from T-180 was reused, so the QA run only read the diff.
