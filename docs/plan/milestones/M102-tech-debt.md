# M102 — Tech debt cleanup

- **Status:** done — outline agreed in chat with the CEO (2026-12-09); spec and tasks approved with the plan PR [#202](https://github.com/besnik/setlist/pull/202) (2026-12-12); T-126–T-128 done (2026-12-12).
- **Spec:** [songs.md — Leaving by Back: a draft](../../product/specs/songs.md#manage-songs-m005) (*Unsaved changes*); the other tasks change no behavior.
- **Debt list:** [tech-debt.md](../tech-debt.md).
- **ADR:** none: no new dependency and no new layer (the function length rule is one more rule of the check).

## Goal

Pay back the debt that carries the most risk (the *Leave guard*), look at the others, and stop functions from growing too long, so the code the next features build on stays simple and its tests stable.

## Try it

- **Draft:** open a song, tap Edit (the pencil), change the key, then Back: the Song view shows at once, nothing saved. Edit again: *Unsaved changes* asks — Continue editing keeps your change, Discard shows the stored song. Cancel with changes still asks *Discard changes?*.
- **Function length:** `npm run check` fails when a function in `app/src` or `tools` is longer than 200 lines, unless a `// check: long function — <reason>` comment stands above it.

## Scope

- **Leave guard** replaced: Back no longer asks; the song form keeps a draft in memory and offers it when opened again. The router lost its put-back and retry timer code.
- **Function length:** a rule of `npm run check` and the split of the functions above the limit.
- **The other debts** of [tech-debt.md](../tech-debt.md) reviewed (GM, 2026-12-12): *Outdated storage* closed with no task (since M101 the update notice wins and the spec says only Reload works after an update); *New song form* partly paid by T-128; the rest stay, each waiting for its own trigger.
- **E2e cleanup** from the M101 review: two tests folded into their flows.

## Key decisions

- Big mode: the spec is one PR, each task another (GM, 2026-12-12).
- *Simpler leave* over the timer code (CEO, 2026-12-09): it replaces a finished, tested mechanism with no known bug, because it was the hardest code to change.
- One draft in the app, memory only (T-126, 2026-12-12).
- The draft's look: a question when the form opens, chosen from a prototype of three variants (CEO, 2026-12-12) — see the spec's *Draft question*.
- Function length limit **200 lines** (CEO, 2026-12-12, in review of T-128; recommended was 150, the CEO's first idea 300). Exceptions are allowed with a marker comment and a reason; the GM decides whether a case is a real exception and names every new marker in its PR (CEO, 2026-12-12).
- The count needs no parser and no new dependency: a small scanner in `tools/check.js` (GM, T-128).

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-126 | Simpler leave: Back, a typed address or a link leave the song form at once and keep its fields as a draft (`ui/song-draft.js`); the same form opened again asks *Unsaved changes*. The router's put-back and retry code went (`startRouter` 152 → about 60 lines); the dialog got `safeLast`. In `unsaved-changes.spec.js` three Back tests became one draft flow test; the draft rules are unit-tested | hard | [Leaving by Back: a draft](../../product/specs/songs.md#manage-songs-m005) | done | [#203](https://github.com/besnik/setlist/pull/203) |
| T-127 | Two M101 e2e tests folded into their flow's test (About, Print song): M101's 10 e2e tests became 8. Tests only | standard | [About and feedback](../../product/specs/settings.md#about-and-feedback-m101), [Print a song](../../product/specs/songs.md#print-a-song-m101) | done | [#204](https://github.com/besnik/setlist/pull/204) |
| T-128 | Function length rule in `npm run check` (200 lines, with the marker for exceptions; unit tests in `tests/tools/`) and the split of three functions by their jobs, behavior unchanged: `startSongStart` 181 → 136, `createSetlistEditScreen` 178 → 141, `createSongFormScreen` 177 → 142. No marker needed | hard | none (no behavior change); [ARCHITECTURE.md](../../../ARCHITECTURE.md) | done | [#205](https://github.com/besnik/setlist/pull/205) |

## End-of-milestone architecture check

Engineering lead, 2026-12-12: the structure holds — `ui/router.js` has no timer code left, `ui/song-draft.js` has one job and only the song form uses it, no duplication found; M102 adds no e2e test (T-127 removed two). `ARCHITECTURE.md` was already accurate; one stale "leave guard" in the spec's engineering line was fixed in the close PR. To watch: `song-form-screen.js` (~300 lines) and `song-start.js` (~280, its tech-debt row). For M103: the e2e specs should read the app's base path from one place (added to M103's *Paths*).
