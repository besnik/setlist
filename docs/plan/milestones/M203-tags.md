# M203 — Song tags

- **Status:** not started — only the outline is written (CEO, 2026-12-15). **Phase 2** (friends; [roadmap](../roadmap.md#phases)). The analysis, the spec, the ADR and the tasks are made when the milestone starts.
- **Spec:** changes to [songs.md](../../product/specs/songs.md), the song format, [import-export.md](../../product/specs/import-export.md) and [sync.md](../../product/specs/sync.md).
- **ADR:** probably one: a new field of the song touches the song format ([P-0008](../../product/decisions/P-0008-song-format.md)), the file format and the sync merge.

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

## Questions for the analysis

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

The tag tasks get IDs when the CEO approves the spec.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-175 | **One default notation** (cleanup proposed by the M202 architecture review, approved by the CEO, 2026-12-17): the default notation of a new song (`german`) becomes one constant in `domain/songs.js`, used by `NEW_SONG` of the song form and by `tools/song-report.js`; no change of behavior; the row of [tech-debt.md](../tech-debt.md) goes in the same PR | standard — one constant, two users | — | approved | |
