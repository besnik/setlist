# M204 — Tech debt cleanup

- **Status:** done — started 2026-12-18, scope and tasks agreed with the CEO the same day; T-180–T-182 done (2026-12-18). **Phase 2** (friends; [roadmap](../roadmap.md#phases)), before [M210](M210-starter-content.md).
- **Spec:** none — no change of behavior or look.
- **Debt list:** [tech-debt.md](../tech-debt.md).
- **ADR:** none: no new dependency and no new layer.

## Goal

Pay back the debt found by the [M203](M203-tags.md) architecture review and the debts that grew, so the content milestones that follow build on simple code. No change of behavior or look.

## Try it

Nothing new to see: the app looks and behaves as before. `npm run check` now fails when a view or a component works on a drawn page (`querySelector`, `setAttribute`, `.focus(`, `dataset` and the like) — check rule 9.

## Scope

- **T-180** — the tag code from the M203 review, with the purity check of views and components (CEO, 2026-12-18).
- **T-181** — the split of the song form (the *New song form* debt).
- **T-182** — the sync connection out of the Sync section (the *Sync section* debt).
- Out: debts that wait for a real need (a second sync provider, a third copy button or header panel, files over 5 MB, letters such as ł, older browsers) — they stay in [tech-debt.md](../tech-debt.md) with their triggers.

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-180 | **Tidy the tag code:** the tag filter and Song view tag components are pure (`toggleTag` in `domain/song-search.js`, the comma split of the Tags field in `domain/song-tags.js` with unit tests), the row component is `tag-row.js`, `songRecord` reuses `songEntry`, one shared tag pill in `components.css` with tokens. The 3 variant e2e tests of `song-tags.spec.js` became steps of their flows (7 → 4); check rule 9 rejects page work in views and components (CEO, 2026-12-18) | hard | none | done | [#280](https://github.com/besnik/setlist/pull/280) |
| T-181 | **Split the song form:** the clipboard read and paste action (`ui/clipboard-paste.js`) and the "from text" marks (`ui/from-text-marks.js`) left `ui/song-start.js`; `song-form-screen.css` was split into `tag-field.css`, `start-block.css` and `ai-prompt.css`. Covered by the e2e suite and a comparison of the computed styles | hard | none | done | [#281](https://github.com/besnik/setlist/pull/281) |
| T-182 | **Sync connection out of the Sync section:** `forgetSyncConnection` and `isSyncConnected` moved from `ui/sync-flow.js` into `data/sync/sync-connection.js`, the address comes in as a parameter; unit tests in `sync-connection.test.js`. Light QA (stored data, sync) | standard | none | done | [#282](https://github.com/besnik/setlist/pull/282) |

## Architecture review

Engineering lead, strong tier (2026-12-18): M204 did what it set out to do — views and components are pure and the check enforces it, the tag rules and the tag pill have one home each, the song form's module and stylesheet each have one job, the sync connection is in the data layer; no new e2e tests. Fixed in the close PR: three gaps in `ARCHITECTURE.md` (the tag pill in `components.css`, a screen's parts in their own stylesheets, `COPIED_TIME`) and the wording of the *Copy buttons* debt. No new debt and no cleanup task. Look ahead to [M210](M210-starter-content.md): a starter pack delivered as an import file adds no app code; if it goes inside the app, its songs belong in their own data file, not in `sample-songs.js` — a choice for the M210 spec.
