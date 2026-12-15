# Sync

- **Status:** draft

## Purpose

The songs and setlists of one musician are the same on all of their devices (laptop, tablet, phone), without a server of ours and without accounts in the app. The user connects their own cloud once and taps **Sync now** when they want the devices to agree. Sync is not a backup — a delete is synced too; the backup of M008 (*Back up everything*) stays the way to keep a copy of one's own. Scope and the CEO's agreements: [M104](../../plan/milestones/M104-sync.md); the decision: [ADR P-0014](../decisions/P-0014-sync-with-the-users-own-cloud.md) (proposed).

## Behavior

### Where sync is offered *(planned)*

- Rule: the Settings screen gets a section **Sync**, after *Theme* and before *Data* ([settings.md](settings.md#settings-screen-m009)).
- Rule: the section lists the providers of the app's registry; in M104 there is one, Google Drive. The section's texts say "your cloud" and take the provider's name from the registry; no other screen names a provider.
- Rule: given the app runs at an address that is not among the addresses the provider's sign-in is registered for (a preview), then the section shows only the text "Sync works only in the app at <address>." and no button. The address is the first registered address of the provider's registry entry (prod), not a setting of the environment.
- Rule: without a connected cloud the app works exactly as before; nothing leaves the device.

### Connect *(planned)*

- Rule: given no cloud is connected, then the section shows a short text, "Keep your songs and setlists the same on all your devices. They are stored in a hidden folder of your own Google Drive.", and the button **Connect Google Drive**.
- Rule: given the user taps it, then the app leaves for the provider's sign-in page and comes back to the Settings screen. Given the user agrees, then the cloud is connected and a first sync runs at once (see *Sync now*). Given the user cancels or refuses, then nothing is connected and a line says "Not connected. You cancelled the sign-in."
- Rule: the app asks only for access to its own hidden folder, never to the user's other files.

### Coming back from the sign-in *(planned)*

- Rule: the app knows a sign-in it started only within the same tab or home-screen app window. Given the app opens with an answer of the sign-in, then it removes the answer from the address at once (it never stays in the address bar or the history) and shows the Settings screen.
- Rule: given the answer does not belong to a sign-in this tab started (the tab or the app was closed meanwhile, the answer was altered, or the sign-in came back in another browser window, e.g. Safari instead of the home-screen app), then nothing is connected, no sync runs and a line says "Sign-in did not finish. Try again."
- Rule: given the answer is valid, then the connect or the sync that started the sign-in continues on its own.
- Rule: given the user cancels the sign-in that a Sync now left for (the cloud stays connected), then nothing is synced and a line says "Sync cancelled. Nothing was changed." (T-144)

### Sync now *(planned)*

- Rule: given a cloud is connected, then the section shows the account (the e-mail address the provider reports), the time of the last sync ("Last synced today at 18:04", "Last synced 12 December at 18:04", or "Not synced yet") and the button **Sync now**.
- Rule: sync runs only when the user taps Sync now (or right after Connect). It never runs in the background, at start-up or after a change.
- Rule: given this tab holds no valid sign-in (none yet in this tab, or it has expired), then Sync now first passes through the provider's sign-in (see *Coming back from the sign-in*) and then continues on its own. Given the provider still knows the user, the sign-in needs no input.
- Rule: given the user taps Sync now, then the button shows that it is working and cannot be tapped again until the sync ends. Given a sync already runs in another tab of the app, then this one waits until it ends and then runs.
- Rule: after a sync the songs and setlists on the device and in the cloud are the same: the merge of both (see *Merge*). A line says what happened: "Synced. 3 changes received, 1 sent." ("1 change received", "1 sent", "0 sent" as needed) or "Synced. Everything was up to date."
- Rule: given the sync fails at any step, then the songs and setlists on the device are either all merged or not changed at all (never half), the cloud file is never left damaged, the time of the last sync does not change, and a line says what went wrong. Details go to the app log ([ADR P-0007](../decisions/P-0007-error-handling-and-logging.md)). The lines:
  - offline: "You are offline. Connect to the internet and try again.";
  - the provider refuses access (the user removed the app's access): "Google Drive refused access. Connect again." and the section shows *Connect* again;
  - the cloud is full: "Your Google Drive is full. Nothing was sent.";
  - the cloud file is too big for the app to send: "Your library is too big to sync. Nothing was sent.";
  - the cloud file kept changing (another device synced at the same moment, three tries): "Another device was syncing at the same time. Try again.";
  - the device's storage is full or not available: "Could not save on this device. The device's storage is full or not available. Nothing was changed.";
  - the cloud file was written by a newer version of the app: "Update the app on this device, then sync again." (nothing is written);
  - the cloud file cannot be read (damaged): "The copy in Google Drive cannot be read. Nothing was changed." (the cloud file is not overwritten);
  - the provider is not available or anything else: "Google Drive is not available now. Try again later.".

### Merge *(planned)*

What reaches the other side by itself and what the user decides (CEO, 2026-12-13: nothing is overwritten silently when both sides changed; the user decides song by song).

- Rule: what is synced: songs (all fields, also the transpose shift and the notation), setlists (name, songs and their order) and deletions of songs and setlists.
- Rule: what stays on each device: font size, columns, theme, chord notation, *Show videos in play mode*, the places remembered by play mode, the backup reminder and the sync state itself (connected account, last sync).
- Rule: every song and setlist has a time of its last change; a new change time is always later than the stored one (at least 1 ms), even when the device's clock is behind. A deleted song or setlist leaves a deletion mark, its time later than the last change of what was deleted; saving a song or setlist with the same id again (an edit of a song deleted in another tab, an import) drops the mark: an id is a record or a mark, never both. *(built in T-138)*
- Rule: after every sync the device remembers, for each song and setlist, the time of its last change as it was synced. Given a time is remembered, a side **changed** a song or setlist when its time is later than the remembered one (or when it was deleted there); with nothing remembered, the first-sync rule below applies. Given the cloud's time is earlier than the remembered one (the cloud can return an older copy for a few seconds after another device's sync), then the cloud did not change it: this device's version stays and is sent again. Given such an older copy lacks a song, setlist or deletion mark that this device has, then the rule for a record on one side only applies: this device's record is sent again.
- Rule: given a song or setlist exists only on one side, then after the sync it is on both.
- Rule: given it changed only on one side, then that side's version reaches the other side, without a question.
- Rule: given it changed on both sides and both versions have the same content, then nothing is asked.
- Rule: given it changed on both sides with different content, then it is a **conflict**: the user decides (see *Conflicts*). Nothing is overwritten before that.
- Rule: given it was deleted on one side and is unchanged on the other, then it is deleted on both. Given it was deleted on one side and changed on the other, then the change wins and it comes back on both (no question; it can be deleted again). Given it was deleted on both, then it stays deleted.
- Rule: the first sync of a device (nothing remembered yet): a song or setlist with the same id on both sides and different content is a conflict — except an untouched sample (its fixed old time, see *Reset data and samples*), which takes the cloud's version without a question. A deletion mark wins over a record changed before the delete; a record changed after the delete wins.
- Rule: after a merge no setlist contains a song that has a deletion mark: the song is taken out of every setlist, as a delete on the device does ([setlists.md — Deleting a song](setlists.md#deleting-a-song)), and this does not count as a change of those setlists.
- Rule: given a sync deletes a setlist, then its remembered play mode place is forgotten too.
- Rule: two copies of one song added separately on two devices (different ids) both stay; sync does not guess that they are the same song.
- Rule: songs or setlists on the device that the app cannot read (damaged records) are never overwritten by a sync.
- Rule: a sync changes only stored data; a Song view, Setlist screen or play mode open in another tab behaves as after a change in another tab today ([setlists.md](setlists.md), [play-mode.md](play-mode.md)).

### Conflicts *(planned)*

- Rule: given a sync finds conflicts, then nothing is saved yet and a question shows first:
  - title: "Changed on both sides",
  - a summary, e.g. "3 songs and 1 setlist were changed on this device and in your cloud since the last sync. Decide for each which version to keep." (singular and plural as needed),
  - buttons: **Resolve** (accent) and **Cancel**.
- Rule: Resolve shows the conflicts one by one, songs first (by title), then setlists (by name). Each step shows:
  - a counter, "1 of 4",
  - the song as "<title> — <artist>" ("Unknown artist" when empty), or the setlist as "<name> (setlist)",
  - one line per version, **This device** and **Your cloud**, each with the time of its last change ("today 18:04", "yesterday 21:10", "12 December 18:04"); for a song also its key with the transposition (the key chip and e.g. "(+2)", see *UX and visual design*) and the number of lines of its text; for a setlist its name and number of songs,
  - three choices: **Keep both** (accent, recommended), **Keep mine**, **Keep the cloud's**,
  - a checkbox **Do the same for the remaining N** (shown when at least one more conflict follows the current one; N counts only those after it),
  - **Back** to the previous conflict (not on the first) and **Cancel**.
- Rule: **Keep both**: the cloud's version keeps its id (so the other devices are not affected) and this device's version is added as a new song or setlist with a new id and " (2)" (or the next free number) after its title or name, as *Keep both* of the import ([import-export.md](import-export.md#keep-both-the-recommended-choice)). The setlists on this device keep pointing to the id, now the cloud's version.
- Rule: **Keep mine**: this device's version is kept and sent to the cloud. **Keep the cloud's**: the cloud's version replaces this device's.
- Rule: the choices are applied only after the last conflict, all at once together with the rest of the sync. Given the user cancels at any step (Cancel, Escape, Back of the browser, the Android back gesture), then nothing is changed on the device or in the cloud, and a line says "Sync cancelled. Nothing was changed."
- Rule: given the cloud file changed while the user was deciding (another device synced), then nothing is saved and a line says "Another device synced meanwhile. Sync again." The next sync asks again only about what is still in conflict.

### Other features with sync *(planned)*

- Rule: **Import** ([import-export.md](import-export.md#import)) reads a cloud sync file as any Setlist file and ignores its deletion marks. A song or setlist that an import saves gets a new change time (later than any deletion mark of its id), so the next sync keeps it.
- Rule: **Backup reminder** ([import-export.md](import-export.md#backup-reminder-m101)): a sync that received changes counts as a change of the data; one that only sent changes or found everything up to date does not. Disconnect does not touch the reminder.

### Disconnect *(planned)*

- Rule: given a cloud is connected, then the section has the button **Disconnect**. It forgets the connection and what was remembered at the last sync on this device (the next sync is a first sync); the songs on the device and the copy in the cloud stay. A line says "Disconnected. Your copy in Google Drive stays. To remove the app's access, open your Google account's settings." with the link to the provider's page of connected apps.

### Reset data and samples *(planned)*

- Rule: *Reset data…* also disconnects the cloud; the copy in the cloud is not touched. Given a cloud is connected, then the question has one more line: "This device will also be disconnected from your cloud. The copy in your cloud stays: connect again and sync to bring it back."
- Rule: *Reset data…* writes no deletion marks and forgets the stored ones and what was remembered at the last sync. So a later sync brings the cloud copy back whole. *(built in T-138)*
- Rule: the sample songs and the sample setlist are saved, on the very first start and after a reset, as added and last changed at a fixed old time (1 January 2000), not at the moment of saving. So untouched samples on a new device never cause a conflict and never win over songs edited or deleted on another device; a sample deleted earlier on another device stays deleted after the sync. *(built in T-138: [settings.md](settings.md#reset-data-m009), [songs.md](songs.md#manage-songs-m005), [setlists.md](setlists.md#sample-setlist))*

## UX and visual design

Chosen by the CEO from a prototype (T-143, 2026-12-14): **variant A** for both the Sync section and the conflict steps. The prototype is a reference only; it is not kept ([new-feature 3e](../../../.claude/skills/new-feature/SKILL.md)). Rejected:

- **Sync section B** — a status block with a coloured dot (Synced / Not synced / Syncing…) that takes the message in its place, *Disconnect* and *Sync now* side by side at the end of the card: a dot is one more symbol to learn, and a failure hid the account.
- **Sync section C** — one compact row (provider, last sync, a small *Sync now*), the account and *Disconnect* in a sheet behind the row: *Disconnect* hidden one tap deeper, and the small button is harder to hit.
- **Conflict steps B** — a full screen with three choice cards that hold the versions (a tap goes on at once): a new screen and a new component for a rare flow.
- **Conflict steps C** — a sheet with three radio choices and *Next* / *Done*: one tap more per conflict.

The Sync section is part of the Settings screen, a browse screen ([guidelines](../design/guidelines.md#principles)). Built from existing components: the section heading and card of Settings, the pill button, the dialog with stacked buttons, the key chip and the checkbox row ([guidelines](../design/guidelines.md)). No new token or text style; the pill's *Plain outline* variant (already used by *Copy address*) is now named in the guidelines.

### Sync section

The section heading **Sync** and one card, as the other sections of Settings ([settings.md](settings.md#settings-screen)), between *Theme* and *Data*. The card shows one of three states.

```
Not connected                         Connected
┌────────────────────────────────┐    ┌────────────────────────────────┐
│ Keep your songs and setlists   │    │ Google Drive                   │  provider: row, ink
│ the same on all your devices.  │    │ musician@example.com           │  account: small, muted, 4 px below
│ They are stored in a hidden    │    │ Last synced today at 18:04     │  last sync: small, muted
│ folder of your own Google      │    │ ┌────────────────────────────┐ │
│ Drive.                         │    │ │         Sync now           │ │  accent pill, full card width,
│ ┌────────────────────────────┐ │    │ └────────────────────────────┘ │  12 px below
│ │   Connect Google Drive     │ │    │ Synced. 3 changes received,    │  message line (only when there is
│ └────────────────────────────┘ │    │ 1 sent.                        │  one): small, 12 px below
│ Not connected. You cancelled   │    │ ┌────────────────────────────┐ │
│ the sign-in.                   │    │ │        Disconnect          │ │  plain pill with a 1 px line
└────────────────────────────────┘    │ └────────────────────────────┘ │  border, full width, 12 px below
  text: body, muted;                  └────────────────────────────────┘
  Connect: accent pill, full width,
  12 px below; message line 12 px below

Preview (no sign-in registered for this address)
┌────────────────────────────────┐
│ Sync works only in the app at  │  body, muted; the address in ink,
│ https://setlist.halitestudios. │  wraps anywhere; no button
│ workers.dev.                   │
└────────────────────────────────┘
```

- **Buttons** at the full width of the card, as *Reset data…* of the Data section: *Connect Google Drive* and *Sync now* are the accent pill (the one action of the card), *Disconnect* a plain outline pill, so it shows on the surface card.
- **While a sync runs:** *Sync now* shows a small turning circle (14 px, 2 px stroke in the button's text colour; still under `prefers-reduced-motion`) and the text "Syncing…", and both buttons are disabled (the pill's disabled state), *Disconnect* too. The message line of the last action is gone. While the conflict questions are open, the card stays in this state behind the dialog. Given the sync passes through the sign-in, the app leaves the page and comes back with the button in the same state until the sync ends.
- **The message line** (every line of *Connect*, *Coming back from the sign-in*, *Sync now*, *Conflicts* and *Disconnect*): one paragraph in `small`, `--color-ink` for a result or a cancel ("Synced. …", "Sync cancelled. …", "Not connected. You cancelled the sign-in.", "Disconnected. …") and `--color-danger` for a failure (every other line); a status region, so a screen reader reads it. Without a connection it sits below *Connect*; with one, between *Sync now* and *Disconnect*. It shows the outcome of the last action only, and it belongs to the screen: leaving Settings forgets it. In *Disconnect*'s line, "your Google account's settings" is the link to the provider's page of connected apps, in the style of the About screen's address link (`--color-accent`, 600, underlined; about 3.4 : 1 on the light surface, the same as that link); it opens in a new tab.
- **Refused access** (`denied`): the card goes back to *Not connected*, with the failure line below *Connect Google Drive*.
- **Reset data…** adds its line about the cloud as a third paragraph of the question ([settings.md — Reset question](settings.md#reset-question-and-failure-message)), only when a cloud is connected.

### The conflict question and steps

The dialog component ([guidelines — Dialog](../design/guidelines.md#dialog)): a bottom sheet on a phone, a centered card from 600 px. The summary question is a dialog of its own; Resolve replaces its content by the first step, and each choice the step by the next one, in the same dialog (no closing and opening between the steps).

```
├────────────────────────────────┤      ├────────────────────────────────┤
│ Changed on both sides          │      │ 1 of 4                         │  counter: small, muted
│ 3 songs and 1 setlist were     │      │ Hallelujah — Leonard Cohen     │  title: row, wraps
│ changed on this device and in  │      │ ┌────────────────────────────┐ │
│ your cloud since the last      │      │ │ This device                │ │  version box: bg colour,
│ sync. Decide for each which    │      │ │ today 18:04 · [A] (+2) ·   │ │  card radius, padding 10 12;
│ version to keep.               │      │ │ 42 lines                   │ │  label body semibold
│          ┌──────┐ ┌─────────┐  │      │ └────────────────────────────┘ │  details small muted;
│          │Cancel│ │ Resolve │  │      │ ┌────────────────────────────┐ │  8 px apart
│          └──────┘ └─────────┘  │      │ │ Your cloud                 │ │
└────────────────────────────────┘      │ │ yesterday 21:10 · [G] ·    │ │
  Cancel plain outline,                 │ │ 40 lines                   │ │
  Resolve accent                        │ └────────────────────────────┘ │
                                        │ ┌────────────────────────────┐ │
                                        │ │        Keep both           │ │  accent pill, full width,
                                        │ └────────────────────────────┘ │  16 px below the versions
                                        │ ┌────────────────────────────┐ │
                                        │ │        Keep mine           │ │  plain outline pills,
                                        │ └────────────────────────────┘ │  full width,
                                        │ ┌────────────────────────────┐ │  8 px apart
                                        │ │     Keep the cloud's       │ │
                                        │ └────────────────────────────┘ │
                                        │ ☐ Do the same for the          │  checkbox row, as in a dialog
                                        │   remaining 3                  │  (when more follow)
                                        │               Back   Cancel    │  plain pills without fill,
                                        └────────────────────────────────┘  right-aligned (no Back on 1)
```

- **Summary question:** title, text, *Cancel* (plain outline, so it shows on the surface of the dialog) first and *Resolve* (accent) on the right; the focus on *Cancel*, the safe choice, as in every question of the app.
- **A step:** the counter "1 of 4", the title "<title> — <artist>" or "<name> (setlist)", the two version boxes, the three choices, the checkbox and *Back* and *Cancel*. The choices are buttons: a tap applies the choice and shows the next step (or, after the last, ends the questions); there is no *Next*. The stacked choices follow the [dialog with stacked buttons](../design/guidelines.md#dialog-with-stacked-buttons): the title gets the focus at every step, also when *Resolve* shows the first one, so the step opens scrolled to its top. *Cancel* is the safe choice that Escape, a tap on the backdrop and Back choose; it sits in the bottom row with *Back*, not in the stack.
- **Version details:** for a song "<time> · <key chip> (<shift>) · <N> lines" ("1 line") — the key chip of the song row with the key as written; the shift in parentheses only when the song is transposed ("+2", "−1"); no chip when the song has no key. For a setlist "<time> · <name> · <N> songs" ("1 song"). The time as in *Conflicts*: "today 18:04", "yesterday 21:10", an earlier day of this year "12 December 18:04", another year "12 December 2025 18:04".
- **Do the same for the remaining N:** the checkbox row of a dialog, shown when at least one more conflict follows the current one; N counts only the conflicts after it (at "3 of 4": "Do the same for the remaining 1"). Given it is ticked, the next choice is applied to this and every remaining conflict and the questions end. *Back* shows the previous conflict again, with the box unticked; its choice is made again.
- **Cancel, Escape, Back of the browser, a tap on the backdrop** all cancel the whole sync (*Conflicts*).

### Self-check

- On a 320 px phone the card and the dialog never scroll sideways: the buttons take the full width and their texts fit on one line ("Connect Google Drive" and "Keep the cloud's" are the longest); the account, the address of the preview line and the titles wrap.
- In landscape on a phone the step's content scrolls inside the sheet (at most 85 % of the screen height), so every choice and *Cancel* stay reachable.
- Touch targets: every pill and the checkbox row at least `--touch-min`.
- Colours: the failure line is `--color-danger` on `--color-surface` (5.2 : 1 light, 6.2 : 1 dark); the version boxes are `--color-bg` on `--color-surface`, muted on bg 4.5 : 1 light, at the 14 px of `small` (the limit of the light muted token: not darker than `--color-bg`, not below 13 px).

## Notes for Design / Engineering

From the Engineering lead's analysis (2026-12-13). Working notes until M104 closes.

- **Layers:** `domain/sync-merge.js` (merge, ties, change time) and `domain/sync-file.js` (read and write the sync file, `syncVersion`); `data/database.js` version 3 with a store `deleted` (`{ kind: 'song' | 'setlist', id, deletedAt }`, written in the same transaction as a delete); `data/sync/connectors.js` (registry, origin filter), `data/sync/google-drive.js` (the only file with Google wording, URLs and types), `data/sync/sync-state.js` (localStorage: provider, account label, last sync), `data/sync/sync-run.js` (the steps of Sync now); `library-repository.js` gains `applySync` in one transaction; `ui/sync-flow.js` and a Settings section component. No dependency.
- **Connector contract:** `{ id, name, origins, signIn(), finishSignIn(url), hasToken(), account(), signOut(), read() → { text, revision }, write(text, revision) → { revision } }`. Errors: `name === 'SyncError'` with `code` one of `sign-in-needed`, `sign-in-cancelled`, `remote-changed`, `offline`, `denied`, `cloud-full`, `too-big`, `unavailable`; the UI words them.
- **Sign-in:** redirect to Google's auth endpoint with `response_type=token`, `scope=drive.appdata`, a random `state` and `login_hint`; a pending flag and `state` in `sessionStorage`. The router uses the hash, so `main.js` lets the connector read and strip `#access_token=…` (`history.replaceState`) **before the router starts**, checks `state`, then continues the pending sync. The account label comes from `about.get` (works with `drive.appdata`; no `openid` scope). No revoke on disconnect (Google's revoke endpoint has no CORS). Code + PKCE without a client secret is refused by Google (T-137). On iOS, closing the home-screen app clears `sessionStorage`, so the first Sync now after a restart passes through the sign-in again (about 1 s, no input).
- **Sync now:** offline check → token or sign-in → `read()` and check the file → merge in memory; given conflicts, the Conflicts questions, then read the cloud's `version` again (changed → "Another device synced meanwhile") → one IndexedDB transaction: write changed records, marks and the base → if the result differs from the remote, `write()`; on `remote-changed` back to read (at most 3 tries) → save last sync time. A `401` mid-way goes to sign-in. Drive v3 has no compare-and-swap: check `version` right before the upload (best effort); a lost race loses nothing, each device sends its changes again next time (a device whose change was overwritten by a stale re-send finds the cloud older than its base and sends it again, as long as it still holds the change). All Drive requests use `cache: 'no-store'`. Drive can return the previous content and `version` for a few seconds after a write, and a file list can miss a file created a second ago (T-137); `version` also grows without a change of content, so it is only a coarse check.
- **Sync file:** P-0010 file with `deleted` and `syncVersion: 1`, name `setlist-sync.json` in `appDataFolder`; Drive allows duplicate names, so on read merge all of them, keep the oldest, delete the rest. Simple upload is documented up to 5 MB; a larger library needs a resumable upload (tech debt). A unit test pins the `Song` and `Setlist` field lists to `syncVersion`.
- **Built in T-138:** database version 3 adds the stores `deleted` and `syncBase`, both keyed by `[kind, id]` (a song and a setlist may share an id). `database.js` writes a mark in every `remove` of a song or setlist that is stored and drops it in every `put` of the same id, in the same transaction (`change` adds the `deleted` store to its scope by itself), so no repository can forget it; `clear` leaves no marks. The change time is `changeTime(now, ...stored)` (`domain/change-time.js`), used by every repository write of an existing record and by the import's *Replace*; the merge of T-140 uses the same function. An import that saves a record under the id of a deletion mark gives it a change time later than the mark (built in T-144); records without a mark keep the file's times ([import-export.md](import-export.md#import)).
- **Built in T-139:** `domain/sync-file.js` writes and reads the sync file: the Setlist file of version 1 (P-0010) with `syncVersion: 1` and `deleted` (`{ kind, id, deletedAt }`), not indented (its size counts for the upload). The reader refuses a higher `syncVersion` or `fileVersion` (`newer-version`) and treats the file as `damaged` when anything in it cannot be used — not JSON, no marker, a list missing, one song, setlist or mark that fails the checks of storage, an id twice in its kind or as a record and a mark — instead of leaving the record out, so a rewrite never drops it from the cloud. An empty library is a valid file; setlists may name songs that are not in it (the merge's work). A unit test pins the fields of songs, setlists and marks to `syncVersion` (and to `validateSong` / `validateSetlist`), and a fixed version 1 file guards the reader. Duplicate files in `appDataFolder` are the connector's and the run's work (T-141, T-142).
- **Built in T-140:** `domain/sync-merge.js`: `mergeLibraries({ device, cloud, base, choices, now, newId })` → `{ conflicts, result }`. `device` is the good records, the marks and the ids of the damaged stored records; `cloud` the checked sync file (null when there is none yet); `base` the stored `syncBase` entries, whose `updatedAt` is the record's last change or the mark's `deletedAt` as synced. Without a choice for every conflict `result` is null (nothing may be saved); with them (`keep-both`, `keep-mine`, `keep-cloud`, by the conflict's `key`, `song:<id>` or `setlist:<id>`) `result` holds the device's writes (records to put, marks to write — each removes its record, with the mark's own time), the whole cloud library (null when the cloud already holds it), the whole new base and the counts `received` and `sent` (changes of content; a change of time only is written but not counted). Conflicts come songs first by title, then setlists by name, each with both versions (setlists without the deleted songs). *Keep mine* gives the kept version `changeTime(now, mine, cloud)`, so a device that synced the cloud's version sees it as a change. *Keep both* keeps the copy's times. An untouched sample is one whose `updatedAt` is `SAMPLE_TIME` (moved to `domain/change-time.js`). A damaged record's id is left out: the device is not written, the cloud's entry for it stays and its base entry is kept. A mark for a record a side never had is written there but not counted. For T-141: forgetting the play mode place of a deleted setlist comes from the setlist marks of the device's writes; a record put by `applySync` may be older than the mark it replaces (a change beats a delete), so it must go through the put that drops the mark; the cloud entries of damaged ids are passed on as they are (not cleaned of deleted songs).
- **Built in T-141:** `data/sync/connectors.js` (the contract as above, `syncError` / `syncErrorCode`, the registry `CONNECTORS` — empty until T-142 — `findConnector`, `worksAt`), `data/sync/sync-state.js` (`setlist.sync` in localStorage: `{ provider, account, lastSync }`; `saveConnection`, `saveLastSync`, `forgetSyncState`), `data/sync/sync-run.js` (`syncNow(connector, ask)` → `synced` / `signing-in` / `cancelled` / `failed` with a reason; unit tests with a fake connector) and `readSyncInput` / `applySync` in `library-repository.js`. The order of one try: read the cloud file first, then the device, so the window between the device's read and its save is only the merge (and the conflict questions). Because the device's read and save are two transactions, `applySync` compares a stamp of everything stored and saves nothing when another tab changed a song meanwhile: the run tries again, or, after conflict questions, stops with "Another device synced meanwhile" (the same line as a changed cloud file). After a save on the device, a cloud write that loses the race starts another try (the cloud is then older than the base, so the device's changes are sent again); `received` adds up over the tries, `sent` is the last try's. A sign-in that expires mid-way leaves for the sign-in after the device was saved; the next run sends what the cloud lacks. The backup reminder rule of a sync is built here (`change(…, { quiet })`), the connector's `revision` is opaque (Drive's `version` in T-142). `denied` does not forget the connection by itself: the Sync section (T-144) shows *Connect* again. When the cloud write fails (`cloud-full`, `too-big`, `denied`, offline), the device may already hold the received changes, so those lines say "Nothing was sent" (the next sync sends it; T-143).
- **Built in T-142:** `data/sync/google-drive.js` (`GOOGLE_DRIVE` in the registry; the errors moved to `data/sync/sync-error.js`, re-exported by `connectors.js`) and `ui/sync-sign-in.js`, which `main.js` awaits before the router. The sign-in: `response_type=token`, `scope=drive.appdata`, a random `state` (one answer accepted once), `login_hint` from the stored account when Google Drive was the connected provider; the token and its expiry in `sessionStorage`, not used in its last minute. An answer is any fragment with `state`, `access_token` or `error` (not a route, `#/…`): it is taken out of the address (`history.replaceState`) before it is checked, then the app opens on `#/settings`. `access_token` with `token_type` Bearer, a positive `expires_in` and the scope granted → `finished`; `error=access_denied`, or the app folder not allowed (Google lets the user untick it) → `cancelled`; no state of this tab, another state, another error, an unusable token → `not-finished`. The answer waits in `takeSyncSignIn()` for the Sync section: for T-144, given `finished` and no provider connected, it is the connect (save the connection with `account()`, then sync); given a provider connected, it is the sync that left for the sign-in. The file: revision `<file id>:<version>`; `write` lists the files and refuses (`remote-changed`) when the oldest is no longer at the revision, or a file appeared when none was read; the first write is one multipart request (no device reads an empty file); newer files of the same name are deleted after a successful write (never on a read: a cancelled sync changes nothing in the cloud); a 404 is `remote-changed` only for the upload of a write (the file was deleted meanwhile), `unavailable` everywhere else. A text over 5 MB is refused as `too-big` before anything is sent. The service worker lets requests to other sites pass. The client id is the one of the CEO's Google project (T-137); only the Sync section of T-144 uses the connector. The registered origins are prod, `http://localhost:8080` (npm start) and `http://localhost:4173` (the e2e server, Google faked).
- **Built in T-144:** `ui/components/sync-section.js` (the card's three states and the words of every line; pure) and `ui/sync-flow.js` (the actions on the card, started by the Settings screen). The connector contract gains `accessPage` (`{ text, url }`: the link of Disconnect's line; Google's page of connected apps). Each step renders the card again; the message line is an empty status region rendered with the card and filled a moment later, so a screen reader announces it. Coming back from the sign-in scrolls the card into view. A finished sign-in with no provider connected is the connect: `account()`, `saveConnection`, then a first sync; with the same provider connected it is the sync that left. Refused access (`denied`) disconnects as Disconnect does (the base, the connection and the tab's sign-in), so the next connect is a first sync. Disconnect forgets the base first (`forgetSyncBase`, quiet for the backup reminder); when that cannot be saved, the storage line shows and nothing is forgotten. Connect while offline shows the offline line without leaving. Reset data forgets the connection after a saved reset (`forgetSyncConnection`); the question's line shows only while a cloud is connected. One e2e test (`sync.spec.js`) fakes Google's sign-in page (a redirect back with the answer) and a Drive in memory.
- **Built in T-145:** `ui/components/sync-conflicts.js` (the summary question, a step, the version details and the time of a version; pure) and `ui/sync-conflicts.js` (`askSyncConflicts`, the `ask` of the run). The dialog is in the Settings screen from the start, empty, and stays open from the summary to the last choice: each step is rendered into it (the summary as a dialog with a row of buttons, a step as a dialog with stacked buttons), and the last choice ends the question with `answerDialog` of `ui/dialogs.js`. Resolve, the choices and Back are actions, so the dialog stays open; Cancel is the safe choice of every step, so Escape, a tap outside, Back of the browser (the screen closes its dialogs when it is left) and Android's back gesture cancel. The number of lines does not count line breaks at the end of the text (an empty text has 0 lines). *Reset data…* does nothing while a sync runs, and a page brought back from the back-forward cache after it left for the sign-in leaves the busy state. The e2e test `sync.spec.js` covers the question, Cancel, the steps with Back, the three choices with *Do the same for the remaining*, the cloud changing meanwhile and Escape.
- **Base:** a store `syncBase` in database version 3 (`{ kind, id, updatedAt }` as last synced), written in the same transaction as the merge; forgotten by Disconnect and Reset data. "Same content" = equal JSON of the synced fields. The merge is a pure function returning the merged records plus the list of conflicts; the user's choices are a second input.
- **Tabs:** one sync at a time across tabs, e.g. with the Web Locks API (`navigator.locks`), falling back to a run without a lock where it is missing.
- **CSP:** `connect-src 'self' https://www.googleapis.com` (no `https://oauth2.googleapis.com`: code + PKCE was ruled out in T-137). The service worker should let cross-origin requests pass untouched.
- **Client id and secret:** the client id is public (it shows in the sign-in address anyway) and is one constant in the Google connector's registry entry; the protection is the registered addresses, not its secrecy. The token flow uses no client secret: the one Google generates is never stored, committed or used. Whoever hosts the app at another address creates their own Google project and replaces the constant (a note for the self-hosting part of the README when it is written).
- **Origins:** the Google connector's registry entry lists prod and `http://localhost:<dev port>` (the e2e tests fake Google with Playwright routing).
- **Checked on real devices (T-137 spike, 2026-12-14):** the redirect sign-in, `about.get` and a read and write of `appDataFolder` work on an iPhone and an iPad home-screen app (also one added from Chrome), Android Chrome (tab and installed app) and Windows Chrome and Edge; the redirect comes back into the home-screen app, `sessionStorage` and `state` survive, no `disallowed_useragent`. The first sign-in with consent takes 20–70 s, later ones about 1 s with no input.

## Out of scope

- Sync in the background, at start-up or after every change (later tasks if wanted).
- OneDrive, Dropbox and other providers (the contract is ready for them; each is added when demand shows).
- Several clouds connected at once.
- Syncing in one direction only (replace the cloud with this device, or this device with the cloud): [inbox](../../plan/inbox.md); the backup and import of M008 cover a recovery.
- Sharing songs with other people (the room, [M300](../../plan/milestones/M300-live-room.md)).
- Syncing the device's preferences.
- A backup into a folder of the user's cloud (works only in Chrome and Edge on a computer; dropped).

## Open questions

Agreed in chat (CEO, 2026-12-13): the 1-hour sign-in by redirect, nothing stored long-term; samples at a fixed old time; *Reset data* also disconnects; sync only on prod (and localhost); deletion marks kept for ever; conflicts decided by the user song by song; the Google project is External, in *Testing* for phase 1 and published to *Production* in the same project at the public release, owned by the CEO's own Google account, whose address is the contact on the consent screen, on the `workers.dev` address (no own domain).

To check, not to decide now:

1. Before *Production* ([M204](../../plan/milestones/M204-terms-and-privacy.md)): does Google Search Console accept `halitestudios.workers.dev` as the verified domain for brand verification (it is on the Public Suffix List), and what does the consent screen show in *Production* without a verified brand (name, logo, any user cap)?
