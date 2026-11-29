# M6 — Setlists

- **Status:** in-progress — spec and tasks proposed in [#80](https://github.com/besnik/setlist/pull/80)

## Goal

Build setlists for a gig or a rehearsal and put the songs in the right order.

## Try it

Create the setlist "Friday gig", add three songs, change their order, remove one, rename the setlist.

## Scope

- Setlists screen: list of setlists with the number of songs; create, rename, delete (songs stay in the library).
- Setlist detail: songs in order with number and key; add songs (picker with checkboxes), move up / down, remove.
- Add a song to setlists from the song list.
- Deleting a song removes it from all setlists.
- One sample setlist on the very first start.
- Bottom navigation: Songs / Setlists.

## Cleanup carried over

From the M3 end-of-milestone architecture check, approved by the CEO in chat (2026-11-26); moved here from M5 by the CEO in chat (2026-11-29).

| ID | Task | Spec | Status | PR |
|---|---|---|---|---|
| T-029 | `tools/check.js`: one shared helper that strips comments from source, instead of the same two regexes copied in 7 places (6 JS rules, 1 CSS rule); tests in `tests/tools` stay green. With the next new check rule | — | approved | — |

## Tasks

Spec: [setlists.md](../../product-specs/setlists.md). The CEO's agreements in chat (2026-11-29): a song at most once per setlist; a setlist has a name only; the Setlists screen lists the last changed first; Add to setlist is a button in the Song view; the song picker has a search, kept separate so it can grow (categories, tags); a song from a setlist closes back to the setlist; the tab bar only on the two list screens; tab switches replace the address; changes of a setlist on a separate Edit setlist screen; the sample setlist only on a new install. The notes from the M5 architecture check moved to the spec's *Notes for Design / Engineering*.

Order: T-050 and T-051 first (any order), then T-052, T-053, T-054, T-055, T-056.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-050 | Setlists saved on the device: database version 2 with the `setlists` store (upgrade from version 1 keeps the songs, adds no sample setlist), the sample setlist on a new install (`data/sample-setlists.js`), `readOrSamples` moved into `data/database.js`, `domain/setlists.js` (type, name rules, validation, order, pure operations), `data/setlist-repository.js`, and `deleteSong` removing the song from all setlists in one transaction. Unit tests of the domain; e2e for the new install, the upgrade from version 1, a damaged setlist, refused storage and a song deleted from a setlist. No visible change. The warning for damaged setlists is logged by the Setlists screen (T-052), as the Songs screen does for songs | hard — stored data, upgrade and a shared contract | [Saved on the device](../../product-specs/setlists.md#saved-on-the-device), [Sample setlist](../../product-specs/setlists.md#sample-setlist), [Deleting a song](../../product-specs/setlists.md#deleting-a-song) | done | [#81](https://github.com/besnik/setlist/pull/81) |
| T-051 | Song search as its own module: `domain/song-search.js` (query object, `matchesSong`, `searchSongs`, `foldText` moved from `domain/songs.js`) and `ui/components/search-field.js`; the Songs screen uses both. Unit tests move with the code. No visible change | hard — shared contract, built to be extended (CEO) | [Notes](../../product-specs/setlists.md#notes-for-design--engineering), [Search](../../product-specs/songs.md#search) | done | [#82](https://github.com/besnik/setlist/pull/82) |
| T-052 | Tab bar and Setlists screen: `ui/components/tab-bar.js` on the Songs and Setlists screens (switch replaces the address, each screen keeps its state), route `#/setlists`, `screens/setlists-screen.js` + view + styles, create with the name question (`components/name-dialog.js`, `ui/dialogs.js` extended for a form that stays open on an error). E2e for the navigation, the list order, the counts, create and a failed create. Until T-053 brings the Setlist screen, a row does not open and a created setlist shows at the top of the list | hard — new screen, shared components and a change of `ui/dialogs.js` | [Navigation](../../product-specs/setlists.md#navigation-m6), [Setlists screen](../../product-specs/setlists.md#setlists-screen), [Create](../../product-specs/setlists.md#create) | done | [#83](https://github.com/besnik/setlist/pull/83) |
| T-053 | Setlist screen: route `#/setlist/<id>`, `screens/setlist-screen.js` + view + styles, back button, the song rows with positions, the Setlists screen's rows open the setlist and Create opens the new setlist as a new history entry (T-052 left both out), open a song and the Song view closing rule (tech debt *Song view closing*: Song view, Edit → Save and Delete from a setlist), the name shown as plain text, the app updated in another tab. E2e for each rule. The Add songs and Edit buttons come with the screens they open (T-055, T-054); the screen makes no changes, so it has no failure message (spec corrected) | hard — new screen and a change of the Song view's closing | [Setlist](../../product-specs/setlists.md#setlist); *Save fails*, *The app was updated in another tab* and *Security* in [Saved on the device](../../product-specs/setlists.md#saved-on-the-device) | done | [#84](https://github.com/besnik/setlist/pull/84) |
| T-054 | Edit setlist screen: route `#/setlist/<id>/edit`, `screens/setlist-edit-screen.js` + view + styles, the Edit button on the Setlist screen (T-053 left it out), row buttons component, move up / down and remove saved at once (focus and scroll rules), rename with the name question, delete, a setlist deleted in another tab, a failed change. E2e for each rule | hard — new screen and a new shared component (row buttons) | [Edit setlist](../../product-specs/setlists.md#edit-setlist), [Save fails](../../product-specs/setlists.md#saved-on-the-device) | done | [#85](https://github.com/besnik/setlist/pull/85) |
| T-055 | Song picker: route `#/setlist/<id>/add`, `screens/song-picker-screen.js` + view + styles, the Add songs button on the Setlist screen (T-053 left it out), checkbox row and bottom action bar components, the search from T-051, Done applying the selection (order rules, limit of 500, deleted songs left out), a failed Done. E2e for each rule | hard — new screen | [Choose songs](../../product-specs/setlists.md#choose-songs-song-picker) | done | [#86](https://github.com/besnik/setlist/pull/86) |
| T-056 | Add to setlist from the Song view: the button at the end of the song and its question with checkbox rows (`setSongSetlists`). E2e for add, remove, no setlists and a failed save | standard — one question on an existing screen, built from the T-050 and T-055 parts | [Add to setlist from a song](../../product-specs/setlists.md#add-to-setlist-from-a-song) | in-progress | [#87](https://github.com/besnik/setlist/pull/87) |

## Out of scope

Drag-and-drop reordering, sets within a setlist, durations, sharing.
