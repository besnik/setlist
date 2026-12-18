# M204 — Tech debt cleanup

- **Status:** in-progress — started 2026-12-18, scope and tasks agreed with the CEO the same day. **Phase 2** (friends; [roadmap](../roadmap.md#phases)), before [M210](M210-starter-content.md).
- **Debt list:** [tech-debt.md](../tech-debt.md).
- **ADR:** none expected (no new dependency, no new layer).

## Goal

Pay back the debt found by the [M203](M203-tags.md) architecture review and the debts that grew, so the content milestones that follow build on simple code. No change of behavior or look.

## Scope

Agreed with the CEO at the start (2026-12-18), from the outline written at the M203 close:

- **T-180** — the tag code (from the M203 architecture review), **with** the purity check: check rule 9 also rejects work on a drawn page in `ui/views/` and `ui/components/` (`querySelector`, `setAttribute`, `.focus(`, `.remove(`, `dataset` and the like), so impure components cannot come back.
- **T-181** — split the song form (the *New song form* entry of [tech-debt.md](../tech-debt.md)).
- **T-182** — `forgetSyncConnection` and `isSyncConnected` move from `ui/sync-flow.js` into `data/sync/` (the *Sync section* entry).
- Out: debts that wait for a real need (a second sync provider, a third copy button or header panel, files over 5 MB, letters such as ł, older browsers).

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-180 | **Tidy the tag code** (cleanup from the M203 review; entries in [tech-debt.md](../tech-debt.md)): make `ui/components/tag-filter.js` and `song-tags.js` pure (`toggleTag` into `domain/song-search.js`, `markTagOn` and `showAllTags` into `ui/`) and rename the row component (`tag-row.js`, `tagRow`); `songRecord` of `domain/import-plan.js` reuses `songEntry`; the comma splitting of the Tags field into `domain/song-tags.js` with unit tests; one shared tag-pill class in `components.css` with tokens instead of literals; the 3 variant e2e tests of `song-tags.spec.js` become steps of their flows (7 → 4 there); the dead `?? ''` of `SongQuery.tag` goes; check rule 9 also rejects work on a drawn page in views and components (scope, CEO 2026-12-18). No change of behavior or look | hard — refactoring of components and a shared CSS part | — | done | [#280](https://github.com/besnik/setlist/pull/280) |
| T-181 | **Split the song form** (CEO, 2026-12-18; the *New song form* entry of [tech-debt.md](../tech-debt.md)): `ui/song-start.js` (~300 lines) keeps the start block's state and the paste; the clipboard read (Paste from clipboard, Paste again, Replace the text?) and the "from text" marks of the filled fields go into their own `ui/` modules. `styles/song-form-screen.css` (~410 lines) is split by part: the Tags field's rules into their own stylesheet first, then the start block's and the AI prompt window's. No change of behavior or look; the e2e suite and a comparison of the computed styles cover it | hard — refactoring of a module with paste and clipboard timing | — | done | [#281](https://github.com/besnik/setlist/pull/281) |
| T-182 | **Sync connection out of the Sync section** (CEO, 2026-12-18; the *Sync section* entry of [tech-debt.md](../tech-debt.md)): `forgetSyncConnection` and `isSyncConnected` move from `ui/sync-flow.js` into `data/sync/` (the address comes in as a parameter, not from `location`); Reset data and the flow import them from there. No change of behavior. Risky area (stored data, sync): light QA | standard — a move of two small functions | — | done | [PR](https://github.com/besnik/setlist/pull/PRNUM) |
