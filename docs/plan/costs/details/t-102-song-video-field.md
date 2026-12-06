# T-102 — Video field of a song

- **Description:** Part 1 of the video (spec of T-095, ADR P-0011): `domain/youtube.js` reads the video id from a YouTube link by hand (not with `URL`, which quietly fixes what the rules reject) and builds the embed and watch addresses; the `video` field of a song (one line, at most 300, cleaned; the form refuses a text that is not a link, storage and import keep it); the field with its hint after Source; the field in the Setlist file, the *same content* compare and Replace mine. Unit and e2e tests. The Song view shows nothing yet (T-103).
- **PR:** [#155](https://github.com/besnik/setlist/pull/155)
- **Date:** 2026-12-06

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Code, tests | GM | n/a | n/a | n/a | n/a | not measured; strong-tier session, no Engineering lead; 0 CEO stops |
| QA (larger task: more than 5 code files, stored data, a parser of untrusted input) | qa-lead | standard | 52,723 | 2:30 | 10 | 0 blocking, 2 other — 1 fixed (a long comment line), 1 noted (the song's field list repeats in about six places; worth one shared list if another field comes) |
| **Total** | | | **52,723** | **2:30** | **10** | |

## What drove cost

- The spec had settled every rule of the link, so the work was the parser, passing one more field through the existing layers, and the tests (every accepted form and rejected example of the spec).
