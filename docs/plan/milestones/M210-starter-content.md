# M210 — Starter content

- **Status:** in progress — started 2026-12-18; spec and tasks proposed in the spec PR. **Phase 2** (friends, solo players; [roadmap](../roadmap.md#phases)).
- **Spec:** [starter-content.md](../../product/specs/starter-content.md).
- **ADR:** none: the pack is content in the existing Setlist file format, and the rule on rights lives in the spec.

## Goal

A friend who opens the app for the first time finds it useful at once, not empty — and the app never puts the owner into conflict with copyright.

## Scope

Narrowed by the CEO (2026-12-18): M210 is the **starter pack** only.

- **Starter pack:** a small static pack — 12 songs (6 English, 3 Slovak, 3 Czech), and two sample setlists of them, nothing else (CEO, 2026-12-18), free of any copyright or other legal limit, delivered with the app as a Setlist file and added by the user with one action, *Add starter songs*, through the existing import (CEO, 2026-12-18). The sample songs stay as they are.
- **The exact list of songs, their tags and the two setlists** is its own task (T-183), approved by the CEO before the songs are written (CEO, 2026-12-18).
- Moved out (CEO, 2026-12-18): the **content strategy** (how users get their own songs, what the public app and the community may do) to [M213](M213-terms-and-privacy.md); the **analysis of a private importer** of chord websites back to the [inbox](../inbox.md), as work for the CEO's private scripts repository.

## Key decisions

- Delivery as an import of a file shipped with the app, not songs written at the first start (CEO, 2026-12-18): the app stays small at the first start, the user chooses, and the import already handles a second add, edited songs and conflicts.
- Fixed ids `starter-…` and the samples' fixed time 1 January 2000, so the same pack added on two devices does not make conflicts or copies in a sync (answers the M104 architecture review).
- Only songs whose words, melody and translation are all free (folk, or every author dead more than 70 years); when in doubt, out (CEO, 2026-12-18).
- The spec is a new file, `starter-content.md`, not a section of `songs.md` (M203 architecture review).

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-183 | Songs of the pack: choose the 12 songs (6 English, 3 Slovak, 3 Czech) (title, artist, language, key, format, notation, tags) and the two setlists, check the rights of each part from public sources and write the list into the spec's *Songs of the pack*; the CEO approves the list | standard — content and docs, no code | [starter-content.md — Songs of the pack](../../product/specs/starter-content.md#songs-of-the-pack-t-183) | done | [#285](https://github.com/besnik/setlist/pull/285) |
| T-184 | The pack file: write the approved songs and setlists into `app/assets/starter-songs.json` (each from at least two sources) and a unit test (`tests/app/unit/starter-songs.test.js`) that checks the file as the import does and against the spec's list | standard — content in an existing format, one unit test | [starter-content.md — The starter pack](../../product/specs/starter-content.md#the-starter-pack-m210), [What may be in the pack](../../product/specs/starter-content.md#what-may-be-in-the-pack) | proposed | — |
| T-185 | *Add starter songs*: the action that imports the pack through the existing import flow (a second entry point in `import-flow.js`), the pack kept offline (the `FILES` list of `sw.js`), the error message, the menu item or button in the screen module the prototype picks, one e2e test of the flow — prototype first (2–3 variants); the prototype may start before T-184 is merged | hard — open design choice (where the action sits), offline files | [starter-content.md — Add starter songs](../../product/specs/starter-content.md#add-starter-songs-m210) | proposed | — |
