# M006 — Setlists

- **Status:** done — spec and tasks approved ([#80](https://github.com/besnik/setlist/pull/80), CEO 2026-11-29); T-050–T-056 done

## Goal

Build setlists for a gig or a rehearsal and put the songs in the right order.

## Try it

Create the setlist "Friday gig", add three songs, change their order, remove one, rename the setlist.

## Scope

Bottom navigation (Songs / Setlists); the Setlists screen with create; the Setlist screen (songs in order, opened one by one); the Edit setlist screen (move up / down, remove, rename, delete — saved at once); the song picker with search; Add to setlist from the Song view; deleting a song removes it from all setlists; one sample setlist on a new install; setlists saved on the device (database version 2). Spec: [setlists.md](../../product/specs/setlists.md), components: [design guidelines — Components (M006)](../../product/design/guidelines.md#components-m006). Storage follows [ADR P-0009](../../product/decisions/P-0009-song-storage.md) (no new ADR).

## Key decisions

The CEO's agreements in chat (2026-11-29) are spec rules now (a song at most once per setlist, a name only, last changed first, a separate Edit setlist screen, the tab bar only on the two list screens, tab switches replace the address, the sample setlist only on a new install). Not in the spec:

- The song search is its own module, built so later filters (categories, tags) are one more field of the query (CEO, 2026-11-29; described in `ARCHITECTURE.md`).

## Tasks

Approved by the CEO with the spec PR [#80](https://github.com/besnik/setlist/pull/80) (2026-11-29).

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-050 | Setlists saved on the device: database version 2 with the `setlists` store (the upgrade from version 1 keeps the songs and adds no sample setlist), the sample setlist on a new install, the setlist domain and repository, and deleting a song removing it from every setlist in one transaction. Unit tests of the domain; e2e for the new install, the upgrade, a damaged setlist, refused storage and a deleted song | hard — stored data, upgrade and a shared contract | [Saved on the device](../../product/specs/setlists.md#saved-on-the-device), [Sample setlist](../../product/specs/setlists.md#sample-setlist), [Deleting a song](../../product/specs/setlists.md#deleting-a-song) | done | [#81](https://github.com/besnik/setlist/pull/81) |
| T-051 | The song search moved into its own module (`domain/song-search.js`, query object) and a shared search field component; no visible change. Unit tests moved with the code | hard — shared contract, built to be extended (CEO) | [Search](../../product/specs/songs.md#search) | done | [#82](https://github.com/besnik/setlist/pull/82) |
| T-052 | Tab bar and the Setlists screen with create (the name question; `ui/dialogs.js` keeps a form open on an error). E2e for the navigation, the list order, the counts, create and a failed create | hard — new screen, shared components and a change of `ui/dialogs.js` | [Navigation](../../product/specs/setlists.md#navigation-m006), [Setlists screen](../../product/specs/setlists.md#setlists-screen), [Create](../../product/specs/setlists.md#create) | done | [#83](https://github.com/besnik/setlist/pull/83) |
| T-053 | The Setlist screen: its songs in order, opening a song, and the Song view's closing rule (Song view, Edit → Save and Delete from a setlist), which resolved the tech-debt entry *Song view closing*. E2e for each rule | hard — new screen and a change of the Song view's closing | [Setlist](../../product/specs/setlists.md#setlist) | done | [#84](https://github.com/besnik/setlist/pull/84) |
| T-054 | The Edit setlist screen: move up / down and remove saved at once (focus and scroll rules), rename, delete, a setlist deleted in another tab, a failed change. E2e for each rule | hard — new screen and a new shared component (row buttons) | [Edit setlist](../../product/specs/setlists.md#edit-setlist) | done | [#85](https://github.com/besnik/setlist/pull/85) |
| T-055 | The song picker: checkbox rows, search, the bottom action bar, Done applying the selection (order rules, limit of 500, deleted songs left out), a failed Done. E2e for each rule | hard — new screen | [Choose songs](../../product/specs/setlists.md#choose-songs-song-picker) | done | [#86](https://github.com/besnik/setlist/pull/86) |
| T-056 | Add to setlist from the Song view: the button and its question with checkbox rows (full setlists disabled). E2e for add, remove, no setlists, a deleted setlist and a failed save | standard — one question on an existing screen | [Add to setlist from a song](../../product/specs/setlists.md#add-to-setlist-from-a-song) | done | [#87](https://github.com/besnik/setlist/pull/87) |

## Cleanup carried over

T-029 (approved, not done: one shared comment-stripping helper in `tools/check.js`) moved to [M007](M007-play-mode.md#cleanup-carried-over) with the M006 close.

## End-of-milestone architecture check

Engineering lead, 2026-11-29: the structure holds and `ARCHITECTURE.md` matches the code (two small docs fixes made in the close PR). One new cleanup task for M007, approved by the CEO (2026-11-29): T-057, one shared failure message instead of four copies. Its notes for the M007 spec (share the Song view's sheet and font size parts with play mode, the play address, editing the current song, swipe as its own module) were used in M007: see [play-mode.md](../../product/specs/play-mode.md) and `ARCHITECTURE.md`.
