# M204 — Tech debt cleanup

- **Status:** not started — only the outline is written (CEO, 2026-12-18). **Phase 2** (friends; [roadmap](../roadmap.md#phases)), before [M210](M210-starter-content.md). The scope and the tasks are agreed when the milestone starts.
- **Debt list:** [tech-debt.md](../tech-debt.md).
- **ADR:** none expected (no new dependency, no new layer).

## Goal

Pay back the debt found by the [M203](M203-tags.md) architecture review and the debts that grew, so the content milestones that follow build on simple code. No change of behavior or look.

## Outline

Made a milestone by the CEO (2026-12-18), from the GM's proposal at the M203 close:

- **T-180** below — the tag code (from the M203 architecture review).
- **Purity of components in the check** (to decide at the start): check rule 9 also rejects page calls in `ui/components/` (`querySelector`, `setAttribute`, `.focus(`, `.remove(`), so impure components cannot come back. Recommended by the M203 review; may be part of T-180.
- **Split the song form** (to decide at the start): `ui/song-start.js` (~280 lines) and `styles/song-form-screen.css` (~460 lines), the *New song form* entry of [tech-debt.md](../tech-debt.md).
- **Optional:** `forgetSyncConnection` and `isSyncConnected` move from `ui/sync-flow.js` into `data/sync/` (the *Sync section* entry).
- Debts that wait for a real need (a second sync provider, a third copy button or header panel, files over 5 MB, letters such as ł, older browsers) stay out.

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-180 | **Tidy the tag code** (cleanup from the M203 review; entries in [tech-debt.md](../tech-debt.md)): make `ui/components/tag-filter.js` and `song-tags.js` pure (`toggleTag` into `domain/song-search.js`, `markTagOn` and `showAllTags` into `ui/`) and rename the row component (`tag-row.js`, `tagRow`); `songRecord` of `domain/import-plan.js` reuses `songEntry`; the comma splitting of the Tags field into `domain/song-tags.js` with unit tests; one shared tag-pill class in `components.css` with tokens instead of literals; the 3 variant e2e tests of `song-tags.spec.js` become steps of their flows (7 → 4 there); the dead `?? ''` of `SongQuery.tag` goes. No change of behavior or look | hard — refactoring of components and a shared CSS part | — | proposed | — |
