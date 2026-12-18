# M203 — Song tags

- **Status:** done — closed 2026-12-18. **Phase 2** (friends; [roadmap](../roadmap.md#phases)).
- **Spec:** [songs.md — Song tags](../../product/specs/songs.md#song-tags-m203) and its UX section [Song tags (M203)](../../product/specs/songs.md#song-tags-m203-1); the rules marked *(M203)* in [import-export.md](../../product/specs/import-export.md), [sync.md](../../product/specs/sync.md#conflicts) and [setlists.md](../../product/specs/setlists.md#choose-songs-song-picker); the [Tag filter row](../../product/design/guidelines.md#tag-filter-row-m203-t-177) of the design guidelines.
- **ADR:** none (CEO, 2026-12-17) — tags are one more optional field of a song; the versions follow [P-0015](../../product/decisions/P-0015-data-versions-and-their-names.md); [P-0008](../../product/decisions/P-0008-song-format.md) has a one-line note.

## Goal

A musician with many songs groups them (for example *folk*, *Christmas*, *Slovak & Czech*, *slow dances*) and finds them by a tag in the list and in the search, so a long songbook stays easy to use.

## Try it

Open a song, tap Edit and add tags in the *Tags* field (type and tap Add, or tap a suggestion). On the Songs screen tap a tag chip below the search field: only its songs show; type in the search too, or search a tag's name. Open a tagged song: its tags show below the artist; tap one to open the Songs screen filtered by it. The sample songs of a new install or *Reset data…* already have tags.

## Scope

Several free-text tags per song (0–10, 1–30 characters, one tag regardless of letter case and accents, sorted); the Tags field of the song form with suggestions; a one-tag filter row on the Songs screen and in the song picker; the search matches tags; a quiet tag row in the Song view; tags in the Setlist file, the import's *same content*, the backup and sync; tagged sample songs. Not in play mode, print or the song rows. Ideas left for later are in the [inbox](../inbox.md) (*Song tags after M203*).

Built on [M104](M104-sync.md) (the sync merge) and [M201](M201-polish-ui.md) (the chips; the Song view's tag row was prepared in T-151). Made a milestone from the inbox by the CEO (2026-12-15).

## Key decisions

- **Versions** (CEO, 2026-12-17): `dbVersion` 3 → 4 and `syncVersion` 1 → 2 rise, `jsonVersion` stays 1 — an older app still imports a friend's file (without the tags), but refuses the sync file, so an older device never drops the tags of the others.
- **Tags are content of the song** (CEO, 2026-12-17): the sync merge compares the whole record (no merge per field) and the import's *same content* compares them too, as written.
- **The look from prototypes** (CEO, 2026-12-18): the filter row is one line of chips that scrolls sideways (T-177); the form field is chips above an input with an Add button, the suggestions as chips below (T-178). The rejected variants are in the spec.
- **No handling of older installs** (CEO, 2026-12-18): the app has no users yet, so how untagged samples stored on a device meet tagged ones in a first sync is left to the general rules (a harness rule for this is in the inbox).

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-175 | **One default notation** (cleanup from the M202 review, CEO 2026-12-17): the default notation of a new song is one constant in `domain/songs.js`, used by the song form and `tools/song-report.js`; no change of behavior, unit tests unchanged. | standard — one constant, two users | — | done | [#278](https://github.com/besnik/setlist/pull/278) |
| T-176 | **Tags: the field, storage, files and sync**: the tag rules in one module (`domain/song-tags.js`), the checked `tags` field, dbVersion 4, tags in the Setlist file and the import compare, `syncVersion` 2 and a tags line in the sync conflict step, tagged sample songs. Unit tests for every rule; one e2e test for the real upgrade from version 3. | hard — shared contract (stored shape, file, sync) | [songs.md](../../product/specs/songs.md#song-tags-m203), [import-export.md](../../product/specs/import-export.md#is-it-the-same-song), [sync.md](../../product/specs/sync.md#conflicts) | done | [#274](https://github.com/besnik/setlist/pull/274) |
| T-177 | **Tags: filter and search**: the tag chip row on the Songs screen and in the song picker (variant A of a 3-variant prototype, CEO 2026-12-18), `SongQuery.tag`, the search matching tags, the count and no-match texts. Unit tests for the query; three e2e tests for the screen wiring, the kept filter and the picker. | hard — new component, open design | [songs.md](../../product/specs/songs.md#song-tags-m203), [setlists.md](../../product/specs/setlists.md#choose-songs-song-picker) | done | [#275](https://github.com/besnik/setlist/pull/275) |
| T-178 | **Tags: the field of the song form**: chips with ×, an input with an Add button, the songbook's tags suggested (variant A with Add from a 4-variant prototype, CEO 2026-12-18); Save adds a typed tag first; tags count for unsaved changes and the draft. Unit tests for `addTag` and the markup; the layout test at 320 px; two e2e tests for the form at work. | hard — new component, open design | [songs.md](../../product/specs/songs.md#song-tags-m203) | done | [#276](https://github.com/besnik/setlist/pull/276) |
| T-179 | **Tags: the row in the Song view**: at most 3 pills and "+N", a tap opens the Songs screen filtered by the tag; not in play mode or print. Unit tests for the row; two e2e tests (the tap across two screens with Back, the "+N" expansion). | standard — a planned look (T-151), uses T-177's filter state | [songs.md](../../product/specs/songs.md#song-tags-m203) | done | [#277](https://github.com/besnik/setlist/pull/277) |

## Architecture review

Engineering lead, strong tier (2026-12-18): the domain, the stored data and the file and sync formats are clean — tags have one home and the versions follow P-0015. The weak spots are in the UI layer: two components that also act as controllers, the tag-pill CSS written twice, the comma rule of the Tags field out of reach of unit tests, and 3 e2e tests that are variants of a flow. Fixed in the close PR: `ARCHITECTURE.md` brought up to date (the tag files, `SongQuery`, dbVersion 4, no tag address, the two *same content* rules). The rest is in [tech-debt.md](../tech-debt.md) and the proposed cleanup task T-180 in [M210](M210-starter-content.md).
