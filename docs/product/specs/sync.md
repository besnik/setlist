# Sync

- **Status:** draft

## Purpose

The songs and setlists of one musician are the same on all of their devices (laptop, tablet, phone), without a server of ours and without accounts in the app. The user connects their own cloud once and taps **Sync now** when they want the devices to agree. Scope and the CEO's agreements: [M104](../../plan/milestones/M104-sync.md); the decision: [ADR P-0014](../decisions/P-0014-sync-with-the-users-own-cloud.md) (proposed).

## Behavior

### Where sync is offered *(planned)*

- Rule: the Settings screen gets a section **Sync**, after *Theme* and before *Data* ([settings.md](settings.md#settings-screen-m009)).
- Rule: the section lists the providers of the app's registry; in M104 there is one, Google Drive. The section's texts say "your cloud" and take the provider's name from the registry; no other screen names a provider.
- Rule: given the app runs at an address the provider's sign-in is not registered for (a preview), then the section shows only the text "Sync works only in the app at <prod address>." and no button.
- Rule: without a connected cloud the app works exactly as before; nothing leaves the device.

### Connect *(planned)*

- Rule: given no cloud is connected, then the section shows a short text, "Keep your songs and setlists the same on all your devices. They are stored in a hidden folder of your own Google Drive.", and the button **Connect Google Drive**.
- Rule: given the user taps it, then the app leaves for the provider's sign-in page and comes back to the Settings screen. Given the user agrees, then the cloud is connected and a first sync runs at once (see *Sync now*). Given the user cancels or refuses, then nothing is connected and a line says "Not connected. You cancelled the sign-in."
- Rule: the app asks only for access to its own hidden folder, never to the user's other files.

### Sync now *(planned)*

- Rule: given a cloud is connected, then the section shows the account (e.g. the e-mail address), the time of the last sync ("Last synced today at 18:04", or "Not synced yet") and the button **Sync now**.
- Rule: sync runs only when the user taps Sync now (or right after Connect). It never runs in the background, at start-up or after a change.
- Rule: given the sign-in has expired (after about an hour), then Sync now first passes through the provider's sign-in, usually without any input, comes back to the Settings screen and continues the sync on its own.
- Rule: given the user taps Sync now, then the button shows that it is working and cannot be tapped again until the sync ends.
- Rule: after a sync the songs and setlists on the device and in the cloud are the same: the merge of both (see *Merge*). A line says what happened, e.g. "Synced. 3 changes received, 1 sent." or "Synced. Everything was up to date."
- Rule: given the device is offline, then nothing changes and a line says "You are offline. Connect to the internet and try again."
- Rule: given the sync fails at any step, then the songs and setlists on the device are either all merged or not changed at all (never half), the cloud file is never left damaged, and a line says what went wrong in plain words with what to do (e.g. "Your cloud is full.", "Google Drive is not available now. Try again later."). Details go to the app log ([ADR P-0007](../decisions/P-0007-error-handling-and-logging.md)).
- Rule: given the cloud file was written by a newer version of the app, then nothing is written and a line says "Update the app on this device, then sync again."
- Rule: given the cloud file cannot be read (damaged), then nothing on the device changes, the cloud file is not overwritten and a line says so.

### Merge *(planned)*

- Rule: what is synced: songs (all fields, also the transpose shift and the notation), setlists (name, songs and their order) and deletions of songs and setlists.
- Rule: what stays on each device: font size, columns, theme, chord notation, *Show videos in play mode*, the places remembered by play mode, the backup reminder and the sync state itself (connected account, last sync).
- Rule: given a song or setlist exists only on one side, then after the sync it is on both.
- Rule: given the same song or setlist was changed on both sides since the last sync, then the later change wins, whole (the record, not single fields); the other change is lost. The same on every device, whichever syncs first.
- Rule: given a song or setlist was deleted on one device, then after a sync it is deleted on the other devices too — unless it was changed there after the delete, then the change wins and it comes back.
- Rule: a song deleted from the library stays in the setlists' song lists, as today; screens skip it.
- Rule: two copies of one song added separately on two devices (different ids) both stay; sync does not guess that they are the same song.
- Rule: songs or setlists on the device that the app cannot read (damaged records) are never overwritten by a sync.
- Rule: given the clocks of two devices differ, then a change made after a sync still wins over what that sync brought (a new change time is never earlier than the stored one).

### Disconnect *(planned)*

- Rule: given a cloud is connected, then the section has the button **Disconnect**. It forgets the connection on this device; the songs on the device and the copy in the cloud stay. A line says "Disconnected. Your copy in Google Drive stays. To remove the app's access, open your Google account's settings." with the link to the provider's page of connected apps.

### Reset data and samples *(planned)*

- Rule: *Reset data…* also disconnects the cloud; the copy in the cloud is not touched. The question gets one more line, shown only when a cloud is connected: "This device will also be disconnected from your cloud. The copy in your cloud stays: connect again and sync to bring it back." (Final wording with the UI task.)
- Rule: the sample songs and the sample setlist are saved, on the very first start and after a reset, as last changed at a fixed old time (1 January 2000), not at the moment of saving. So untouched samples on a new device never win over songs edited or deleted on another device. (Changes the *added and last changed at the moment of the reset* rule of [settings.md](settings.md#reset-data-m009) when built.)
- Rule: the backup of M008 (*Back up everything*) stays the way to keep a copy of one's own; sync is not a backup — a delete is synced too.

## UX and visual design

Not designed yet: the Sync section is an extension of the UI, so the UI task starts with a clickable prototype of 2–3 variants (how connect, status, Sync now, errors and disconnect sit in one card; [new-feature 3a](../../../.claude/skills/new-feature/SKILL.md)). Built from existing components (section heading, card, pill button, a status line).

## Notes for Design / Engineering

From the Engineering lead's analysis (2026-12-13). Working notes until M104 closes.

- **Layers:** `domain/sync-merge.js` (merge, ties, change time) and `domain/sync-file.js` (read and write the sync file, `syncVersion`); `data/database.js` version 3 with a store `deleted` (`{ id, kind: 'song' | 'setlist', deletedAt }`, written in the same transaction as a delete); `data/sync/connectors.js` (registry, origin filter), `data/sync/google-drive.js` (the only file with Google wording, URLs and types), `data/sync/sync-state.js` (localStorage: provider, account label, last sync), `data/sync/sync-run.js` (the steps of Sync now); `library-repository.js` gains `applySync` in one transaction; `ui/sync-flow.js` and a Settings section component. No dependency.
- **Connector contract:** `{ id, name, origins, signIn(), finishSignIn(url), hasToken(), account(), signOut(), read() → { text, revision }, write(text, revision) → { revision } }`. Errors: `name === 'SyncError'` with `code` one of `sign-in-needed`, `sign-in-cancelled`, `remote-changed`, `offline`, `denied`, `cloud-full`, `too-big`, `unavailable`; the UI words them.
- **Sign-in:** redirect to Google's auth endpoint with `response_type=token`, `scope=drive.appdata`, a random `state` and `login_hint`; a pending flag and `state` in `sessionStorage`. The router uses the hash, so `main.js` lets the connector read and strip `#access_token=…` (`history.replaceState`) **before the router starts**, checks `state`, then continues the pending sync. The account label comes from `about.get` (works with `drive.appdata`; no `openid` scope). No revoke on disconnect (Google's revoke endpoint has no CORS).
- **Sync now:** offline check → token or sign-in → `read()` and check the file → one IndexedDB transaction: read local, merge, write changed records and marks → if the result differs from the remote, `write()`; on `remote-changed` back to read (at most 3 tries) → save last sync time. A `401` mid-way goes to sign-in. Drive v3 has no compare-and-swap: check `version` right before the upload (best effort); a lost race loses nothing, each device sends its changes again next time.
- **Sync file:** P-0010 file with `deleted` and `syncVersion: 1`, name `setlist-sync.json` in `appDataFolder`; Drive allows duplicate names, so on read merge all of them, keep the oldest, delete the rest. Simple upload is documented up to 5 MB; a larger library needs a resumable upload (tech debt). A unit test pins the `Song` and `Setlist` field lists to `syncVersion`.
- **Ties:** equal times → a deletion mark wins, else the record whose JSON text sorts higher.
- **CSP:** `connect-src 'self' https://www.googleapis.com` (+ `https://oauth2.googleapis.com` only if code + PKCE is chosen). The service worker should let cross-origin requests pass untouched.
- **Origins:** the Google connector's registry entry lists prod and `http://localhost:<dev port>` (the e2e tests fake Google with Playwright routing).
- **Check on real devices (spike):** iPhone and iPad home-screen app (does the redirect come back into the app, does the Google session persist, does `sessionStorage` survive, any `disallowed_useragent`), Android installed PWA, Windows Chrome and Edge.

## Out of scope

- Sync in the background, at start-up or after every change (later tasks if wanted).
- OneDrive, Dropbox and other providers (the contract is ready for them; each is added when demand shows).
- Several clouds connected at once.
- Asking the user about a conflict (the newer change wins; asking may come later).
- Sharing songs with other people (the room, [M300](../../plan/milestones/M300-live-room.md)).
- Syncing the device's preferences.
- A backup into a folder of the user's cloud (works only in Chrome and Edge on a computer; dropped).

## Open questions

The CEO's decisions for [ADR P-0014](../decisions/P-0014-sync-with-the-users-own-cloud.md), each with the recommendation:

1. **Google project:** Personal (only the CEO, no warnings, no weekly re-consent; cannot be changed later), External in Testing (up to 100 users, a warning, consent every 7 days) or Production (own domain, privacy page). *Recommendation: Personal for phase 1, a new External project at the open-source release.*
2. **Sign-in:** a 1-hour token by redirect, nothing stored long-term (a short trip to Google on a Sync now after an hour) — or a stored refresh token, if the spike shows Google allows it without a secret. *Recommendation: the 1-hour token.*
3. **Conflicts:** the newer change wins, per song or setlist — or ask the user. *Recommendation: the newer wins; asking later if needed.*
4. **Samples at a fixed old time** (1 January 2000). *Recommendation: yes — otherwise a new device's samples can overwrite real edits.*
5. **Reset data also disconnects** and leaves the cloud copy. *Recommendation: yes.*
6. **Sync only on prod** (and localhost for development); previews show a note. *Recommendation: yes.*
7. **Deletion marks kept for ever** (about 80 bytes each). *Recommendation: yes — pruning could bring deleted songs back on a device that was long offline.*
