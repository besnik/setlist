# M202 — Import testing with real song files

- **Status:** not started — only the outline is written (CEO, 2026-12-15). **Phase 2** (friends; [roadmap](../roadmap.md#phases)). The analysis and the tasks are made when the milestone starts.
- **Spec:** changes to [songs.md](../../product/specs/songs.md) and the song format spec only where a real file shows a gap.
- **ADR:** none expected.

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

## Depends on

- [M004](M004-song-format.md), [M008](M008-import-export.md) and [M011](M011-bringing-songs-in.md) (done). It comes second in phase 2 (CEO, 2026-12-15), before [M210](M210-starter-content.md), so the starter songs and the importer output are read by a tested parser.

## Tasks

IDs of the import tasks are given when the CEO approves the spec.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-159 | **Cleanup carried over from the M201 review** (approved by the CEO, 2026-12-16): split `styles/components.css` (~1930 lines) by area without a change of look — e.g. the list screens and the card list into `styles/lists.css`, the stage parts into `styles/stage.css`; `index.html`, the service worker's `FILES` and `VERSION` and `ARCHITECTURE.md` (*Styles*) follow; the e2e suite covers the look. Do it first in M202, before M203 adds the tag pills | standard — mechanical move of CSS rules, no new mechanism | — | approved | — |
| T-160 | **Export songs with the card list** (CEO, 2026-12-16, after the M201 review): the song list of the Export songs screen takes the card list of T-152 (one surface card, rows of `--row-height`, a line between them), as the song picker already does, so every song list looks the same; no change of behavior. The look in [import-export.md — Export songs screen](../../product/specs/import-export.md#export-songs-screen) follows; a row-height check where an existing e2e test fits, else none (look only). Do it after T-159 | standard — one shared class on one list, no new mechanism | [import-export.md — Export songs screen](../../product/specs/import-export.md#export-songs-screen) | approved | — |
