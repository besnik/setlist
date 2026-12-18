# M203 — Song tags

- **Status:** in progress — the analysis and the spec are in the spec PR [#273](https://github.com/besnik/setlist/pull/273) (2026-12-17); the tasks are approved by merging it. **Phase 2** (friends; [roadmap](../roadmap.md#phases)).
- **Spec:** [songs.md — Song tags](../../product/specs/songs.md#song-tags-m203) (and its UX section and notes), with changes to [import-export.md](../../product/specs/import-export.md), [sync.md](../../product/specs/sync.md) and [setlists.md](../../product/specs/setlists.md).
- **ADR:** none (CEO, 2026-12-17): a new optional field; the versions follow [P-0015](../../product/decisions/P-0015-data-versions-and-their-names.md) — `dbVersion` 3 → 4 and `syncVersion` 1 → 2 rise, `jsonVersion` stays 1 (an older app ignores the field, so a friend's older app still imports the songs, without tags; the sync file is refused instead, so an older device never drops the tags of the others). [P-0008](../../product/decisions/P-0008-song-format.md) gets a one-line note.

## Goal

A musician with many songs groups them (for example *folk*, *Christmas*, *Slovak & Czech*, *slow dances*) and finds them by a tag in the list and in the search, so a long songbook stays easy to use.

## Outline

From the [inbox](../inbox.md) (the idea of *Song categories or tags*), made a milestone by the CEO (2026-12-15):

- **Where tags show in the Song view** was prepared in T-151 ([songs.md — Song view screen](../../product/specs/songs.md#song-view-screen-m003)): a quiet row of small pills below the artist row, at most 3, the rest behind *+N* (CEO, 2026-12-15).
- **A tag is a short label on a song;** the form of a song gets a field to add and remove tags, with the tags already used suggested.
- **The song list can be filtered by a tag** (one tap on a tag chip), and the search also matches tags. A tag is shown in the list and in the Song view in a quiet way, so the lists do not get noisy.
- **Tags travel with the song:** they are in the export and import file of [M008](M008-import-export.md), in the sync of [M104](M104-sync.md) (the merge and the *same content* compare) and in the backup; an old file without tags still imports.
- **The starter songs and the AI prompt of [M011](M011-bringing-songs-in.md)** may carry tags (an analysis question).
- **Offline and on the device only,** like the rest of the data; no server and no shared tag lists.

## Decisions of the analysis (CEO, 2026-12-17)

The questions below were answered by the CEO accepting the GM's recommendations:

- Several tags per song, free text, the songbook's tags suggested; at most 10 tags of 30 characters.
- `Folk`, `folk` and `FOLK` are one tag (letter case and accents ignored, as the search); the form adds a tag in the spelling already used; tags are sorted.
- Sync: tags are content of the song (the merge compares the whole record, no merge per field); two devices changing the tags of one song is an ordinary conflict. The import's *same content* compares them too.
- The filter: a row of tag chips below the search field, one tag on at a time, together with the search text; the same in the song picker. The search matches tags. Tags are not shown in the song rows. A tap on a tag in the Song view opens the Songs screen filtered by it. Not in play mode or print.
- Not in the first version: renaming or deleting a tag for all songs, filters with several tags, ChordPro `{tags}` in the autofill, tags in the AI prompt (inbox).
- The sample songs get tags (new installs and Reset data).
- The look of the filter row and the form field is chosen from a clickable prototype in the task that builds it: the filter row — one line of chips that scrolls sideways (T-177); the form field — the chips above an input with an Add button, the suggestions as chips below (T-178, CEO, 2026-12-18).

## Questions for the analysis (answered above)

- One category per song or several tags (the inbox asks; the GM recommends several short tags)? A fixed list or free text?
- How are spellings merged (`Folk`, `folk`, ` folk `), and how many tags and how long can they be?
- How does a change of a tag sync when two devices change the tags of the same song (a field of its own in the merge, or the song as a whole)?
- Where does the filter live on the Songs screen on a phone without crowding it, and does the setlist's song picker also filter by a tag?
- Does a tag rename or delete (for all songs at once) belong to the first version?
- The file format version: does a new optional field need a new version or only a tolerant reader?
- Where does a new song field go (M202 architecture review)? Name each place in the analysis: the two "same content" rules (`contentKey` in `domain/import-plan.js`, `contentOf` in `domain/sync-merge.js`, different on purpose), `domain/song-fields.js`, the Setlist file format and the stored shape (a new data version step, [ARCHITECTURE.md](../../../ARCHITECTURE.md)).

## Depends on

- [M104](M104-sync.md) (the sync merge) and [M201](M201-polish-ui.md) (the design of the chips and filters).

## Tasks

Order: T-176 first (the field and its travel); then T-177 and T-178 (either order); T-179 after T-177.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-175 | **One default notation** (cleanup proposed by the M202 architecture review, approved by the CEO, 2026-12-17): the default notation of a new song (`german`) becomes one constant in `domain/songs.js`, used by `NEW_SONG` of the song form and by `tools/song-report.js`; no change of behavior; the row of [tech-debt.md](../tech-debt.md) goes in the same PR | standard — one constant, two users | — | done | [#278](https://github.com/besnik/setlist/pull/278) |
| T-176 | **Tags: the field, storage, files and sync** ([Song tags](../../product/specs/songs.md#song-tags-m203), *What a tag is*, *Sample songs*): `domain/song-tags.js` (new: clean, same tag, sort, the songbook's tags, spelling, suggestions), the `tags` field in `domain/songs.js` and `domain/song-fields.js` (limits, checks, `validateSong`), `toVersion4` in `data/migrations.js` and `tools/stored-shape.json`, the file (`library-file-records.js`), `contentKey` of `import-plan.js`, `SYNC_VERSION` 2 in `sync-file.js`, the tags line of the sync conflict step (`ui/components/sync-conflicts.js`), the tags of `data/sample-songs.js`; no new screen yet | hard — shared contract (stored shape, file, sync) | [songs.md](../../product/specs/songs.md#song-tags-m203), [import-export.md](../../product/specs/import-export.md#is-it-the-same-song), [sync.md](../../product/specs/sync.md#conflicts) | done | [#274](https://github.com/besnik/setlist/pull/274) |
| T-177 | **Tags: filter and search** (*Filter by a tag*, *Search by tag*, *Tags in the song picker*) — prototype first (2–3 variants): `SongQuery.tag` in `domain/song-search.js`, `ui/components/tag-filter.js` (new) on the Songs screen and in the song picker, the count and the no-match texts (`ui/views/songs-view.js`), the search placeholder (`ui/components/search-field.js`) | hard — new component, open design | [songs.md](../../product/specs/songs.md#song-tags-m203), [setlists.md](../../product/specs/setlists.md#choose-songs-song-picker) | done | [#275](https://github.com/besnik/setlist/pull/275) |
| T-178 | **Tags: the field of the song form** (*Tags in the song form*) — prototype first (2–3 variants): `ui/components/tag-field.js` (new), `ui/screens/song-form-screen.js`, the draft in `ui/song-draft.js`; suggestions, messages, unsaved changes | hard — new component, open design | [songs.md](../../product/specs/songs.md#song-tags-m203) | done | [#276](https://github.com/besnik/setlist/pull/276) |
| T-179 | **Tags: the row in the Song view** (*Tags in the Song view*): the quiet pill row of T-151 with "+N" in `ui/components/stage-song.js`, a tap sets the Songs screen's filter and opens it; not in play mode or print | standard — a planned look (T-151), uses T-177's filter state | [songs.md](../../product/specs/songs.md#song-tags-m203) | done | [#277](https://github.com/besnik/setlist/pull/277) |
