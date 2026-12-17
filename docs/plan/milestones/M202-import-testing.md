# M202 — Import testing with real song files

- **Status:** in-progress — the spec and tasks T-161–T-168 are in the spec PR (2026-12-16); T-159 and T-160 are done; T-171 and T-172 (cleanup from the tech debt) were added at the end on 2026-12-17. **Phase 2** (friends; [roadmap](../roadmap.md#phases)).
- **Spec:** [songs.md — Songs from the wild](../../product/specs/songs.md#songs-from-the-wild-m202) and the rules marked *(M202)* in *Chord lines* and the *`chordpro` format*; [import-export.md — A song text](../../product/specs/import-export.md#a-song-text-m202). The contract [ChordPro for Setlist](../../product/chordpro-contract.md) follows the tasks.
- **ADR:** none.

## Goal

Songs that a musician finds in the wild (ChordPro files and plain text with chords above the lyrics) come into the app correctly, or fail with a clear message — never silently wrong.

## Outline

Made a milestone by the CEO (2026-12-15):

- **Collect varied samples** of ChordPro files from the web, and plain text pasted into the song form (the *Paste from clipboard* path of [M011](M011-bringing-songs-in.md)): different dialects and directives (`{title}`, `{t:}`, `{key}`, `{start_of_chorus}`, comments, columns, tabs), chords in international and German notation, chords above the words, `.cho`, `.crd`, `.pro`, `.txt`, different encodings and line endings, very long songs, odd characters.
- **The samples are not stored in the repository** (CEO, 2026-12-15). They stay on the CEO's computer, or only a small **anonymised or synthetic** set that imitates their shape (rewritten text, changed titles, no real lyrics) is committed as test fixtures. The copyright of the songs is respected: no bulk download, no links or sources stored, `robots.txt` and the terms of the sites are read first (the content rules of [M210](M210-starter-content.md) and the golden principle *The app shows and plays* apply). The fetching itself is done by hand or by a private script, never by the app.
- **Run them through the import** and the paste path, and write down each result: correct, partly wrong (what), failed (how). Group the problems by cause.
- **Fix what is worth fixing:** a tolerant reader for the common dialects, a readable message for the rest. What the app does not support goes to the spec as a known limit.
- **Tests:** each fixed cause gets a unit test with an anonymised snippet, not an e2e test (one e2e test per flow, [testing rules](../../harness/testing.md)).
- **No export to other formats** here (`.cho` and `.txt` export stay in the [inbox](../inbox.md)).

## Questions for the analysis

- Which sources and how many files give a fair picture without a bulk download (say 30–50 files)?
- What counts as a failure: a wrong chord position, a lost line, a wrong key, an unreadable section marker?
- Which size of anonymised fixtures is enough, and how are they made so they cannot be traced back to a song?
- Does the plain-text path (chords above the lyrics) need a better detection of chord lines?

## Analysis

GM, 2026-12-16 (agreed by the CEO in chat, all recommendations taken).

**What "import" means today.** The app reads a song text in two places only: a text pasted into the New song form (M011), and the text of each song in a Setlist file (M008), which the private scripts write. *Import file* reads only Setlist files. So the readers of the text — the chord lines of chords over lyrics, the ChordPro reader and the header — are what is tested; encodings and file extensions are the business of the scripts, except for the one new path below.

**The probe.** Synthetic texts in the shapes of song websites (no real lyrics) were run through the app's readers. A real song from a Czech website that the CEO showed in chat (not stored) already reads correctly in both formats. Found:

| # | Shape | Result today | Decision |
|---|---|---|---|
| F1 | Non-breaking spaces in a chord line (copied from a web page) | the line is lyrics: not moved, not converted, not coloured — silently wrong | fix (T-162) |
| F2 | A label or a repeat on a chord line: `R: G C`, `1. G C`, `Intro: G C D`, `G C D (x2)`, `NC` | the same | fix (T-162) |
| F3 | Chords outside the pattern: `CM7`, `C6/9`, `Cm7(b5)`, `A7(#9)`, `C°`, `Cø`, `A-7`, `F♯m`, `B♭` | lyrics in chords over lyrics; unreadable in ChordPro | fix (T-163) |
| F4 | ChordPro 6 labels: `{start_of_verse: label="Verse 1"}`, `{start_of_chorus label="Chorus"}` | the mark `label="Verse 1"`; without the colon the directive is shown as lyrics | fix (T-164) |
| F5 | `{start_of_bridge}`, `{sob}` | the bridge has no section and no margin | fix (T-164) |
| F6 | `{start_of_tab}`, `{start_of_grid}` | the tablature in the body font, out of line | fix: monospaced, nothing more (T-165) |
| F7 | `{meta: artist …}`; `{subtitle}` | no field | `{meta}` only (T-166); `{subtitle}` a known limit |
| F8 | `[Verse 1]` inside ChordPro; lowercase `[am]` | an unreadable chord; not detected as ChordPro | known limits in the spec |

Read correctly already: a byte order mark, `{key :Am}`, `|: G | C :|`, `x2`, German spelled names, `Hmi`, `Gmaj7/H`, rows of chords only, `{c: Intro: }`, `{tempo}`, `{time}`, `{tag}`.

**Decisions of the CEO (2026-12-16):**
- Fix from a **synthetic corpus** committed as test fixtures; real files stay on the CEO's computer and are checked with a report that prints no lyrics, before the milestone closes (T-168).
- *Import file* also takes **a song text**: the app tells it from a Setlist file by its content and opens the New song form with it (instead of renaming the item to "Import JSON").
- What a wrong result is, and the known limits: [songs.md — Songs from the wild](../../product/specs/songs.md#songs-from-the-wild-m202).
- A bridge without a value has no mark.

**Check with real files (T-168, GM, 2026-12-17).** The CEO's real files (100: 52 ChordPro, 19 mixed, 29 text; 73 read as `chordpro`, 27 as `plain`) stay on the CEO's computer; the report was kept outside the repository, and only counts and shapes are recorded here. Found, by cause: a `#` before chord lines (one album file, ~400 lines) and remarks after the chords (`...`, `[Repeat 2x]`) → T-173; `m7-5` and `N.C./B` → T-174; one stray bracketed chord in a chords-above-lyrics text makes it `chordpro` and hides its chord lines (2 files) → T-175; several chords in one bracket (4 files) → T-176. Known limits (songs.md): ASCII tablature, riff markers and fingerings in plain text, glued chords, `Bb` in German notation (12 files), lowercase chords (3 files), bar marks listed among the chords of a report. The report's first guess of the causes (non-breaking spaces, tabs) was wrong: neither was found. One synthetic file per new shape is in the corpus (`shapes/s23`–`s32`), invented, with no text of a real song. On Windows with `core.autocrlf` the corpus test sees CRLF in the checked-out files and the `eol` of the summaries differs; the expectations are written for LF, as on CI.

## Depends on

- [M004](M004-song-format.md), [M008](M008-import-export.md) and [M011](M011-bringing-songs-in.md) (done). It comes second in phase 2 (CEO, 2026-12-15), before [M210](M210-starter-content.md), so the starter songs and the importer output are read by a tested parser.

## Tasks

In this order: the cleanup first (the stage styles get their own file before T-165 adds to them), then the corpus that shows today's results, the readers by impact, the new file path, and the check with real files last.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-159 | **Cleanup carried over from the M201 review** (approved by the CEO, 2026-12-16): split `styles/components.css` (~1930 lines) by area without a change of look — e.g. the list screens and the card list into `styles/lists.css`, the stage parts into `styles/stage.css`; `index.html`, the service worker's `FILES` and `VERSION` and `ARCHITECTURE.md` (*Styles*) follow; the e2e suite covers the look. Do it first in M202, before M203 adds the tag pills | standard — mechanical move of CSS rules, no new mechanism | — | done | [#253](https://github.com/besnik/setlist/pull/253) |
| T-160 | **Export songs with the card list** (CEO, 2026-12-16, after the M201 review): the song list of the Export songs screen takes the card list of T-152 (one surface card, rows of `--row-height`, a line between them), as the song picker already does, so every song list looks the same; no change of behavior. The look in [import-export.md — Export songs screen](../../product/specs/import-export.md#export-songs-screen) follows; a row-height check where an existing e2e test fits, else none (look only). Do it after T-159 | standard — one shared class on one list, no new mechanism | [import-export.md — Export songs screen](../../product/specs/import-export.md#export-songs-screen) | done | [#254](https://github.com/besnik/setlist/pull/254) |
| T-161 | **Corpus and report** (scope widened by the CEO, 2026-12-16): `tests/app/fixtures/songs-in-the-wild/` with 20 anonymised songs each in English, Czech and Slovak (chords kept, every word replaced by a dummy word; Czech and Slovak derived — see the spec) and one hand-written file per shape of the analysis, F1–F8 and the shapes that already work; a unit test that compares each with its expected summary (today's results, so later tasks change them); and `tools/song-report.js <folder>`, which prints the same summary for real files without any lyrics | standard — test data and a small read-only tool, no app code (the one exception to *tools import nothing from app/* is recorded in ARCHITECTURE.md) | [songs.md — Songs from the wild](../../product/specs/songs.md#songs-from-the-wild-m202) | done | [#255](https://github.com/besnik/setlist/pull/255) |
| T-162 | **Chord lines from web pages** (F1, F2): Unicode spaces, a label (`R:`, `1.`, `Intro:`) at the start, repeat counts `(x2)`, `2×`, no chord `NC`; columns kept. Done when every example of the *Chord lines* rules has a unit test, the transposed columns stay, and the corpus expectations of F1 and F2 are updated | hard — the shared chord-line detection and its column rule | [songs.md — Chord lines](../../product/specs/songs.md#song-view-m003) | done | [#256](https://github.com/besnik/setlist/pull/256) |
| T-163 | **More chord shapes** (F3): `M7`, `-`, `°`, `ø`, `6/9`, extensions in parentheses, `♯`/`♭`; the transposer, the notation and the unreadable chords follow the one pattern. Done when every example of the pattern rules is a unit test of `chord-name.js`, transposing and converting a `♭` chord write `b`, and the F3 corpus expectations are updated | hard — the one chord pattern shared by four features | [songs.md — Chord lines](../../product/specs/songs.md#song-view-m003) | done | [#257](https://github.com/besnik/setlist/pull/257) |
| T-164 | **ChordPro sections** (F4, F5): directive attributes (`label="…"`) and the bridge; the contract goes to version 2 | standard — rules fixed by the spec, one reader and its sheet | [songs.md — `chordpro` format](../../product/specs/songs.md#song-format-m004) | done | [#258](https://github.com/besnik/setlist/pull/258) |
| T-165 | **Tab and grid blocks** (F6): their lines shown as written in the monospaced font, nothing read in them, kept whole in columns. After T-159 | standard — a new block type in the reader and the sheet | [songs.md — `chordpro` format](../../product/specs/songs.md#song-format-m004) | done | [#259](https://github.com/besnik/setlist/pull/259) |
| T-166 | **`{meta}` in the header** (F7): `{meta: artist …}` fills the field as `{artist: …}`; the contract follows | standard — one reader, one rule | [songs.md — Header of a ChordPro text](../../product/specs/songs.md#bringing-songs-in-m011) | done | [#260](https://github.com/besnik/setlist/pull/260) |
| T-167 | **Import file takes a song text**: told from a Setlist file by its content, read as UTF-8, opens the New song form filled as by a paste; its messages; one e2e test. Done when a damaged `.json` file still says "This is not a Setlist file.", each message of the spec has a unit test, and the e2e test imports a `.cho` file, sees the filled form and saves | hard — a new flow between the import and the song form, reading files from outside | [import-export.md — A song text](../../product/specs/import-export.md#a-song-text-m202) | done | [#262](https://github.com/besnik/setlist/pull/262) |
| T-168 | **Check with real files**: the CEO runs `tools/song-report.js` on 30–50 real files on their computer and shares the output; the GM compares it with the corpus, adds a synthetic file for each new shape, and either a task or a known limit for each problem | standard — a check and notes, fixes go to new tasks | [songs.md — Songs from the wild](../../product/specs/songs.md#songs-from-the-wild-m202) | done | [#267](https://github.com/besnik/setlist/pull/267) |
| T-173 | **Chord lines: a `#` mark and remarks** *(proposed by the GM from T-168, not approved)*: a `#` at the start of a chord line (`# C  Gsus`, every chord line of one long album file, ~400 lines) counts like a label; a trailing `...` and a note in brackets (`[Repeat 2x]`) do not make a chord line a lyric. Corpus: s23, s25 | hard — the shared chord-line detection and its column rule (as T-162) | [songs.md — Chord lines](../../product/specs/songs.md#song-view-m003) | proposed | — |
| T-174 | **Chord shapes of a real file** *(proposed, not approved)*: `m7-5` (`Cm7-5/F`) and a bass after `N.C.` (`N.C./B`). Corpus: s27 | hard — the one chord pattern shared by four features (as T-163) | [songs.md — Chord lines](../../product/specs/songs.md#song-view-m003) | proposed | — |
| T-175 | **Format detection with one stray bracket** *(proposed, not approved)*: one garbled line with a bracketed chord (a leftover of a web page, `]word [C]word`) makes a whole chords-above-lyrics text `chordpro`, and its chord lines are shown as lyrics, silently (2 of 100 files). Detect by the majority (chord lines against bracketed chords) or show the text as `plain`; the rule is the CEO's choice. Corpus: s29 | hard — an open design choice in the shared format detection | [songs.md — `chordpro` format](../../product/specs/songs.md#song-format-m004) | proposed | — |
| T-176 | **Several chords in one bracket** *(proposed, not approved; the alternative is a known limit)*: `[Emi, Ami, D, G]` and `[Emi,C]` (4 of 100 files, all from one site) are one unreadable chord today, counted by the warning chip. Split at the comma into chords over the same syllable, or keep it a known limit. Corpus: s28 | hard — a new shape of a piece in the reader and the sheet, open design choice | [songs.md — `chordpro` format](../../product/specs/songs.md#song-format-m004) | proposed | — |
| T-171 | **Split `mergeLibraries`** (CEO, 2026-12-17, from the tech debt): the function of ~150 lines in `domain/sync-merge.js` becomes three named functions (decide, the copies of *Keep both*, build the result) with no change of behavior; `sync-merge.test.js` stays as it is and must pass unchanged. The row of [tech-debt.md](../tech-debt.md) is removed in the same PR. Risky area (stored data and sync): light QA | hard — refactoring of the hardest code of the app, shared contract of the sync | [sync.md](../../product/specs/sync.md) | proposed | — |
| T-172 | **Request the screen lock again** (CEO, 2026-12-17, from the tech debt): when the browser releases the lock while the page stays visible, `ui/wake-lock.js` listens to the lock's `release` event and requests it again, so the screen does not turn off on stage; one test; the spec of the screen lock and the row of [tech-debt.md](../tech-debt.md) follow in the same PR | standard — a few lines in one module, the same pattern as the request on an app switch | [play-mode.md — Font size and screen lock](../../product/specs/play-mode.md#font-size-and-screen-lock) | proposed | — |
