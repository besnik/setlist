# M202 — Import testing with real song files

- **Status:** done — closed 2026-12-17. **Phase 2** (friends; [roadmap](../roadmap.md#phases)).
- **Spec:** [songs.md — Songs from the wild](../../product/specs/songs.md#songs-from-the-wild-m202) (what a wrong result is, the known limits) and the rules marked *(M202)* in *Chord lines*, the *`chordpro` format* and *Header of a ChordPro text*; [import-export.md — A song text](../../product/specs/import-export.md#a-song-text-m202). The contract [ChordPro for Setlist](../../product/chordpro-contract.md) is at version 3.
- **ADR:** none.

## Goal

Songs that a musician finds in the wild (ChordPro files and plain text with chords above the lyrics) come into the app correctly, or fail with a clear message — never silently wrong.

## Try it

Paste a song copied from a chord website into the New song form, or choose a `.cho` or `.txt` file with *Import file*: the form opens filled. Try chord lines with labels (`R: G C`, `1. Am F`), repeat counts (`G C (x2)`), chords such as `CM7`, `A-7`, `F♯m`, `Cm7-5`, and ChordPro with `{start_of_verse: label="Verse 1"}`, `{sob}`, `{start_of_tab}` and `{meta: artist …}`.

## Scope

A synthetic corpus in the shapes of songs from websites and a lyrics-free report tool; tolerant readers for the common shapes (chord lines from web pages, more chord forms, ChordPro labelled sections, the bridge, tab and grid blocks, `{meta}`); *Import file* takes one song text; a check with the CEO's real files; the rest written down as known limits. Plus two cleanups from M201 (T-159, T-160) and two from the tech debt (T-171, T-172).

Built on [M004](M004-song-format.md), [M008](M008-import-export.md) and [M011](M011-bringing-songs-in.md); second in phase 2, before [M210](M210-starter-content.md) (CEO, 2026-12-15), so the starter songs are read by a tested parser.

## Key decisions

- **No real songs in the repository** (CEO, 2026-12-15): real files stay on the CEO's computer; only an invented, anonymised corpus is committed (every word replaced by a dummy word, no title, artist, source or link). Fetching songs is done by hand or a private script, never by the app.
- **Fixed from a synthetic corpus, checked with real files** (CEO, 2026-12-16): the real files were checked with `tools/song-report.js`, which prints no lyrics, before the close (T-168).
- **One question for each finding** (CEO, 2026-12-17): is it a format a musician can reasonably write (supported), or a damaged or off-format copy (a known limit, not repaired)?
- **Unit tests per cause, not e2e** (CEO, 2026-12-15): each fixed shape has a unit test or a corpus file; one e2e test only for the new Import file flow.

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-159 | **Split the shared styles** (cleanup from the M201 review, CEO 2026-12-16): `styles/components.css` split by area into stage, forms, lists and components stylesheets, with no change of look; the e2e suite covered the look. | standard — mechanical move of CSS rules | — | done | [#253](https://github.com/besnik/setlist/pull/253) |
| T-160 | **Export songs with the card list** (CEO, 2026-12-16): the Export songs screen takes the card list of T-152, so every song list looks the same; look only. | standard — one shared class on one list | [import-export.md — Export songs screen](../../product/specs/import-export.md#export-songs-screen) | done | [#254](https://github.com/besnik/setlist/pull/254) |
| T-161 | **Corpus and report** (scope widened by the CEO, 2026-12-16: 20 songs each in English, Czech and Slovak): `tests/app/fixtures/songs-in-the-wild/` with the anonymised songs and one file per shape, a unit test comparing each with its expected summary, and `tools/song-report.js` for real files without lyrics. | standard — test data and a read-only tool | [songs.md — Songs from the wild](../../product/specs/songs.md#songs-from-the-wild-m202) | done | [#255](https://github.com/besnik/setlist/pull/255) |
| T-162 | **Chord lines from web pages**: Unicode spaces, a label at the start (`R:`, `1.`, `Intro:`), repeat counts and `NC`; the transposed columns stay. Every example of the *Chord lines* rules is a unit test. | hard — the shared chord-line detection | [songs.md — Chord lines](../../product/specs/songs.md#song-view-m003) | done | [#256](https://github.com/besnik/setlist/pull/256) |
| T-163 | **More chord shapes**: `M7`, `-`, `°`, `ø`, `6/9`, extensions in parentheses, `♯`/`♭`, in the one chord pattern that the transposer, the notation and the unreadable chords share. Unit tests of `chord-name.js`. | hard — the one chord pattern shared by four features | [songs.md — Chord lines](../../product/specs/songs.md#song-view-m003) | done | [#257](https://github.com/besnik/setlist/pull/257) |
| T-164 | **ChordPro sections**: directive attributes (`label="…"`) and the bridge; the contract went to version 2. | standard — one reader and its sheet | [songs.md — `chordpro` format](../../product/specs/songs.md#song-format-m004) | done | [#258](https://github.com/besnik/setlist/pull/258) |
| T-165 | **Tab and grid blocks**: their lines shown as written in the monospaced font, kept whole in columns. | standard — a new block type | [songs.md — `chordpro` format](../../product/specs/songs.md#song-format-m004) | done | [#259](https://github.com/besnik/setlist/pull/259) |
| T-166 | **`{meta}` in the header**: `{meta: artist …}` fills the field as `{artist: …}`; the contract went to version 3. | standard — one reader, one rule | [songs.md — Header of a ChordPro text](../../product/specs/songs.md#bringing-songs-in-m011) | done | [#260](https://github.com/besnik/setlist/pull/260) |
| T-167 | **Import file takes a song text** (CEO, 2026-12-16: the item keeps its name, the content decides): told from a Setlist file by its content, read as UTF-8, opens the New song form filled as by a paste; a damaged `.json` still says "This is not a Setlist file.". Unit tests of the checks and messages, one e2e test of the flow. | hard — a new flow reading files from outside | [import-export.md — A song text](../../product/specs/import-export.md#a-song-text-m202) | done | [#262](https://github.com/besnik/setlist/pull/262) |
| T-168 | **Check with real files** (2026-12-17): the CEO ran the report on 100 real files (73 `chordpro`, 27 `plain`); the report stayed outside the repository. Result: one task (T-173), the rest known limits in the spec, and a synthetic corpus file per new shape (`shapes/s23`–`s32`). | standard — a check and notes | [songs.md — Songs from the wild](../../product/specs/songs.md#songs-from-the-wild-m202) | done | [#267](https://github.com/besnik/setlist/pull/267) |
| T-173 | **ChordPro chord extensions** (from T-168, CEO 2026-12-17): `7-5`, `m7-5`, `^7` and `alt` from the ChordPro chord list. Unit tests of `chord-name.js`; corpus file s27. | hard — the one chord pattern | [songs.md — Chord lines](../../product/specs/songs.md#song-view-m003) | done | [#268](https://github.com/besnik/setlist/pull/268) |
| T-171 | **Split `mergeLibraries`** (from the tech debt, CEO 2026-12-17): the sync merge became three named phases (decide, the *Keep both* copies, build the result) with no change of behavior; `sync-merge.test.js` passed unchanged; light QA. | hard — refactoring of the sync contract | [sync.md](../../product/specs/sync.md) | done | [#271](https://github.com/besnik/setlist/pull/271) |
| T-172 | **Request the screen lock again** (from the tech debt, CEO 2026-12-17): when the browser releases the lock while the page stays visible, `ui/wake-lock.js` requests it again; one unit test. | standard — a few lines in one module | [play-mode.md — Font size and screen lock](../../product/specs/play-mode.md#font-size-and-screen-lock) | done | [#270](https://github.com/besnik/setlist/pull/270) |

## Architecture review

Engineering lead, 2026-12-17: the readers, the Import file layering, the `mergeLibraries` split and the screen lock fit `ARCHITECTURE.md`; one e2e test for one new flow. Fixed in the close PR: `.gitattributes` keeps the corpus files as bytes (the corpus test failed on a Windows checkout with `core.autocrlf`), and the corpus, the column of a non-breaking space and the tab blocks are now documented in the code. Cleanup task T-175 (approved by the CEO) in [M203](M203-tags.md) (one default notation, a [tech-debt](../tech-debt.md) entry), and a question for the M203 analysis on where a new song field goes. `styles/stage.css` (~780 lines) is watched: its sheets move to their own file if tags push it past ~900.
