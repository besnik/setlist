# Architecture

Setlist is an offline-first Progressive Web App. All data lives on the user's device; there is no backend.
Decisions behind this page: [ADR P-0004](docs/product/decisions/P-0004-tech-stack-and-architecture.md) (stack and architecture), [ADR P-0005](docs/product/decisions/P-0005-dev-tooling-tests-and-deployment.md) (tooling, tests, deployment), [ADR P-0006](docs/product/decisions/P-0006-screens-views-and-components.md) (screens, views and components).

## Technical constraints

- **No build step.** The app runs straight from its source files in a browser.
- **Native ES modules.** Every module imports what it uses (golden principle *Explicit dependencies, no global state*).
- **No runtime dependencies, no CDN.** The app uses only the platform and small helpers of our own. Fonts and all other assets are served by the app.
- **No screen reader support** ([P-0012](docs/product/decisions/P-0012-no-screen-reader-support.md)): native, semantic HTML; ARIA only where the app's behavior or its tests need it (e.g. a name of an icon-only button), no descriptions, live regions or other screen-reader-only work.
- **Supported browsers:** current Chrome and Edge (Windows, Android) and Safari (iPhone). Firefox should work but is not tested.

## Repository layout

The repository holds **isolated parts**, one top-level folder each. Parts never import each other's code; the only exception is the app's pure `domain` layer, which other parts may import (e.g. a tool reusing the song parser). Importers and converters of data are not parts of this repository: they live in the CEO's private scripts repository (golden principle *The app shows and plays*).

```
app/                  the PWA — published at / on Cloudflare Workers and in development
  index.html
  sw.js               service worker: offline use and updates (outside the layers)
  theme-start.js      the chosen theme before the first picture (outside the layers, see "Theme")
  src/
    domain/           pure logic: no DOM, no storage, no browser APIs
    data/             storage and seed data — the only code that touches storage
    ui/               screens/, views/, components/, router (see "Screens and routing")
    main.js           start-up: wires the layers together
  styles/             design tokens (tokens.css), fonts (fonts.css), base styles (base.css), shared components (components.css), one file per screen, the print layout of a song (print.css, media="print")
  assets/             fonts (assets/fonts/), app icons (assets/icons/)
  manifest.webmanifest  web app manifest (install; its id, scope and start_url are permanent)
tests/app/unit/       unit tests (domain logic, pure ui modules)
tests/app/e2e/        end-to-end tests (browser)
tests/app/fixtures/   test data shared by the e2e tests and for trying the app by hand (Setlist files to import)
tests/tools/          tests of the development tools
tools/                development tools for the whole repository (dev server, check, build of the published folder)
docs/                 knowledge base (not deployed)
package.json          development commands and dependencies only
wrangler.jsonc        the Cloudflare Worker `setlist`: no code, it serves the folder tools/build.js assembles in _site/ (git-ignored)
```

Future parts get their own folder when they are needed, e.g. `guide/` (user guide after the MVP), `server/`. Folders are not created in advance.

## Layers of the app

```
main.js  →  ui  →  data  →  domain
```

- Imports only point to the right; a layer may import any layer to its right (e.g. `ui` may use `domain` directly). `domain` imports nothing outside `domain`.
- Tests may import anything; `tools/` import nothing from `app/`.
- **Code of one outside provider lives in its own module or folder named after the provider** (CEO, 2026-12-14), e.g. `data/sync/google-drive.js`, later `data/sync/dropbox.js` or `data/sync/onedrive/`. Only there: the provider's name in code, its addresses, sign-in, API calls, types and error codes. The rest of the app knows only the shared contract (e.g. the sync connector contract, sync.md) and gets the provider's display name from the registry, so adding or removing a provider changes one module or folder and its registry entry.
- **domain** — fully unit-testable in Node. It holds:
  - data types (JSDoc)
  - validation (`song-fields.js`: the field limits, `cleanLine`, `songFieldErrors`, `validateSong`, and `cleanFields`, `fieldsOf`, `sameFields` — the form's saved fields and "nothing changed")
  - the readers of the song formats (`chords.js` for `plain`, `chordpro.js` for `chordpro`: text in, blocks out, no HTML; each also changes the chords of its format — `chordLineParts` keeps the columns of a `plain` chord line, `mapChordProChords` changes the chords of `chordpro` blocks — the one place of that rule for what `chordDisplay` shows)
  - the one chord pattern (`chord-name.js`: reads a chord into root, accidental, rest and bass, and writes it back — German spelled names such as `Es` and `Fis` are read as their letter and accidental and written back as spelled; used by `chords.js`, the transposer and the chord notation of M010)
  - transposition (`transpose.js`: whether a song can be transposed and its own transposition, the key table with sharps or flats, the new key, moving one chord (`transposeChord`), and which chords can be read in the song's notation (`readableChord`, the one ambiguity rule, also used by the chord notation and `unreadable-chords.js`); the stored text is never changed)
  - the chord notation (`chord-notation.js`: the values of the setting, the converter of one chord and of the key — only `B` and `H` change, and German spelled names (`Es`, `Fis`) are written with `b` and `#` in either notation; ambiguous chords and songs with the notation `unknown` stay as written — and `chordDisplay`, the one place that composes what is shown: the transposition first, then the conversion; the screens read the setting when they load and pass it to the views, components never read it)
  - setlists (`setlists.js`: the `Setlist` type, name rules, `validateSetlist`, the order of the Setlists screen, pure operations on a setlist's songs, the song play mode shows after a delete (`songAfterDelete`))
  - songs (`songs.js`: the `Song` type, `sortSongs`, the count label, the transposition field — `songTranspose` (−11…+11, a bad value counts as 0) and `stepTranspose` (wraps to 0 past ±11))
  - the font size (`font-size.js`: its steps and limits)
  - the theme (`theme.js`: the values Automatic / Light / Dark, the default and `isTheme`)
  - columns on a wide screen (`columns.js`: the choice, how many columns of a song fit, the grouping of lines into blocks a column never splits)
  - the place where a setlist was left in play mode (`resume.js`: reading what is stored, the 12-hour lifetime, the song to continue with)
  - the time of a change (`change-time.js`: `SAMPLE_TIME`, the fixed old time of the samples, and `changeTime(now, ...stored)` — the clock, or 1 ms after the latest stored time, so a new change time is always later than the stored one, also with the clock behind; sync.md, M104)
  - the backup reminder (`backup-reminder.js`: reading the stored state, a change, a backup and Not now, whether it is due — 30 days, 7 days put off — and its title)
  - the Setlist file, the import plan and the export file names (see "Import and export")
  - the sync file (`sync-file.js`: `writeSyncFile(library, writtenAt)` and `readSyncFile(text)` — a Setlist file of version 1 with `syncVersion` and the deletion marks `deleted`; a newer `syncVersion` or `fileVersion` is refused (`newer-version`), and one record or mark it cannot use, or an id twice, makes the whole file `damaged`, because sync writes the file back and must not drop what it does not understand. The record fields are pinned to `SYNC_VERSION` by a unit test: a new field of a song, setlist or mark raises it; sync.md, M104)
  - the merge of a sync (`sync-merge.js`: `mergeLibraries({ device, cloud, base, choices, now, newId })` → the conflicts, and once each has a choice the writes on the device, the cloud library to write, the new base and the counts; per song and setlist a record, a deletion mark or nothing on each side, compared by time with what was remembered at the last sync; damaged records on the device are left out; sync.md, M104)
  - the header of a ChordPro text and the autofill of the New song form (`song-header.js`: the fields of the header and the detected format; `song-autofill.js`: which fields a pasted text fills — empty ones and those autofill filled before, never one changed by hand)
  - feedback by e-mail (`feedback-mail.js`: the contact address — a placeholder until the CEO decides — the URLs of the homepage, the documentation (empty until the page exists) and the source code, and the mailto address of the contact address with the version and the browser; About screen, settings.md, M101)
  - the AI prompt (`ai-prompt.js`: the prompt of the New song form, word for word the one of the contract [ChordPro for Setlist](docs/product/chordpro-contract.md); a unit test compares them)
  - a YouTube link (`youtube.js`: the video id from a link, the embed and watch addresses)
  - chords the app cannot read (`unreadable-chords.js`: a song's unreadable chords, an ambiguous key, whether the other notation fixes them)
  - the song search (`song-search.js`: the query object `SongQuery` — `{ text }` today, a later filter such as tags is one more field — `matchesSong`, `searchSongs` and `foldText`; one rule for every place that searches songs, so callers keep a query object and never match fields themselves)
- **data** — repositories. Validate everything read from storage (golden principle *Validate at the boundary*). Functions are asynchronous (return promises).
  - `database.js` — the app's database on the device ([ADR P-0009](docs/product/decisions/P-0009-song-storage.md)): IndexedDB `setlist`, stores `songs` and `setlists` (key `id` in both), and for sync (M104) `deleted` (deletion marks `{ kind, id, deletedAt }`) and `syncBase` (`{ kind, id, updatedAt }` as last synced), both keyed by `[kind, id]`; the only code that touches IndexedDB.
    - It owns the **data version** (the database version: 1 songs, 2 setlists, 3 deletion marks and the sync base): a change of the stored shape raises it and converts the old records in `onupgradeneeded`, in one transaction. The upgrades from 1 and 2 only add empty stores.
    - The upgrade from no database (a new install) writes the sample songs and the sample setlist — the only time they are written by themselves, so a deleted one never comes back; the second, explicit time is Reset data (`resetLibrary` below).
    - Both write them through `writeSamples(put)`, the one function that writes the sample records (`sampleRecords()`, also the samples in memory of the repositories), added and changed at the fixed old time `SAMPLE_TIME` (2000-01-01, sync.md), so the two never differ.
    - Promise wrappers `getAll`, `get`, `put`, `remove` (a write resolves when its transaction completes) and `change(stores, work)`: reads and writes over several stores in one transaction, all saved or none (`work` may await only that transaction's requests — `get`, `getAll`, `getAllKeys`, `put`, `remove`, `clear` — or IndexedDB commits it early). `put` and `remove` are `change` of one store.
    - **Deletion marks** (sync.md, M104): a `remove` of a song or setlist that is stored also writes its mark, its time later than the record's last change (`changeTime`); a `put` of a song or setlist drops the mark of its id — an id is a record or a mark, never both. `change` adds the `deleted` store to its scope by itself whenever it covers songs or setlists, so no repository can forget a mark. `clear` writes no marks. A sync's `remove(store, id, deletedAt)` writes the cloud's mark with its own time, also when nothing is stored.
    - It also holds what both repositories share: `readOrSamples(read, fallback)` (the samples in memory when storage is refused) and `askToKeepData()` (persistent storage, after a save).
    - After every saved write — `put`, `remove`, and `change` when its work wrote anything — it calls `markDataChanged()` of `settings-repository.js` for the backup reminder (import-export.md, M101): one place, so no write of a repository can forget it; the samples of the upgrade are no change, and an import that saved nothing makes no write, so it is no change either. The one opt-out is `change(…, { quiet: true })`: a sync that received no change (sync.md, "Other features with sync").
    - On `versionchange` (a newer app version in another tab) it closes the database and calls the `onOutdated` callbacks; an open that fails with `VersionError` (the data already belong to a newer app version) does the same, once per app run. `main.js` wires `onOutdated` to `ui/update-notice.js`, the notice bar with Reload above every screen, and closes the error message (`ui/error-notice.js`) first.
    - Expected failures reach callers by `error.name`, listed in `STORAGE_FAILURES`: `StorageUnavailableError` (made here when the database cannot be opened), `SecurityError`, `QuotaExceededError`, `InvalidStateError` (closed after `versionchange`, or data of a newer version).
  - `song-repository.js` — songs: `listSongs()` → `{ songs, skipped }`, `getSong(id)`, `addSong(fields, { importedAt })` (the date of import only for a Source filled by the New song form's autofill; id `crypto.randomUUID()`, which needs a secure context: on a phone, adding a song works on the deployed site, not through the dev server's LAN address), `updateSong(id, fields)` (a `put`, so a song deleted in another tab is saved again; keeps `createdAt`, `importedAt` and the transposition), `setSongTranspose(id, shift)` (the stored shift and the time of the last edit, in one transaction; a song deleted meanwhile resolves with `null` and is not saved again), `deleteSong(id)`. Every record read goes through `validateSong` (`domain/song-fields.js`), so views trust the `Song` type; a damaged record is left out and stays stored. The data layer has no log, so `listSongs` returns how many it `skipped` and the Songs screen logs that number (no content). Every write is checked with `songFieldErrors` and `validateSong` first. When storage is refused (`StorageUnavailableError`, `SecurityError`), reads fall back to the sample songs in memory and writes reject with the failure's name; a database closed after `versionchange` or of a newer version makes reads reject too (not the sample songs in place of the user's). An update never overwrites a damaged stored record. After a save it asks for persistent storage (`navigator.storage.persist()`, not awaited). `deleteSong` also takes the song out of every setlist in the same transaction (not a change of those setlists: their changed time stays).
  - `setlist-repository.js` — setlists, built the same way: `listSetlists()` → `{ setlists, skipped }`, `getSetlist(id)`, `addSetlist(name)`, `renameSetlist(id, name)`, `setSetlistSongs(id, songIds)`, `deleteSetlist(id)`, `setSongSetlists(songId, setlistIds)`. Every record read and written goes through `validateSetlist` (`domain/setlists.js`). A change reads and writes the setlist in one transaction: a setlist deleted meanwhile resolves with `null` and is not saved again, a change that changes nothing is not written, and ids of songs that no longer exist are left out. A setlist stores only song ids; the views look the songs up (`setlistSongs`), so a missing song is simply left out; counts, positions and the picker's checked songs come from the songs shown, never from the stored `songIds`. Without storage, reads show the sample setlist (`sample-setlists.js`).
  - Every repository write of an existing song or setlist sets its change time with `changeTime(now, stored.updatedAt)` (an edit of a song deleted meanwhile: also after its mark's time).
  - `library-repository.js` — the songbook as a whole, for import and export: `readLibrary()` → `{ songs, setlists }`, every good record (validated as above, damaged ones left out); `previewImport(file)` → the `ImportPlan` against the stored data as they are, nothing saved (for the conflict question); `saveImport(file, choice)` → the saved `ImportPlan`: in one `change` over both stores it reads the stored records and keys, plans the import (`domain/import-plan.js`) and writes the plan's records, each checked by `validateSong` / `validateSetlist` and never over a damaged stored record (either is a bug: it throws and the whole import is aborted). A record an import saves under the id of a deletion mark gets a change time later than the mark (sync.md, "Other features with sync"). `forgetSyncBase()` (Disconnect) clears the sync base alone, as no change for the backup reminder. `resetLibrary()` (Reset data, settings.md): in one `change` it `clear`s the songs and setlists — damaged records too — the deletion marks and the sync base, and writes the samples with `writeSamples`. For sync (sync.md, M104): `readSyncInput()` reads the device's side of the merge in one transaction — the good records, the deletion marks, the ids of the damaged records, the base, and a stamp of everything stored — and `applySync(result, input)` saves the merge's result in one transaction (records, marks with the cloud's times, the base replaced), but only while the stamp is the same (an edit in another tab meanwhile: it saves nothing and resolves with false); afterwards it makes play mode forget its places in the deleted setlists. It never falls back to the sample songs: refused, full or closed storage rejects with the failure's name, so a backup never holds the samples in place of the user's songs, an import is never matched against them and a failed reset changes nothing.
  - `sync/` — sync with the user's own cloud (sync.md, ADR P-0014, M104), the data layer's only network I/O:
    - `connectors.js` — the connector contract (sign-in, read and write of the one sync file), the registry of providers `CONNECTORS` and `worksAt(connector, origin)` (sync only at the addresses a provider's sign-in is registered for). Each provider is one module or folder named after it. It re-exports the errors of `sync-error.js` (`SyncError` with a `code`: `syncError`, `syncErrorCode`), which live apart so that a connector and the registry do not import each other.
    - `google-drive.js` — the first provider, and the only file with Google's name, addresses, sign-in and API (`createGoogleDrive(parts)`, `GOOGLE_DRIVE`): the token flow by a redirect (a random `state` and the 1-hour token with its expiry in `sessionStorage` only, never logged; the answer is taken out of the address before it is read; no client secret, the public client id and the registered origins are constants), and one file `setlist-sync.json` in `appDataFolder` (scope `drive.appdata`): its revision is `<file id>:<version>`, a write checks the version right before the upload, the first write is one multipart request, of two files of the same name the oldest is used and the others are deleted after a write. Every request `cache: 'no-store'`; Drive's answers become `SyncError` codes (401 forgets the token: `sign-in-needed`; 403 by its reason: `cloud-full`, `denied` or `unavailable`; 413 `too-big`; no network: `offline`). The browser's parts can be passed in, so unit tests fake Drive.
    - `sync-state.js` — the connected provider, its account and the time of the last sync, in `localStorage` under `setlist.sync`, read afresh each time (`sharedText` of `settings-repository.js`).
    - `sync-run.js` — `syncNow(connector, ask)`, the steps of Sync now: offline check, sign-in, read and check the cloud file, read the device, merge, ask the conflicts (the UI's `ask`), save on the device, write the cloud file; another try when the cloud file or the device changed meanwhile (three at most), one run at a time across tabs (Web Locks). It returns how it ended (`synced` with the counts, `signing-in`, `cancelled`, `failed` with a reason the UI words) and never throws for an expected failure. Its parts (library, clock, lock) can be passed in, so unit tests run it with a fake connector.
  - `app-version.js` — registers the service worker and reads the version of the stored app (see "Offline and updates").
  - `settings-repository.js` — the device's preferences (the font size of the song text, the choice of one column or columns, *Show videos in play mode* (`getPlayVideo`, `setPlayVideo`), the *Chord notation* (`getChordNotation`, `setChordNotation`; its values in `domain/chord-notation.js`), the *Theme* (`getTheme`, `setTheme`, key `setlist.theme`, read by `theme-start.js` too; its values in `domain/theme.js`; see "Theme"), and per setlist the song play mode showed last with its time: `getResume`, `setResume`, rules in `domain/resume.js`: valid and under 12 hours old; `forgetResumes` drops every place, in storage and in memory, after Reset data — the other preferences stay; `forgetResumesOf(setlistIds)` drops the places of setlists a sync deleted; and the state of the backup reminder under `setlist.backup`: `getBackupState`, `markDataChanged`, `setBackedUp`, `setBackupSnoozed`, `forgetBackupState` (after Reset data), rules in `domain/backup-reminder.js`; the places and the backup state are read afresh each time through `sharedText`, so another tab's change counts at once) in `localStorage`: enough for a few small values, not for songs. One keyed helper (`preference`) serves every single-value preference: it validates what it reads (falls back to the default) and never throws when storage is not allowed — the value is then kept in memory while the app is open.
- **ui** — views are functions *state → HTML* built with our own `html` tagged template (`ui/html.js`), which escapes every value by default; only its `render()` writes HTML into the page. One delegated listener per event type (`ui/events.js`) maps `data-action` attributes to actions; key presses not tied to an element (Escape) go through `onKeys` in the same module.
- **Screens and routing** — see the next section.
- A service layer is added only when real cross-cutting logic appears.

## Screens and routing

Decision: [ADR P-0006](docs/product/decisions/P-0006-screens-views-and-components.md).

```
app/src/ui/
  html.js, events.js  safe rendering; delegated events and keys
  dialogs.js          opens a dialog (components/dialog.js) as a modal and resolves with the chosen button;
                      answerDialog ends the question of a dialog of several steps (sync's conflicts)
  tabs.js             the tab bar's action (switch tabs by replacing the address), shared by the list screens
  log.js              the app's log (see "Errors and logging")
  stage.js            what every stage screen (Song view, play mode) does: the A− / A+ actions
                      (the size applied in place and saved), the Columns toggle and the column
                      layout (the longest line measured, the count from domain/columns.js, worked
                      out again on resize, font size and a new song) and the screen lock (wake-lock.js)
  transpose.js        what the key chip and the transpose panel of a stage screen do: open and
                      close the panel, save each −1 / +1 / Reset at once (setSongTranspose, taps
                      one after another), render the screen's song part again and put the focus
                      back; Escape inside the panel closes only it
  video.js            what the video block of a stage screen does: a tap puts the YouTube player
                      (components/video-block.js) in place of the box and focuses it; the button
                      follows navigator.onLine and the online / offline events while the screen
                      is shown
  unreadable.js       the warning chip and the unreadable chords panel of the Song view: open and
                      close the panel; the notation switch saves the notation (setSongNotation)
  song-draft.js       the draft of the song form (memory only, one in the app): the fields of a
                      form left by Back with unsaved changes, given back to the same form while it
                      opens with the same stored fields
  song-start.js       the start block of the New song form (components/start-block.js): a paste
                      that becomes the whole text of the Text field (input events insertFromPaste /
                      insertFromDrop, the selection remembered on beforeinput) fills the form from
                      its header (domain/song-autofill.js); tracks the fields filled by autofill and
                      those changed by hand, the status and the one step of Undo paste; Paste from
                      clipboard and Paste again read navigator.clipboard on the tap (after the
                      question Replace the text? when the form has text)
  ai-prompt.js        the AI prompt window of the start block (components/ai-prompt-dialog.js, the
                      text from domain/ai-prompt.js): opens it from the paste area's link; Copy to
                      clipboard calls clipboard.js on the tap, reads "Copied" for 2 s, or shows the
                      failure and selects the prompt; the window stays open
  clipboard.js        writeClipboard: navigator.clipboard.writeText inside a tap's handler, false
                      when refused (Copy to clipboard of the AI prompt, Copy address of About)
  sync-sign-in.js     coming back from a cloud's sign-in (sync.md): main.js awaits finishSyncSignIn()
                      before the router; each connector takes its answer out of the address, and
                      given there was one the app opens on #/settings; the answer (finished,
                      cancelled, not-finished) waits for the Sync section (takeSyncSignIn).
                      It never throws: a failing connector is logged and the app starts
  sync-flow.js        the Sync section of Settings (sync.md) on its card (components/sync-section.js):
                      Connect leaves for the sign-in; the answer the app came back with is the
                      connect (account, connection, first sync) or the sync that left for it;
                      Sync now runs data/sync/sync-run.js with both buttons disabled; refused
                      access and Disconnect forget the sync base, the connection and the tab's
                      sign-in (forgetSyncConnection, also after Reset data). The card is rendered
                      again after each step and its message line (a status region) filled after it;
                      busy() tells Reset data that a sync runs
  sync-conflicts.js   the conflict questions of a sync (sync.md, the run's ask): one dialog of the
                      Settings screen (components/sync-conflicts.js) stays open from the summary
                      to the last choice; resolves with a choice per conflict, or null (cancelled)
  swipe.js            a finger or pen moved sideways and lifted (pointer events): 60 px and more
                      sideways than up or down, a second finger cancels; the screen gives its
                      area `touch-action: pan-y pinch-zoom` (play mode: Next and Previous)
  wake-lock.js        keeps the screen on (Screen Wake Lock), started and stopped by a screen;
                      needs a secure context, so on a phone it works on the deployed site,
                      not through the dev server's LAN address; Chrome / Edge, Safari on
                      iPhone from iOS 16.4 (in a home-screen app from iOS 18.4)
  update-notice.js    the notice bar "The app was updated." with Reload (main.js wires it to onOutdated);
                      the page moves down by its height (--notice-height)
  error-notice.js     the dialog "Something went wrong" with Close and Reload, once per start
                      (main.js passes it to logUncaughtErrors; closed when the update notice shows)
  theme.js            applyTheme (data-theme on <html> and the theme-color metas) and startTheme,
                      awaited by main.js before the router (see "Theme")
  menu.js             opens a menu (components/menu.js) below its button as a modal <dialog> with a
                      clear backdrop (a tap outside does nothing else), its keys, and resolves with
                      the chosen item or null; placed in the page, so it scrolls with it
  library-actions.js  the More menus' actions: the list screens' (shared like tabs.js; each menu
                      shows its own export), the Setlist screen's and the Song view's; dispatches
                      each item to its flow (see "Import and export"), the exports Back up
                      everything (it saves the time of a sent backup for the backup reminder;
                      also the reminder card's Back up), Export setlist and Export song, and
                      Settings… (opens `#/settings`) and About Setlist (opens `#/about`)
  import-flow.js      the flow of Import file…: choose, check, ask about conflicts, save, result
  library-message.js  shows a message or question of the More menu's items in the place next to it
  files.js            send a file out: the share menu on a touch device, else a download;
                      choose a file to import (the file chooser) and read it as text
  routes.js           pure: address hash → route, song → address, the list screens' addresses; where a screen closes to (closeTo, goneTo) and what a missing record shows (missingTo)
  router.js           follows the address and shows one screen at a time
  screens/            one module per screen: state, actions, side effects
  views/              pure: state → HTML, one per screen
  components/         pure: small templates shared by views (artist name, key chip (plain, and the button form of the stage
                      screens), the transpose panel, song row, stage button, stage top bar,
                      the stage song (header, sheet chosen by format, source line), the plain and ChordPro song sheets, dialog, help button, search field, tab bar, name question, back button,
                      row buttons, checkbox row, bottom action bar, play bar, play icon, plus icon, failure message,
                      the menu and the More button, the link row (a whole-row link to a page with an "opens outside" icon; the About screen's Links), the words of the import messages, the Sync section's card and the words of its lines, the video block
                      (the box with its play button, the player and Open in YouTube), the unreadable chords
                      chip and panel, the start block of the New song form, the AI prompt window)
```

- **Routing** uses the URL hash: `#/song/<id>` (id encoded) is the Song view, `#/song/<id>/edit` its edit form, `#/new` the form of a new song, `#/setlists` the Setlists screen, `#/setlist/<id>` (id encoded) the Setlist screen, `#/setlist/<id>/edit` its Edit setlist screen, `#/setlist/<id>/add` its song picker, `#/play/setlist/<id>/<song id>` play mode of a setlist — the place named by song id, never by index, so a reload and Back keep it — `#/export` the Export songs screen, `#/export-setlists` the Export setlists screen, `#/settings` the Settings screen, `#/about` the About screen, anything else the Songs screen (the Songs tab links to `#/`). One screen object may serve two routes (the song form: `new-song` and `edit-song`; its `load` tells them apart). Links, Back, reload and the Android back gesture need no extra code.
- **A screen** is made by a factory (`createSongsScreen()`) and is `{ load?(route), show(root, data, navigation) }`. `load` returns the data or `null` for something that does not exist (the router then replaces the address with the one `missingTo(route)` in `routes.js` names — the Setlists screen's for an unknown setlist, play mode's own Setlist screen, else the Songs screen's — or with the screen's own `missing(route)` when it knows better, e.g. play mode's next song after a delete). `show` renders a view, registers the screen's actions (`delegate`, `onKeys`) and side effects, and returns `hide()`, which undoes them. A screen keeps its own state in memory (e.g. the search text and scroll position of the Songs screen); the router sets `history.scrollRestoration = 'manual'`, so screens set their scroll position themselves.
- **The router** calls `load`, then `hide()` of the old screen and `show` of the new one, and sets `data-screen` on the root (styles per screen). Data that arrives after a newer address is dropped. `navigation` tells the screen where it came from (`from`) and lets it go `back()`, `home()`, `replace(hash)` (a new address in place of the current history entry, e.g. a saved new song's Song view in place of the form; the same address shows the screen again with fresh data, e.g. after an import; it resolves once the screen is shown), `update(hash)` (a new address in place of the current entry while the screen stays and shows the new place itself, e.g. the next song in play mode: no load, no re-render, so a focused button keeps its focus; ignored once the address has moved on) or `open(hash)` (a new history entry, like a link, e.g. a created setlist).
  - **Where a screen closes to** is decided in one place, the pure functions `closeTo(route, from)` and `goneTo(route, from)` in `routes.js` (one table per screen, a table-driven unit test); the screen calls `navigation.close()` (its close or back button, Cancel, Escape, a Done that ends it) and `navigation.closeGone()` (what it was opened on is gone), and the router follows the answer: `back()` or `replace(hash)`.
  - Closing goes `back()` when there is a screen of the app to go back to (`from` not null: the Song view to the Songs screen or a setlist; the Setlist screen only when `from` is `setlists`, the Edit setlist screen, the song picker and play mode of a setlist only when `from` is `setlist`, Export songs only when `from` is `songs`, Export setlists only when `from` is `setlists`, the Settings and the About screen only when `from` is `songs` or `setlists`), else it replaces the address (the Songs screen, the Setlists screen), so the app never leaves to the previous website.
  - A saved song's form goes `back()` when it was opened from the Song view or play mode (`from` is `song` or `play-setlist`), so the form does not stay in the history.
  - A deleted song's form opened from play mode goes `back()` too: play mode's entry then shows the song next to the deleted one (its `missing`).
  - A deleted song's form goes `back()` to the song's Song view when it was opened from it: that entry loads `null` and becomes the Songs screen, so Back from there leads to where the Song view was opened from (e.g. a setlist).
  - Opened otherwise, it goes `home()`; the song's other entries then load `null` and show the Songs screen too.
  - A deleted setlist (or one deleted in another tab) leaves the Edit setlist screen and the song picker the same way: `back()` to the setlist's entry when it was opened from it (that entry loads `null` and becomes the Setlists screen, the setlist screens' `missing`), else `replace('#/setlists')` (`goneTo`); Reset data on the Settings screen leaves the same way for the Songs screen (`back()` only when `from` is `songs`).
- **Unsaved work** (the song form): the router never stops a screen from being left, and has no timers. A screen with unsaved work keeps it itself: `hide()` runs while the screen is still on the page, right before the next one is drawn, so the song form reads its fields there and keeps them as the draft (`ui/song-draft.js`) unless it was left by Save, Discard or Delete; the same form opened again shows the draft and asks once. The screen's own ways out (Cancel, Escape) ask its question before they call `navigation.close()`, and the screen adds and removes its own `beforeunload` listener for the browser's question on a reload. A screen that opens a question from a key press calls `preventDefault()` on it, or the browser closes the new dialog with the same press.
- **History state:** every entry the router shows carries `{ index, from }` in `history.state` — `index` counts the entries of the app's history, `from` is the screen shown before the entry was first opened. The state stays with the entry, so `from` is still right after Back, Forward and a reload; `replace` keeps it. An entry without it (a link, a typed address) gets the next index and the screen shown last.
- **Views and components are pure** (state in, HTML out): they import only `ui/html.js`, `ui/routes.js`, other views and components, and `domain/`, and use no browser globals — `npm run check` enforces it. They can be unit-tested in Node (risky ones are, e.g. the Song view; the rest through their screen's e2e flow).
- **Dialogs** are native `<dialog>` elements in the screen's markup: `components/dialog.js` builds the title, content and buttons (the safe choice first; it gets the focus — with `safeLast: true` the safe choice is the last button of the row, marked `data-dialog-safe` (when it is also the recommended one, e.g. Continue editing); with `stacked: true` the buttons stack and the safe choice is the last one, marked `data-dialog-safe`, and the whole dialog scrolls; its title has the focus (`autofocus`, `tabindex="-1"`), so it opens at its top — a focused last button would scroll it in WebKit), `components/help-button.js` a "?" button with its dialog (the button names it in `aria-controls`, its action is `open-help`). A button with `action` (e.g. Copy to clipboard of the AI prompt window) does not answer the question: it carries `data-action` for the screen and the dialog stays open. The screen opens one with `openDialog(dialog, opener)` from `ui/dialogs.js` (`opener` is the tapped button: Safari does not focus a clicked button), which resolves with the chosen button's value; Escape and a tap outside the dialog's rectangle (the backdrop and the dialog's padding share the same click target) resolve with the safe choice, and the focus returns to the element that had it. While a dialog is open, Escape does not reach the screen's `onKeys`. Every close made by `ui/dialogs.js` (a button, a tap outside, Escape, `closeDialogs`) settles the question in the same moment; the `close` event, which the browser fires later as a separate task, settles only a close the browser makes by itself (e.g. Android's back gesture). So a key press or a Back right after an answer never finds the question still open. `closeDialogs(root)` closes open dialogs with their safe choice; a screen calls it before it hides or re-renders the part that holds a dialog (a removed open dialog fires no close event, so its question would never settle).
- **More menu:** a screen with a More button shows it at the right of its heading and the More menu (`components/menu.js`, `moreMenu(items)`) with its own items, and registers the matching actions from `ui/library-actions.js`: the Songs and Setlists screens `LIBRARY_MENU_ITEMS` and `moreMenuActions(navigation, { onBackedUp })` (after an import it shows the screen again with `navigation.replace` of the same address; after a sent backup the Songs screen takes its backup reminder card away), the Setlist screen `SETLIST_MENU_ITEMS` and `setlistMenuActions(id, navigation)`, the Song view `SONG_MENU_ITEMS` and `songMenuActions(id, navigation)` (its button in the song header, `stageSong`'s `more`; play mode has none). One More menu per screen. The menu is a modal `<dialog>` opened by `openMenu` (`ui/menu.js`), so the screen's `closeDialogs(root)` closes it on hide and Back works as with a question; opening it adds no history entry.
- **Tab bar:** the Songs and Setlists screens include `components/tab-bar.js` in their views (not part of the router). Its tabs are links with the action `switch-tab`; each screen registers `tabActions(navigation)` from `ui/tabs.js`, which replaces the address (`navigation.replace`), so a switch adds no history entry. Each screen object lives as long as the app, so it keeps its own state (search text, scroll position) across switches.
- **A question with a form** (the name question, `components/name-dialog.js`): `openDialog(dialog, opener, { check })` calls `check(value)` for any choice but the safe one and closes only when it resolves true, so the screen can check and save the name first and, on an error or a failed save, fill the dialog's message parts (rendered into their own elements, the dialog is not rendered again) while it stays open. Choices made while `check` runs are dropped. Enter in a text field chooses the button marked `submit` (`data-dialog-submit`).
- **Changes saved at once** (the Edit setlist screen's row buttons, rename and delete; the transpose panel of the stage screens): nothing unsaved to keep; each change waits for the one being saved and then applies to the saved state, so quick taps are never lost or written over each other. Only the changed parts are rendered again (the list, the header line), so the page keeps its scroll position and the screen puts the keyboard focus back where the spec says.
- **A selection applied at once** (the song picker, Export songs, Export setlists): checking and unchecking only change the screen's state (an insertion-ordered `Set`, so newly checked songs keep the order they were checked in); Done saves once, through `applySelection` and `setSetlistSongs`. The search re-renders only the list from that state, so a checked song that is filtered out stays checked. No question and no draft: Cancel, Escape and Back drop the selection. Export songs works the same way but is its own screen and view, sharing only the components and `domain/song-search.js` with the song picker (the two may change apart); its Export reads the songs again (`readLibrary`) and sends the file out.
- **Styles** follow the same split: `styles/components.css` for shared components (also the page header and empty state of the list screens, and the tab bar), one file per screen (`songs-screen.css`, `song-screen.css`, `song-form-screen.css`, `setlists-screen.css`, `setlist-screen.css`, `setlist-edit-screen.css`, `song-picker-screen.css`, `play-screen.css` — play mode and its play bar, `export-songs-screen.css`, `export-setlists-screen.css`, `settings-screen.css`, `about-screen.css`), and `print.css` (loaded with `media="print"`: the paper of *Print song*, only on the Song view). The song row (Songs and Setlist screens; the Edit setlist screen and the checkbox row reuse its look without the link), the back button, the row buttons, the checkbox row (in the song picker, Export songs, Export setlists and the Song view's Add to setlist question), the bottom action bar (the song picker, Export songs, Export setlists; a button may be disabled), the More button and menu, the round button (the Rename button of Edit setlist, with the More button's look) and the stage parts (the stage top bar and button, the song header, sheet and source line — the Song view and play mode) are shared components.
- `main.js` only wires, in this order: `logUncaughtErrors(showErrorNotice)` (the boundary and its message), `onOutdated` → close the error message and show the update notice, `await finishSyncSignIn()` (the answer of a cloud's sign-in taken out of the address before anything else, `ui/sync-sign-in.js`), `await startTheme()`, then it creates the screens (and hands the Settings screen the list screens' `forget()` for after Reset data), starts the router, and after the first screen registers the service worker and logs the version — `npm run check` enforces it (no state, own functions, listeners, rendering or work with the address).

## Import and export

Spec: [import-export.md](docs/product/specs/import-export.md); file format: [ADR P-0010](docs/product/decisions/P-0010-setlist-file.md).

Import and export are long flows (read, check, match, ask, save), so each step lives in its own layer and module, and only the outer ones touch the browser:

```
ui/library-actions.js      the More menus: which flow each item starts (Back up everything, Export setlist and
                           Export song are short and live here; Export songs… and Export setlists…
                           open their screens, ui/screens/export-songs-screen.js and
                           ui/screens/export-setlists-screen.js; Settings… and About Setlist open their screens)
ui/import-flow.js          the import flow, step by step; its dialogs through ui/library-message.js
  ├─ ui/files.js           browser file APIs only: send a file out (share menu or download), choose and read a file; afterShareError (pure: what a failed share menu leads to, unit-tested)
  ├─ ui/components/import-message.js   pure: the words of the file errors, the conflict question and the result
  ├─ data/library-repository.js   storage only: read all songs and setlists, plan an import (preview), save it in one transaction
  └─ domain/               pure, unit-tested, no browser APIs:
       library-file.js           the file contract (ADR P-0010): write; read and check the envelope
       library-file-records.js   the check of each song and setlist inside a file
       export-file-names.js      the names of exported files
       import-plan.js            matching a checked file with the device's data, the records to write
```

- **The file contract** (`domain/library-file.js`): `writeLibraryFile(content, exportedAt)` → the file's text (only the fields of `Song` and `Setlist`, in a fixed order); `readLibraryFile(text)` → `{ ok: true, file }` with the usable songs and setlists and the numbers of damaged ones, or `{ ok: false, error }` with an error code (`not-setlist-file`, `newer-version`, `too-many-songs`, `too-many-setlists`, `empty`; `too-big` from `fileSizeError(bytes)`, checked before the file is read). The domain returns codes, never messages: the screen words them. A new file version gets its reader here, next to version 1, which every later app keeps reading (a fixed version 1 file in `tests/app/unit/fixtures/` guards it).
- **Records** (`domain/library-file-records.js`): each record is cleaned like the song form's fields and then checked by the same `validateSong` / `validateSetlist` as a stored record — one rule for every record that enters the app; ids twice are damaged.
- **Matching** (`domain/import-plan.js`): `planImport({ file, device, choice, now, newId })` → the conflicts and the summary for the question, the whole records to write for the choice (`keep-both`, `replace`, `skip`) and the numbers of the result. `device` is what the repository read: the good songs and setlists and the keys of every stored record (`getAllKeys`), so a damaged stored record is never written over. It works only on checked records; the time and new ids are passed in, so it stays pure. The question and the result do not depend on the choice, so the flow plans once to ask and again, with the choice, inside the saving transaction.
- **The flows** (`ui/library-actions.js`, `ui/import-flow.js`) only connect the steps; they hold no rules of the file or of matching. The import: choose the file, check its size (`fileSizeError`) before reading it, read and check it (`readLibraryFile`), plan it against the stored data (`previewImport`), ask the conflict question when there are conflicts (`conflictQuestion`; Cancel saves nothing), save it with the choice (`saveImport` plans again in its transaction, so changes made in another tab get the same choice; without a question the choice is `skip`), show the result (`importResultMessage`), then show the screen again.
- **Sending a file out** (`ui/files.js`): the share menu (`navigator.share` with `canShare({ files })`) only on a touch device (`pointer: coarse`), else a download link with a `blob:` address, revoked after a minute. Safari opens the share menu only right after a tap, so an export does little between the tap and `sendFile` (read the stored data, write the file); a refused share menu (`NotAllowedError`) falls back to the download, `AbortError` is the user closing it (nothing shows). The file chooser is a hidden `<input type="file">` kept in the page until the choice; the size is checked from `File.size` before reading.
- Nothing in a file is run or used as an address, and the chosen file's name is not used; a song's title or a setlist's name becomes an exported file's name only through `safeFileName` (`domain/export-file-names.js`). Every field is shown through `ui/html.js` like every other value (see "Security").

## Errors and logging

Decision: [ADR P-0007](docs/product/decisions/P-0007-error-handling-and-logging.md). Rules: golden principle 20, *Errors are handled or seen, never swallowed*.

- **Catch only the expected case**, named by `error.name`, type or code: the browser refused the screen lock (`NotAllowedError`), the share menu refused or closed (`NotAllowedError`, `AbortError`), the clipboard refused (`NotAllowedError`; any other failure of the clipboard shows the same message and is logged as *warn*), a chosen file that cannot be read (`NotReadableError`, `NotFoundError`, `SecurityError`), storage is not allowed or full (`SecurityError`, `QuotaExceededError`), a broken escape in an address (`URIError`). Anything else is rethrown or logged.
- **`ui/log.js`** is the only code in `app/` that writes to the console: `log.error`, `log.warn`, `log.info`, each prefixed with `[setlist]`. *error* — a bug or a failure that breaks the app; *warn* — a feature does not work, the app does; *info* — one line at start-up with the version. No song texts or other user data in the log.
- **One boundary:** `logUncaughtErrors(afterLog)` (called first in `main.js`) logs every error and rejected promise nothing else caught, once, as *error*, then calls `afterLog`: `ui/error-notice.js` tells the user once per start (app-shell.md, *Unexpected errors*, M101). The log stays on the device — nothing is sent anywhere.
- `tools/` are command-line scripts: they write to the console directly, and the dev server answers an unexpected error with 500 and logs it instead of hiding it behind 404.
- The service worker (`sw.js`) logs nothing today; when it needs to, it gets its own small log with the same levels (it cannot import `ui/`) and the check an exception for it.
- `npm run check` enforces it: no `catch` without its error, no empty `catch` block or `.catch()` handler in `app/` and `tools/`, and no console use in `app/` outside `ui/log.js`. It catches only these plain forms; a handler that ignores its error in another way is for review.

## Offline and updates

Spec: [install-offline.md](docs/product/specs/install-offline.md).

- `app/sw.js` is a standalone classic script at the root of `app/`, outside the layers: it imports nothing and nothing imports it. `data/app-version.js` registers it (`./sw.js`, scope: the folder of the app — `/`) and asks it for the version shown on the About screen (`ui/screens/about-screen.js` asks each time it loads; M101) and below the song list of the Songs screen (`main.js` passes it to `songsScreen.setVersion`; M103, T-134).
- It holds the **offline file list** (every published file of the app except `sw.js` and documentation) and the **version** (`VERSION`, format `YYYY.MM.DD`, `.2`, `.3` for more releases on one day), which names the cache.
- On install it downloads every file past the HTTP cache and stores them only when all arrived; one failure fails the install, so the app keeps its current version. It answers the app's requests from its own version's cache (cache-first); requests to other sites (the Drive API of sync) it leaves to the browser, so they never come from a cache. On activate it removes older caches.
- A new version is used from the next start: the browser activates the new worker only when no page of the app is open (no `skipWaiting`, no forced reload).
- Cloudflare serves `sw.js` and every other file with `cache-control: public, max-age=0, must-revalidate` (checked 2026-12-13), so browsers revalidate the worker on every check; nothing is set for it. Check this again on another host or an own domain.
- **Every change to a file under `app/` changes `VERSION`, and every new file goes into the offline list** — without a build there are no content hashes. `npm run check` enforces both: the offline list must match the files under `app/`, and when a file under `app/` differs from the base, `VERSION` must differ too. The base is `origin/main` on a pull request and the parent commit `HEAD^` on deploy (which also catches two pull requests merged with the same version); locally it is `origin/main` (or `CHECK_VERSION_BASE`), and the rule is skipped with a note when that is missing — run `git fetch origin main` first.
- **Development:** on `localhost` the worker is not registered (and one left from an earlier visit is removed), so a reload always shows edited files. `?sw` in the address turns it on there; the e2e tests of offline and updates (`tests/app/e2e/offline.spec.js`, Chromium only) use it with their own small server that can publish a new version, fail a file or stop. Playwright's WebKit does not cover the iPhone home screen, so installing on Android and iPhone is checked by the CEO by hand on the deployed site.

## Theme

Spec: [settings.md — Theme](docs/product/specs/settings.md#theme-m101) (M101).

- **One switch on the page:** `data-theme="light"` or `"dark"` on `<html>` when the user chose one; none for *Automatic*. `styles/tokens.css` keeps the light values on `:root`, the dark values once for `:root[data-theme="dark"]` and once in the `prefers-color-scheme: dark` block for `:root:not([data-theme])` (CSS cannot share them; `tests/app/unit/theme-color.test.js` checks the two lists are equal), and sets `color-scheme` to match. Every screen takes its colors from the tokens, so a change needs no re-render.
- **The browser's bar:** the two `<meta name="theme-color">` of `index.html` carry `data-scheme="light"` / `"dark"`. A chosen theme sets the media of its own meta to `all` and of the other to `not all`; *Automatic* gives both their `prefers-color-scheme` media back. The colors stay in `index.html` only.
- **The first picture:** `app/theme-start.js` is a standalone classic script at the root of `app/` (like `sw.js`: outside the layers, imports nothing, nothing imports it), loaded by a `<script src>` in `<head>` before the stylesheets. A blocking classic script runs before the first picture, where the module `main.js` runs after it; the CSP forbids inline scripts, so it is a file. It reads `setlist.theme` from `localStorage` and does what `applyTheme` does for Light and Dark; any error other than refused storage is thrown (the app still starts).
- **`ui/theme.js`:** `applyTheme(theme)` (the attribute and the metas) and `startTheme()`, which `main.js` awaits before the router starts, so the stored choice applies also when `theme-start.js` could not run. The Settings screen calls `applyTheme` and `setTheme` when a value is chosen. The two scripts repeat the same small rule; change them together (`tests/app/e2e/theme-setting.spec.js` covers both).

## Security

Spec: [songs.md — Manage songs (M005), Security](docs/product/specs/songs.md#manage-songs-m005).

- **First line: escaping on output.** Every field of a song is user input and is stored as written; `ui/html.js` escapes every value, and its `render()` is the only way HTML reaches the page (`npm run check` enforces it). There is no input "sanitizer".
- **Second line: a Content Security Policy** in `app/index.html`, a `<meta http-equiv>`, so the same policy holds on every host and on the dev server. It is the first element after `charset`, before every stylesheet and script:
  `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; connect-src 'self' https://www.googleapis.com; frame-src https://www.youtube-nocookie.com; object-src 'none'; base-uri 'none'; form-action 'none'`.
  Only the app's own files load and only its own scripts run — no inline scripts or event handlers, no `javascript:` addresses, nothing from other sites, no plugins. Two exceptions. A frame from `https://www.youtube-nocookie.com`: the player of a song's video, loaded only when the user taps it ([ADR P-0011](docs/product/decisions/P-0011-embedded-video.md)); its address and the Open in YouTube link are built from the video id only (`domain/youtube.js`). And requests to `https://www.googleapis.com` (`connect-src`): the Drive API of sync (sync.md, [ADR P-0014](docs/product/decisions/P-0014-sync-with-the-users-own-cloud.md)), only from `data/sync/google-drive.js`; Google's sign-in page is a navigation of the whole page, not a request. The service worker leaves requests to other sites to the browser. The service worker, the manifest and the fonts fall back to `default-src 'self'`.
  `'unsafe-inline'` is for styles only: the sheets set `--sheet-size` and `--mark-chars` in a `style` attribute (numbers made by our code). `frame-ancestors` cannot be set in a meta tag (accepted). Export and import need no change of the policy: a download through a `blob:` link is no request of the page, and `navigator.share` and reading a chosen file are not governed by it.
- **Keep it working:** a new feature that needs something else (a `data:` image, a file from another site, an inline script) changes the policy on purpose, in its own reviewed change, never by loosening it to make an error go away. `tests/app/e2e/csp.spec.js` checks the policy, that every screen, the fonts and the service worker cause no violation, and that an injected script does not run. Playwright's `addInitScript` and `evaluate` run outside the policy, so test helpers keep working. A new screen or dialog adds its use to that test (the attack-string sweep T-047 checks the M005 screens).
- **The clipboard** (the start block of the New song form, a pasted text is only put into the Text field and read by `domain/song-header.js`, never run): `navigator.clipboard.readText()` and `writeText()` are called only in the handler of the user's tap — with text in the form, in the handler of the tap on Replace — because browsers allow them only after a user gesture (iPhone shows its Paste bubble, Firefox its paste menu, Chrome may ask once); the API exists only in a secure context. The app never reads the clipboard on its own.

## Addresses

| Address | Content |
|---|---|
| `https://setlist.halitestudios.workers.dev/` | The same app at the root of the address: the production of the Cloudflare Worker `setlist`, the prod app ([environments.md](docs/product/specs/environments.md#addresses-m103)). |
| `https://pr-<number>-setlist.halitestudios.workers.dev/` | The preview of a pull request (e.g. `pr-212-setlist…` for #212): a copy with its own stored data, `noindex`, deleted when the pull request closes. |

**CI:** every pull request runs `.github/workflows/ci.yml`: a first job runs the check and the unit tests, then the e2e tests run in two parallel jobs (Chromium, WebKit) in the Playwright Docker image whose version is read from `package.json` ([ADR P-0005](docs/product/decisions/P-0005-dev-tooling-tests-and-deployment.md)). A markdown-only pull request runs only the check, and a newer push cancels the older run. When all tests of a pull request from this repository passed, the `preview` job assembles the preview (`node tools/build.js preview _site --commit <sha> --pr <number>`: `app/` with the commit appended to `VERSION`, so every push is an update, the strip `Preview - GitHub PR-<number>` at the top of `index.html`, a link to the pull request, and a `_headers` file with `X-Robots-Tag: noindex`), publishes it with `wrangler preview` under the name `pr-<number>`; the run's summary links its address. It is the only job that gets the Cloudflare secrets (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`); forks get no preview. `.github/workflows/preview-delete.yml` deletes the preview when the pull request closes ([ADR P-0013](docs/product/decisions/P-0013-previews-and-prod-on-cloudflare-workers.md)).

**Deployment:** every merge to `main` runs the workflow `.github/workflows/deploy.yml`: the check and all tests again, then `node tools/build.js prod _site` copies `app/` unchanged and `wrangler deploy` publishes it to the Worker's production. Only `main` is published. A bad release is rolled back in Cloudflare's dashboard (*Deployments*) or with `wrangler rollback`. Wrangler runs by `npx` at an exact version written in the three workflows (not in `package.json`). The dev server serves `app/` at the root of its address (`/`), as the Cloudflare Worker does ([environments.md](docs/product/specs/environments.md#addresses-m103)). All app paths are relative. The e2e specs use paths relative to Playwright's `baseURL`: the base path is written only in `playwright.config.js` (and in `offline.spec.js`, which runs its own server at `/`).

Storage and installed apps belong to the origin `https://setlist.halitestudios.workers.dev` (a preview has an origin of its own). Moving to an own domain later changes the origin once more: users move their data with the backup ([ADR P-0013](docs/product/decisions/P-0013-previews-and-prod-on-cloudflare-workers.md)).

## Function length

Long functions are hard to change and hide duplicated code (golden principle 13, *Every file and function has one job*).

- **No function in `app/` and `tools/` is longer than 200 lines**, counted from the line of its name to its closing brace, so the functions inside it count too (a screen factory's actions are inside it). Tests are not measured: an e2e test is one flow by rule and may be long.
- **Above the limit, split it by its jobs** — a part with its own job becomes a function of the module that gets what it needs as arguments (e.g. `drawBlock` in `ui/song-start.js`, `renameAction` in `ui/screens/setlist-edit-screen.js`, `unsavedChanges` in `ui/screens/song-form-screen.js`). Behavior does not change.
- **An exception** is a function that does one job that reads better in one piece (e.g. a table of cases): the line above it says why, `// check: long function — <reason>`. The GM (or the Engineering lead) decides whether a case is a real exception and names every new marker in its PR, so the CEO sees it; splitting stays the default.
- `npm run check` enforces it with a small scanner, not a JavaScript parser (no dependency): it blanks out comments, strings, template text and regular expressions, then pairs the braces of declarations, methods and arrow functions with a block body. It treats a `/` as a regular expression unless it follows a value; code it misreads shows as a wrong length — rewrite the line more plainly.

## Parts and tests

Each part of the app, its technology and how to run its tests (golden principle *A lean test base in the repository*).

| Part | Technology | Tests | Command |
|---|---|---|---|
| `app/` | HTML, CSS, JavaScript (ES modules) | `tests/app/unit` (`node --test`), `tests/app/e2e` (Playwright: Chromium; WebKit in CI) | `npm run test:unit`, `npm run test:e2e` |
| `tools/` | Node.js scripts (development only) | `tests/tools` (`node --test`) | `npm run test:unit` |
| **All** | | | `npm test` |

Rules for the e2e tests (pixel checks and their tolerance): [docs/harness/testing.md](docs/harness/testing.md).

Other commands: `npm start` (dev server at `http://localhost:8080/`, also reachable from phones in the same network), `npm run check` (project rules: layer and part imports, pure views and components, `main.js` only wiring, files loaded by HTML and CSS, file header comments, HTML written into the page only by `ui/html.js`, no swallowed errors and console use only in `ui/log.js`, no function longer than 200 lines without a reason, the offline file list and a new version for every app change, statuses that agree across milestones, the roadmap, the ADRs and the specs, and consistent task tables: valid statuses, a PR link on every done task, Kind `fix` or `change`, unique task IDs, and every link to a heading in a markdown file points to a heading that exists). First run `npm install` once (Node.js 22 or newer). In the agent environment, a script outside the repository (e.g. in the scratchpad) reaches the preinstalled Playwright with `NODE_PATH=$(npm root -g) node <script>`.
