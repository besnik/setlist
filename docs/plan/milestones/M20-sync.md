# M20 — Sync between devices

- **Status:** not started — only the outline is written (CEO, 2026-12-09). Far ahead (CEO, 2026-12-09: numbered M20 on purpose, so the milestones before it can be added in between): it waits for the app's own, official domain. The analysis, the ADR, the spec and the tasks are made when the milestone starts.
- **Spec:** none yet.
- **ADR:** needed, decided by the CEO. Sync moves two rules of [ADR P-0004](../../product/decisions/P-0004-tech-stack-and-architecture.md) (no backend, all data stays on the device) and may need a new dependency or new addresses in the Content-Security-Policy.

## Goal

The songs and setlists of one musician are the same on all of their devices (laptop, tablet, phone), without a server of ours and without accounts in the app.

## Outline

Agreed in chat (CEO, 2026-12-09):

- **Devices:** Windows (Chrome, Edge), Android (Chrome) and iPhone and iPad (Safari). Safari's limits on a home screen app and on stored sign-ins must be checked on a real device.
- **Depends on the own domain:** signing in with Google from a published app most likely needs the app's own domain and a privacy page, so the inbox decision on the domain ([own domain](../inbox.md)) comes first (CEO, 2026-12-09).
- **Cloud:** Google Drive, in the hidden folder of the app (`appDataFolder`), signed in from the browser without a server of ours. Other services (OneDrive, Dropbox) come later, if ever.
- **When:** only a **Sync now** button. No sync in the background, none after every change, none at start-up; they may become later tasks.
- **First step of the old inbox idea dropped (GM, to be confirmed in the analysis):** a backup written into a folder of the user's cloud works only in Chrome and Edge on a computer, so it would not serve the phone. The M8 backup file moved by hand stays as it is.
- **Analysis first, after the milestone starts** (CEO, 2026-12-09): one run of the Engineering lead on the sign-in (OAuth in a browser app, token storage, how long it lasts, what Google requires for a published app), the limits of the browsers, the Content-Security-Policy and the model of a conflict. Its result is the ADR for the CEO to decide.

## Questions for the analysis

- Which sign-in works in a PWA on all three systems, and where is the token kept safely?
- Does the app need its own domain and a privacy page before Google lets it ask for the sign-in ([inbox](../inbox.md): own domain)?
- What does the data model need for a merge: a time of the last change and a mark of a deleted song or setlist on every record (a new version of the database, [ADR P-0009](../../product/decisions/P-0009-song-storage.md))?
- How are two changes of the same song resolved (the newer wins, or the user is asked, as in the import of M8)?
- What does the user see: connect, Sync now, the last sync, an error, offline, disconnect?
- What does *Reset data* do to the connection, and does the backup (M8) stay the way to keep a copy?

## Likely tasks (not tasks yet)

1. Analysis and the ADR.
2. The data model: the time of the last change and the mark of a deleted record.
3. The merge of two libraries as a pure, unit-tested function.
4. The cloud connector: the sign-in, read and write of one file.
5. The *Sync* section in Settings: connect, Sync now, the status, disconnect (a clickable prototype of 2–3 variants first).

## Tasks

None yet. IDs are given when the CEO approves the spec.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
