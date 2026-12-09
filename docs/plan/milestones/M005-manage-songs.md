# M005 — Manage songs

- **Status:** done — spec, ADR P-0009 and tasks approved ([#57](https://github.com/besnik/setlist/pull/57), CEO 2026-11-28); T-039–T-049 and T-030 done

## Goal

The musician's own songbook: type in or paste a song, save it, edit it, delete it — and after closing the app everything is still there.

## Try it

Paste a song from the web into a new song, close the app, open it again: the song is there. Edit it, then delete it.

## Scope

Songs saved on the device (IndexedDB, sample songs only on the first start); one song form for add and edit with help next to Format and Notation; delete with a question; a question before leaving unsaved changes; a notice when a newer app version takes over the storage in another tab; every field treated as possible attack input (escaping on output, field checks on save and read, a Content Security Policy). Spec: [songs.md — Manage songs](../../product/specs/songs.md#manage-songs-m005), UX: [Manage songs (M005)](../../product/specs/songs.md#manage-songs-m005-1), components: [design guidelines — Components (M005)](../../product/design/guidelines.md#components-m005). Decisions: [ADR P-0009](../../product/decisions/P-0009-song-storage.md) (storage), [ADR P-0008](../../product/decisions/P-0008-song-format.md) amendment (notation `unknown`).

## Key decisions

Not recorded in ADR P-0009 or the spec:

- The "?" help is one small component that takes its content from outside, so other screens can reuse it; no options "for the future" (CEO, 2026-11-28).
- The iPhone note (Safari and the home-screen app keep separate data) lives in the README, later in the user guide (M009); sync between devices would remove the problem (CEO, 2026-11-28).
- Backup stays in M008 (CEO, 2026-11-28).
- No trash or undo for deleted songs; remembering deleted songs comes with sync, where it is needed (CEO, 2026-11-28).
- T-048 and T-049 were added by the CEO in chat (2026-11-29) after flaky e2e tests in CI.

## Tasks

Approved by the CEO with the spec PR [#57](https://github.com/besnik/setlist/pull/57) (2026-11-28); T-048 and T-049 in chat (2026-11-29).

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-039 | Songs saved on the device: `data/database.js` (IndexedDB, seed on the first start, `onOutdated`), `data/song-repository.js` and the field rules in `domain/song-fields.js`; `createdAt` / `updatedAt` and the notation `unknown`; damaged records skipped and logged without content. Unit tests of the field rules; e2e for the seed, a write that survives a reload, a damaged record and refused storage. No visible change | hard — new module and storage contract (stored data, ADR P-0009) | [Saved on the device](../../product/specs/songs.md#manage-songs-m005) | done | [#64](https://github.com/besnik/setlist/pull/64) |
| T-040 | Content Security Policy in `index.html`. E2e: no violation on any screen, the service worker, manifest and fonts still load, an injected inline script does not run | hard — security-sensitive | [Security](../../product/specs/songs.md#manage-songs-m005) | done | [#65](https://github.com/besnik/setlist/pull/65) |
| T-041 | Dialog and help components (`ui/components/dialog.js`, `help-button.js`, `ui/dialogs.js`) and the M005 components and tokens in the styles. Unit tests of the markup (content escaped) | hard — new shared components and a side-effect module | [Components (M005)](../../product/design/guidelines.md#components-m005) | done | [#66](https://github.com/besnik/setlist/pull/66) |
| T-042 | Add a song: route `#/new`, the Add button, the song form screen and view, history state `{ index, from }` and `navigation.replace()` in the router. Unit tests of the view and routes; e2e for add → reload, the field errors, a quota error that keeps the text, the help, 320 px and attack strings | hard — new screen; router change; renders user input | [Add](../../product/specs/songs.md#manage-songs-m005), [Song form](../../product/specs/songs.md#manage-songs-m005) | done | [#67](https://github.com/besnik/setlist/pull/67) |
| T-043 | Edit a song: Edit button in the Song view, route `#/song/<id>/edit`, the id line. Unit test of the id line; e2e for edit → reload, the history after Save, a no-change save and a song deleted in another tab | standard — reuses the form | [Edit](../../product/specs/songs.md#manage-songs-m005) | done | [#68](https://github.com/besnik/setlist/pull/68) |
| T-044 | Delete a song with the delete question, and the empty songbook. E2e for delete → reload, Cancel, a sample song that stays deleted, the empty state | standard — reuses the dialog and the repository | [Delete](../../product/specs/songs.md#manage-songs-m005) | done | [#69](https://github.com/besnik/setlist/pull/69) |
| T-045 | Unsaved changes: the leave guard in `ui/router.js`, the Discard question, Back while a dialog is open, `beforeunload`. E2e for every way out, with and without changes | hard — changes the shared router contract | [Unsaved changes](../../product/specs/songs.md#manage-songs-m005) | done | [#70](https://github.com/besnik/setlist/pull/70) |
| T-046 | The app was updated in another tab: `ui/update-notice.js` wired to `onOutdated`. E2e with a second page that opens a higher database version | standard — small module; light QA (offline and updates) | [The app was updated in another tab](../../product/specs/songs.md#manage-songs-m005) | done | [#71](https://github.com/besnik/setlist/pull/71) |
| T-047 | Attack strings sweep: one e2e spec saves known attack strings into every field and checks every screen and the questions (shown as text, no element, no browser dialog, no CSP violation); a unit test of `validateSong` with the same strings | standard — tests only | [Security](../../product/specs/songs.md#manage-songs-m005) | done | [#73](https://github.com/besnik/setlist/pull/73) |
| T-048 | Dialogs settle at once: every close made by `ui/dialogs.js` settles its question in the same moment, the late `close` event only a close the browser makes by itself. E2e with a delayed `close` event | standard — one module; light QA | [Unsaved changes](../../product/specs/songs.md#manage-songs-m005) | done | [#74](https://github.com/besnik/setlist/pull/74) |
| T-049 | The delete-song e2e test waits for the Songs screen's address instead of reading it once (webkit CI). Test only; the app was right | standard — one test | [Delete](../../product/specs/songs.md#manage-songs-m005) | done | [#78](https://github.com/besnik/setlist/pull/78) |

## Cleanup carried over

From the M003 end-of-milestone architecture check (CEO, 2026-11-26).

| ID | Task | Spec | Status | PR |
|---|---|---|---|---|
| T-030 | One shared "Unknown artist" fallback (`ui/components/artist-name.js`) for the song list and the Song view, before M006 and M007 add more rows and headers | — | done | [#76](https://github.com/besnik/setlist/pull/76) |

T-029 (approved, not done) moved to [M006](M006-setlists.md#cleanup-carried-over) (CEO, 2026-11-29).

## End-of-milestone architecture check

Engineering lead, 2026-11-29: the structure holds and `ARCHITECTURE.md` matches the code (three small docs fixes made in the close PR). No new cleanup tasks; its notes for the M006 spec were built in M006 and are described in `ARCHITECTURE.md`. CEO question on a simpler leave guard: estimate recorded in [tech-debt.md](../tech-debt.md) (leave guard); the lead recommends keeping today's guard and designing the M006 screens so they need none.
