# M104 — Sync between devices

- **Status:** in progress — analysis done, spec in draft, ADR accepted after the T-137 spike (2026-12-14). **Phase 1** (the CEO's own use; [roadmap](../roadmap.md#phases)): it comes after [M103](M103-deploy-and-environments.md), which gives the app a stable address for the sign-in.
- **Spec:** [sync.md](../../product/specs/sync.md) (draft).
- **ADR:** [P-0014](../../product/decisions/P-0014-sync-with-the-users-own-cloud.md) (accepted), decided by the CEO. Sync moves two rules of [ADR P-0004](../../product/decisions/P-0004-tech-stack-and-architecture.md) (no backend, all data stays on the device) and may need a new dependency or new addresses in the Content-Security-Policy.

## Goal

The songs and setlists of one musician are the same on all of their devices (laptop, tablet, phone), without a server of ours and without accounts in the app.

## Outline

Agreed in chat (CEO, 2026-12-09):

- **Devices:** Windows (Chrome, Edge), Android (Chrome) and iPhone and iPad (Safari). Safari's limits on a home screen app and on stored sign-ins must be checked on a real device.
- **Own domain (CEO, 2026-12-09):** not required for phase 1 — the app can sign in from its `workers.dev` address (M103, after the switch). The analysis checks what Google requires (a privacy page, a verification of the app, a limit of test users, how long a sign-in lasts in the testing mode). Once sync works, moving to an own domain later is easy: the user signs in again and the songs come back from their own cloud.
- **Cloud:** Google Drive is the first provider, in the hidden folder of the app (`appDataFolder`), signed in from the browser without a server of ours. It is only **one of many**: OneDrive and Dropbox may follow, as demand shows (CEO, 2026-12-09). Adding another provider later must not change the merge, the data model or the Sync screen, so the code is built for it from the first task (see *Providers are replaceable* below).
- **When:** only a **Sync now** button. No sync in the background, none after every change, none at start-up; they may become later tasks.
- **First step of the old inbox idea dropped (GM, to be confirmed in the analysis):** a backup written into a folder of the user's cloud works only in Chrome and Edge on a computer, so it would not serve the phone. The M008 backup file moved by hand stays as it is.
- **Analysis first, after the milestone starts** (CEO, 2026-12-09): one run of the Engineering lead on the sign-in (OAuth in a browser app, token storage, how long it lasts, what Google requires for a published app), the limits of the browsers, the Content-Security-Policy and the model of a conflict. Its result is the ADR for the CEO to decide.

## Providers are replaceable

Agreed in chat (CEO, 2026-12-09). The sync is built around a small provider contract, and Google Drive is its first implementation:

- **One sync format, owned by the app:** the file that holds the library (songs, setlists, times of change, marks of deleted records) is the same whichever cloud stores it. The merge is a pure function that knows nothing about any cloud.
- **One narrow connector contract:** connect (sign in), disconnect, read the one sync file, write it (with a check that it did not change meanwhile), and a readable error. A connector knows only its own cloud's sign-in and file API.
- **A registry of providers:** the Sync section lists the available providers from one place; the user connects one provider at a time (several at once only if demand shows). Adding OneDrive or Dropbox means one new connector, its sign-in registration and its addresses in the Content-Security-Policy — no change elsewhere.
- **No Google wording or Google types outside the Google connector** (the UI says "your cloud", the provider's name comes from the registry). The connector is a module or folder named after the provider ([ARCHITECTURE.md — Layers of the app](../../../ARCHITECTURE.md#layers-of-the-app), CEO, 2026-12-14).
- Each provider's own limits (sign-in lifetime, file size, rate limits, store review) are checked when that provider is added, not in this milestone.

## Questions for the analysis

- What is the smallest connector contract that Google Drive, OneDrive and Dropbox can all satisfy (OneDrive and Dropbox offer sign-in with PKCE for browser apps; Google refuses PKCE without a client secret, T-137), and what does the first connector prove about it?

- Which sign-in works in a PWA on all three systems, and where is the token kept safely?
- Does the app need its own domain and a privacy page before Google lets it ask for the sign-in ([inbox](../inbox.md): own domain)?
- What does the data model need for a merge: a time of the last change and a mark of a deleted song or setlist on every record (a new version of the database, [ADR P-0009](../../product/decisions/P-0009-song-storage.md))?
- How are two changes of the same song resolved (the newer wins, or the user is asked, as in the import of M008)?
- What does the user see: connect, Sync now, the last sync, an error, offline, disconnect?
- What does *Reset data* do to the connection, and does the backup (M008) stay the way to keep a copy?
- Where do connectors live in the layers of `ARCHITECTURE.md`? They do network I/O, so they are neither `domain` nor plain storage (e.g. `data/sync/`) (M103 architecture check).
- Does sign-in work on previews? Every preview has its own origin (`pr-<number>-setlist…workers.dev`) and a redirect address cannot be registered per preview; making it work would put knowledge of environments into the app, which M103 avoided on purpose. Decide explicitly, e.g. sync only on prod (M103 architecture check).

## Likely tasks (not tasks yet)

1. Analysis and the ADR.
2. The data model: the time of the last change and the mark of a deleted record.
3. The merge of two libraries as a pure, unit-tested function.
4. The provider contract and the registry, then the Google Drive connector as its first implementation: the sign-in, read and write of one file.
5. The *Sync* section in Settings: connect, Sync now, the status, disconnect (a clickable prototype of 2–3 variants first).

## Tasks

Proposed in the spec PR (GM, 2026-12-13, from the Engineering lead's analysis); approved when the CEO merges it and accepts [P-0014](../../product/decisions/P-0014-sync-with-the-users-own-cloud.md). Order: T-137 first (its result may change P-0014); then T-138, T-139 and T-140 in any order; T-141 after T-139 and T-140; T-142 after T-141; T-143 after T-142; T-144 after T-143; T-145 after T-144.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-135 | Cleanup carried over from the M103 architecture check: split the three longest paragraphs of `ARCHITECTURE.md` (the domain list, `database.js`, the routing table of how screens close) into short bullets, so the data-layer changes of this milestone stay readable. Docs only, no behavior change; before the data-model task | standard — a docs edit, no code | none | done | [#219](https://github.com/besnik/setlist/pull/219) |
| T-137 | Spike on real devices, outside the repository: the CEO creates the Google project under the CEO's own Google account (External, Testing; Drive API; scope `drive.appdata`; the CEO's own account as a test user; a Web client for prod and localhost) and passes on the client id (the secret is ignored); the GM guides step by step; a throwaway page tests the redirect sign-in and one read and write of `appDataFolder` on iPhone and iPad (home-screen app), Android (installed) and Windows (Chrome, Edge), and whether code + PKCE works without a secret. The result decides P-0014 before any app code. Result: works on all of them; code + PKCE without a secret is refused; Drive can return an older copy for a few seconds after a write (merge rule and notes in sync.md) | hard — security, an open design choice | [sync.md — Notes](../../product/specs/sync.md#notes-for-design--engineering) | done | [#223](https://github.com/besnik/setlist/pull/223) |
| T-138 | Deletion marks and change times: database version 3 with the `deleted` store written with every delete and the `syncBase` store, the change-time rule (always later than the stored time), *Reset data…* forgets the marks, samples saved at the fixed old time; updates the sample rules of songs.md and setlists.md, the Reset data rule of settings.md and adds the P-0014 note to P-0004. After T-137 | hard — storage schema | [sync.md — Merge](../../product/specs/sync.md#merge-planned), [Reset data and samples](../../product/specs/sync.md#reset-data-and-samples-planned) | done | [#224](https://github.com/besnik/setlist/pull/224) |
| T-139 | The sync file: `domain/sync-file.js` reads and writes the Setlist file with `deleted` and `syncVersion`, refuses a newer `syncVersion`; a unit test pins the record fields to the version. After T-137 | hard — a shared data format | [sync.md — Notes](../../product/specs/sync.md#notes-for-design--engineering) | done | [#225](https://github.com/besnik/setlist/pull/225) |
| T-140 | The merge: `domain/sync-merge.js`, a pure function of this device, the cloud and the base: changes of one side pass, conflicts are returned, the user's choices applied (Keep both, Keep mine, Keep the cloud's), a change beats a delete, a cloud record older than the base is not a cloud change, the first sync, taking deleted songs out of setlists, damaged local records kept; unit tests (repeating a sync changes nothing). After T-137 | hard — new module, the core contract | [sync.md — Merge](../../product/specs/sync.md#merge-planned) | done | [#227](https://github.com/besnik/setlist/pull/227) |
| T-141 | Connector contract, registry and the Sync now run: `data/sync/connectors.js`, `sync-state.js`, `sync-run.js`, `applySync` in `library-repository.js`; unit tests with a fake connector (offline, remote changed, retry, newer file, damaged file). After T-139 and T-140 | hard — new component and contract | [sync.md — Sync now](../../product/specs/sync.md#sync-now-planned) | done | [#228](https://github.com/besnik/setlist/pull/228) |
| T-142 | The Google Drive connector: `data/sync/google-drive.js`, the redirect sign-in handled in `main.js` before the router, the cases of *Coming back from the sign-in*, `about.get`, read and write of `setlist-sync.json` (`cache: 'no-store'`), the CSP `connect-src`. After T-141 | hard — security-sensitive | [sync.md — Connect](../../product/specs/sync.md#connect-planned) | done | [#229](https://github.com/besnik/setlist/pull/229) |
| T-143 | Prototype of the *Sync* section and the conflict steps: one clickable page with 2–3 variants of connect, status, Sync now, the messages, disconnect and resolving conflicts one by one, outside the repository; the CEO picks one and the look goes into sync.md's UX section. After T-142. Result: the CEO chose variant A for the section and the steps | standard — a throwaway prototype, no app code | [sync.md — UX and visual design](../../product/specs/sync.md#ux-and-visual-design) | done | [#230](https://github.com/besnik/setlist/pull/230) |
| T-144 | The *Sync* section in Settings as chosen in T-143: connect, Sync now, last sync, the messages, one sync across tabs, not available on previews, disconnect, the Reset data line and disconnect, the import rule (the backup reminder rule of a sync is built in T-141); settings.md's list of sections updated; one e2e test with Google faked. After T-143 | hard — a new flow across Settings, import and reset | [Sync now](../../product/specs/sync.md#sync-now-planned), [Disconnect](../../product/specs/sync.md#disconnect-planned), [Other features](../../product/specs/sync.md#other-features-with-sync-planned), [Reset data](../../product/specs/sync.md#reset-data-and-samples-planned) | done | [#231](https://github.com/besnik/setlist/pull/231) |
| T-145 | Conflicts in the UI as chosen in T-143: the summary question, the steps one by one (versions with time, key, lines), Keep both, Keep mine, Keep the cloud's, *Do the same for the remaining*, Back and Cancel, the cloud changed meanwhile; one e2e test. After T-144 | hard — a new multi-step flow | [sync.md — Conflicts](../../product/specs/sync.md#conflicts-planned) | done | [#233](https://github.com/besnik/setlist/pull/233) |
