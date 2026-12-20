# Sync

- **Status:** draft

## Purpose

The songs and setlists of one musician are the same on all of their devices (laptop, tablet, phone), without a server of ours and without accounts in the app. The user connects their own cloud once and taps **Sync now** when they want the devices to agree. Sync is not a backup — a delete is synced too; the backup of M008 (*Back up everything*) stays the way to keep a copy of one's own. Scope and the CEO's agreements: [M104](../../plan/milestones/M104-sync.md); the decision: [ADR P-0014](../decisions/P-0014-sync-with-the-users-own-cloud.md).

## Behavior

### Where sync is offered

- Rule: the Settings screen gets a section **Sync**, after *Theme* and before *Data* ([settings.md](settings.md#settings-screen-m009)).
- Rule: the section lists the providers of the app's registry; today there is one, Google Drive. The section's texts say "your cloud" and take the provider's name from the registry; no other screen names a provider.
- Rule: given the app runs at an address that is not among the addresses the provider's sign-in is registered for (a preview), then the section shows only the text "Sync works only in the app at <address>." and no button. The address is the first registered address of the provider's registry entry (prod), not a setting of the environment.
- Rule: without a connected cloud the app works exactly as before; nothing leaves the device.

### Connect

- Rule: given no cloud is connected, then the section shows a short text, "Keep your songs and setlists the same on all your devices. They are stored in a hidden folder of your own Google Drive.", and the button **Connect Google Drive**.
- Rule: given the user taps it, then the app leaves for the provider's sign-in page and comes back to the Settings screen. Given the user agrees, then the cloud is connected and a first sync runs at once (see *Sync now*). Given the user cancels or refuses, then nothing is connected and a line says "Not connected. You cancelled the sign-in."
- Rule: the app asks only for access to its own hidden folder, never to the user's other files.

### Coming back from the sign-in

- Rule: the app knows a sign-in it started only within the same tab or home-screen app window. Given the app opens with an answer of the sign-in, then it removes the answer from the address at once (it never stays in the address bar or the history) and shows the Settings screen.
- Rule: given the answer does not belong to a sign-in this tab started (the tab or the app was closed meanwhile, the answer was altered, or the sign-in came back in another browser window, e.g. Safari instead of the home-screen app), then nothing is connected, no sync runs and a line says "Sign-in did not finish. Try again."
- Rule: given the answer is valid, then the connect or the sync that started the sign-in continues on its own.
- Rule: given the user cancels the sign-in that a Sync now left for (the cloud stays connected), then nothing is synced and a line says "Sync cancelled. Nothing was changed."

### Sync now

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

### Merge

What reaches the other side by itself and what the user decides (CEO, 2026-12-13: nothing is overwritten silently when both sides changed; the user decides song by song).

- Rule: what is synced: songs (all fields, also the transpose shift and the notation), setlists (name, songs and their order) and deletions of songs and setlists.
- Rule: what stays on each device: font size, columns, theme, chord notation, *Show videos in play mode*, the places remembered by play mode, the backup reminder and the sync state itself (connected account, last sync).
- Rule: every song and setlist has a time of its last change; a new change time is always later than the stored one (at least 1 ms), even when the device's clock is behind. A deleted song or setlist leaves a deletion mark, its time later than the last change of what was deleted; saving a song or setlist with the same id again (an edit of a song deleted in another tab, an import) drops the mark: an id is a record or a mark, never both.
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

### Conflicts

- Rule: given a sync finds conflicts, then nothing is saved yet and a question shows first:
  - title: "Changed on both sides",
  - a summary, e.g. "3 songs and 1 setlist were changed on this device and in your cloud since the last sync. Decide for each which version to keep." (singular and plural as needed),
  - buttons: **Resolve** (accent) and **Cancel**.
- Rule: Resolve shows the conflicts one by one, songs first (by title), then setlists (by name). Each step shows:
  - a counter, "1 of 4",
  - the song as "<title> — <artist>" ("Unknown artist" when empty), or the setlist as "<name> (setlist)",
  - one line per version, **This device** and **Your cloud**, each with the time of its last change ("today 18:04", "yesterday 21:10", "12 December 18:04"); for a song also its key with the transposition (the key chip and e.g. "(+2)", see *UX and visual design*) and the number of lines of its text, and *(M203)*, when the tags of the two versions differ, its tags ("Tags: Christmas, folk", or "No tags"); for a setlist its name and number of songs,
  - three choices: **Keep both** (accent, recommended), **Keep mine**, **Keep the cloud's**,
  - a checkbox **Do the same for the remaining N** (shown when at least one more conflict follows the current one; N counts only those after it),
  - **Back** to the previous conflict (not on the first) and **Cancel**.
- Rule: **Keep both**: the cloud's version keeps its id (so the other devices are not affected) and this device's version is added as a new song or setlist with a new id and " (2)" (or the next free number) after its title or name, as *Keep both* of the import ([import-export.md](import-export.md#keep-both-the-recommended-choice)). The setlists on this device keep pointing to the id, now the cloud's version.
- Rule: **Keep mine**: this device's version is kept and sent to the cloud. **Keep the cloud's**: the cloud's version replaces this device's.
- Rule: the choices are applied only after the last conflict, all at once together with the rest of the sync. Given the user cancels at any step (Cancel, Escape, Back of the browser, the Android back gesture), then nothing is changed on the device or in the cloud, and a line says "Sync cancelled. Nothing was changed."
- Rule: given the cloud file changed while the user was deciding (another device synced), then nothing is saved and a line says "Another device synced meanwhile. Sync again." The next sync asks again only about what is still in conflict.

### Other features with sync

- Rule: **Import** ([import-export.md](import-export.md#import)) reads a cloud sync file as any Setlist file and ignores its deletion marks. A song or setlist that an import saves gets a new change time (later than any deletion mark of its id), so the next sync keeps it.
- Rule: **Backup reminder** ([import-export.md](import-export.md#backup-reminder-m101)): a sync that received changes counts as a change of the data; one that only sent changes or found everything up to date does not. Disconnect does not touch the reminder.

### Disconnect

- Rule: given a cloud is connected, then the section has the button **Disconnect**. It forgets the connection and what was remembered at the last sync on this device (the next sync is a first sync); the songs on the device and the copy in the cloud stay. A line says "Disconnected. Your copy in Google Drive stays. To remove the app's access, open your Google account's settings." with the link to the provider's page of connected apps.

### Reset data and samples

- Rule: *Reset data…* also disconnects the cloud; the copy in the cloud is not touched. Given a cloud is connected, then the question has one more line: "This device will also be disconnected from your cloud. The copy in your cloud stays: connect again and sync to bring it back."
- Rule: *Reset data…* writes no deletion marks and forgets the stored ones and what was remembered at the last sync. So a later sync brings the cloud copy back whole.
- Rule: the sample songs and the sample setlists are saved, on the very first start and after a reset, as added and last changed at a fixed old time (1 January 2000), not at the moment of saving. So untouched samples on a new device never cause a conflict and never win over songs edited or deleted on another device; a sample deleted earlier on another device stays deleted after the sync. ([settings.md](settings.md#reset-data-m009), [songs.md](songs.md#manage-songs-m005), [setlists.md](setlists.md#sample-setlist))

## UX and visual design

Chosen by the CEO from a prototype (T-143, 2026-12-14): **variant A** for both the Sync section and the conflict steps. Rejected:

- **Sync section B** — a status block with a coloured dot (Synced / Not synced / Syncing…) that takes the message in its place, *Disconnect* and *Sync now* side by side at the end of the card: a dot is one more symbol to learn, and a failure hid the account.
- **Sync section C** — one compact row (provider, last sync, a small *Sync now*), the account and *Disconnect* in a sheet behind the row: *Disconnect* hidden one tap deeper, and the small button is harder to hit.
- **Conflict steps B** — a full screen with three choice cards that hold the versions (a tap goes on at once): a new screen and a new component for a rare flow.
- **Conflict steps C** — a sheet with three radio choices and *Next* / *Done*: one tap more per conflict.

The Sync section is part of the Settings screen, a browse screen ([guidelines](../design/guidelines.md#principles)). Built from existing components: the section heading and card of Settings, the pill button, the dialog with stacked buttons, the key chip and the checkbox row ([guidelines](../design/guidelines.md)). No new token or text style.

### Sync section

Sizes and colours live in the app's styles (`settings-screen.css`, `forms.css`). The section heading **Sync** and one card, as the other sections of Settings ([settings.md](settings.md#settings-screen)), between *Theme* and *Data*. The card shows one of three states.

```
Not connected                         Connected
┌────────────────────────────────┐    ┌────────────────────────────────┐
│ Keep your songs and setlists   │    │ Google Drive                   │  provider: row, ink
│ the same on all your devices.  │    │ musician@example.com           │  account: small, muted
│ They are stored in a hidden    │    │ Last synced today at 18:04     │  last sync: small, muted
│ folder of your own Google      │    │ ┌────────────────────────────┐ │
│ Drive.                         │    │ │         Sync now           │ │  accent pill, full card width
│ ┌────────────────────────────┐ │    │ └────────────────────────────┘ │
│ │   Connect Google Drive     │ │    │ Synced. 3 changes received,    │  message line (only when there is
│ └────────────────────────────┘ │    │ 1 sent.                        │  one): small
│ Not connected. You cancelled   │    │ ┌────────────────────────────┐ │
│ the sign-in.                   │    │ │        Disconnect          │ │  plain outline pill,
└────────────────────────────────┘    │ └────────────────────────────┘ │  full width
  text: body, muted;                  └────────────────────────────────┘
  Connect: accent pill, full width;
  message line below

Preview (no sign-in registered for this address)
┌────────────────────────────────┐
│ Sync works only in the app at  │  body, muted; the address in ink,
│ https://setlist.halitestudios. │  wraps anywhere; no button
│ workers.dev.                   │
└────────────────────────────────┘
```

- **Buttons** at the full width of the card, as *Reset data…* of the Data section: *Connect Google Drive* and *Sync now* are the accent pill (the one action of the card), *Disconnect* a plain outline pill, so it shows on the surface card.
- **While a sync runs:** *Sync now* shows a small turning circle (still under `prefers-reduced-motion`) and the text "Syncing…", and both buttons are disabled (the pill's disabled state), *Disconnect* too. The message line of the last action is gone. While the conflict questions are open, the card stays in this state behind the dialog. Given the sync passes through the sign-in, the app leaves the page and comes back with the button in the same state until the sync ends.
- **The message line** (every line of *Connect*, *Coming back from the sign-in*, *Sync now*, *Conflicts* and *Disconnect*): one paragraph in `small`, ink for a result or a cancel ("Synced. …", "Sync cancelled. …", "Not connected. You cancelled the sign-in.", "Disconnected. …") and the danger colour for a failure (every other line); a status region, so a screen reader reads it. Without a connection it sits below *Connect*; with one, between *Sync now* and *Disconnect*. It shows the outcome of the last action only, and it belongs to the screen: leaving Settings forgets it. In *Disconnect*'s line, "your Google account's settings" is the link to the provider's page of connected apps, in the style of the About screen's address link; it opens in a new tab.
- **On a 320 px phone** the card and the dialog never scroll sideways: the longest button texts ("Connect Google Drive", "Keep the cloud's") stay on one line; the account, the preview's address and the titles wrap. In landscape the step scrolls inside the sheet, so every choice and *Cancel* stay reachable.
- **Refused access** (`denied`): the card goes back to *Not connected*, with the failure line below *Connect Google Drive*.
- **Reset data…** adds its line about the cloud as a third paragraph of the question ([settings.md — Reset question](settings.md#reset-question-and-failure-message)), only when a cloud is connected.

### The conflict question and steps

The dialog component ([guidelines — Dialog](../design/guidelines.md#dialog)): a bottom sheet on a phone, a centered card on a wider screen. The summary question is a dialog of its own; Resolve replaces its content by the first step, and each choice the step by the next one, in the same dialog (no closing and opening between the steps).

```
├────────────────────────────────┤      ├────────────────────────────────┤
│ Changed on both sides          │      │ 1 of 4                         │  counter: small, muted
│ 3 songs and 1 setlist were     │      │ Hallelujah — Leonard Cohen     │  title: row, wraps
│ changed on this device and in  │      │ ┌────────────────────────────┐ │
│ your cloud since the last      │      │ │ This device                │ │  version box: bg colour;
│ sync. Decide for each which    │      │ │ today 18:04 · [A] (+2) ·   │ │  label body semibold,
│ version to keep.               │      │ │ 42 lines                   │ │  details small muted
│          ┌──────┐ ┌─────────┐  │      │ └────────────────────────────┘ │
│          │Cancel│ │ Resolve │  │      │ ┌────────────────────────────┐ │
│          └──────┘ └─────────┘  │      │ │ Your cloud                 │ │
└────────────────────────────────┘      │ │ yesterday 21:10 · [G] ·    │ │
  Cancel plain outline,                 │ │ 40 lines                   │ │
  Resolve accent                        │ └────────────────────────────┘ │
                                        │ ┌────────────────────────────┐ │
                                        │ │        Keep both           │ │  accent pill, full width
                                        │ └────────────────────────────┘ │
                                        │ ┌────────────────────────────┐ │
                                        │ │        Keep mine           │ │  plain outline pills,
                                        │ └────────────────────────────┘ │  full width
                                        │ ┌────────────────────────────┐ │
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

## Notes for Design / Engineering

The layers, the connector contract, the sign-in, the steps of Sync now, the sync file, the CSP and the limits of the platforms checked on real devices: [ARCHITECTURE.md — Layers of the app](../../../ARCHITECTURE.md#layers-of-the-app) (`domain/sync-*.js`, `data/sync/`, `ui/sync-*.js`), [Security](../../../ARCHITECTURE.md#security) and the code.

## Out of scope

- Sync in the background, at start-up or after every change (later tasks if wanted).
- OneDrive, Dropbox and other providers (the contract is ready for them; each is added when demand shows).
- Several clouds connected at once.
- Syncing in one direction only (replace the cloud with this device, or this device with the cloud): [inbox](../../plan/inbox.md); the backup and import of M008 cover a recovery.
- Sharing songs with other people (the room, [M300](../../plan/milestones/M300-live-room.md)).
- Syncing the device's preferences.
- A backup into a folder of the user's cloud (works only in Chrome and Edge on a computer; dropped).

## Open questions

Agreed in chat (CEO, 2026-12-13): the 1-hour sign-in by redirect, nothing stored long-term; samples at a fixed old time; *Reset data* also disconnects; sync only on prod (and localhost); deletion marks kept for ever; conflicts decided by the user song by song; the Google project is External, in *Testing* for phase 1 and published to *Production* in the same project in phase 2 ([M214](../../plan/milestones/M214-google-production.md), CEO 2026-12-19: without brand verification), owned by the CEO's own Google account, whose address is the contact on the consent screen, on the `workers.dev` address (no own domain).

Answered by the analysis of [M214](../../plan/milestones/M214-google-production.md) (2026-12-19): Google cannot verify a brand on `halitestudios.workers.dev` (on the Public Suffix List; no DNS of ours), so the name and logo on the consent screen wait for the own domain ([inbox](../../plan/inbox.md)); *Production* without a brand has no list of test users and no weekly consent.
