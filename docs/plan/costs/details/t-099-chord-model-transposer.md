# T-099 — Chord model and transposer

- **Description:** Part 1 of transposition (spec of T-098): `domain/chord-name.js`, the one chord pattern (read a chord into root, accidental, rest and bass, write it back), used by `domain/chords.js`; `domain/transpose.js`, the key table with sharps or flats, the new key, one chord, one `plain` chord line keeping its columns, the chords of `chordpro` blocks. Unit tests; no change of what the app shows.
- **PR:** [#151](https://github.com/besnik/setlist/pull/151)
- **Date:** 2026-12-06

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| Design, code, unit tests | GM | n/a | n/a | n/a | n/a | not measured; 0 CEO stops |
| Light QA (risky area: `sw.js`) | qa-lead | standard | 38,067 | 0:31 | 7 | 0 blocking, 3 other — 2 fixed, 1 accepted (a typing cast) |
| **Total** | | | **38,067** | **0:31** | **7** | |

## What drove cost

- The spec was precise (key table, German notation, ambiguous chords), so the code needed no CEO stop; the light QA ran only because the offline file list in `sw.js` changed.
