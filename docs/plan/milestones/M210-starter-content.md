# M210 — Starter content

- **Status:** not started — only the outline is written (CEO, 2026-12-09). **Phase 2** (friends, solo players; [roadmap](../roadmap.md#phases)). The analysis and the tasks are made when the milestone starts.
- **Spec:** none yet.
- **ADR:** none expected; the legal limits of song texts may need one.

## Goal

A friend who opens the app for the first time finds it useful at once, not empty — and the app never puts the owner into conflict with copyright.

## Outline

From the [inbox](../inbox.md) (CEO, 2026-12-02), made a milestone by the CEO (2026-12-09):

- **Starter pack of songs:** free content — folk songs, carols, the CEO's own songs — in the format of the M008 export. To analyze: the sources, the licenses, and how it is delivered (an import file the user chooses, or a part of the app). The sample songs of the app stay as they are.
- **Content strategy:** how people get their songs in phase 2 (friends) and phase 3 (the Facebook group), and what the public app and the community may do without breaking copyright. This also feeds the terms ([M213](M213-terms-and-privacy.md)).
- **A private importer** of single songs (a separate private repository, not part of the app): the app only reads its output (golden principle *The app shows and plays*). An analysis of 3–4 Slovak and Czech chord websites first (`robots.txt`, terms of use, structure, quality). No bulk download, no links stored (ADR P-0008). The analysis is the part of this milestone that may come first; the importer itself is not built in this repository.

## Questions for the analysis

- Which free sources exist, and which licenses allow us to ship them?
- Where does the spec go? `songs.md` has ~1270 lines: a new spec file (e.g. `starter-content.md`) is recommended (M203 architecture review).
- Is the pack a part of the app (bigger, offline) or a file the user imports (the app stays small)?
- What do the terms of [M213](M213-terms-and-privacy.md) say about the content users bring in?
- How do starter songs survive the first sync of two devices ([sync.md — Merge](../../product/specs/sync.md#merge))? Only records at the samples' fixed old time count as untouched samples; starter songs written at first launch with another time or random ids would come back as duplicates or conflicts. Fixed ids and the samples' time, or delivery as an import (M104 architecture review).

## Tasks

None yet. IDs are given when the CEO approves the spec.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
