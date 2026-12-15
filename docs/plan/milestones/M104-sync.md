# M104 — Sync between devices

- **Status:** done — spec, ADR and tasks approved with the spec PR [#221](https://github.com/besnik/setlist/pull/221) (2026-12-13); P-0014 accepted after the T-137 spike (2026-12-14); T-135–T-145 done (2026-12-15). **Phase 1** (the CEO's own use; [roadmap](../roadmap.md#phases)).
- **Spec:** [sync.md](../../product/specs/sync.md); sync lines in [settings.md](../../product/specs/settings.md), [import-export.md](../../product/specs/import-export.md), [songs.md](../../product/specs/songs.md) and [setlists.md](../../product/specs/setlists.md).
- **ADR:** [P-0014 — Sync with the user's own cloud](../../product/decisions/P-0014-sync-with-the-users-own-cloud.md) (accepted 2026-12-14), decided by the CEO; it moves two rules of [P-0004](../../product/decisions/P-0004-tech-stack-and-architecture.md) (no backend, all data stays on the device).

## Goal

The songs and setlists of one musician are the same on all of their devices (laptop, tablet, phone), without a server of ours and without accounts in the app.

## Try it

On prod (`https://setlist.halitestudios.workers.dev/`, not on a preview): Settings → *Sync* → **Connect Google Drive** on two devices, change a song on one, tap **Sync now** on both. Change the same song on both before syncing to see the conflict steps. The Google project is in *Testing*: only the test users added by the CEO can sign in.

## Scope

- Google Drive as the first provider, in the app's hidden folder (`appDataFolder`), signed in from the browser without a server of ours; a small connector contract and a registry, so OneDrive or Dropbox is one more connector.
- Deletion marks and change times in the database (version 3); the sync file; the merge as a pure function.
- Only a **Sync now** button: no sync in the background, at start-up or after a change.
- The Sync section in Settings and the conflict steps, song by song.

## Key decisions

Not recorded elsewhere (the rest is in P-0014 and sync.md):

- No own domain for phase 1: the sign-in works from the `workers.dev` address; moving later means signing in again (CEO, 2026-12-09).
- Providers are replaceable from the first task: one sync format owned by the app, a narrow connector contract, a registry, no provider wording or types outside the provider's module (CEO, 2026-12-09; the module rule in [ARCHITECTURE.md](../../../ARCHITECTURE.md#layers-of-the-app), 2026-12-14). Each provider's own limits are checked when it is added.
- The backup into a folder of the user's cloud (the old inbox idea) dropped: it works only in Chrome and Edge on a computer (GM, 2026-12-09, confirmed in the analysis).
- The Google project is External, owned by the CEO's own Google account, in *Testing* for phase 1 and published to *Production* in the same project at the public release (CEO, 2026-12-13).
- Variant A of the T-143 prototype for both the Sync section and the conflict steps (CEO, 2026-12-14).

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| T-135 | Cleanup carried over from the M103 architecture check: the three longest paragraphs of `ARCHITECTURE.md` split into short bullets before the data-layer changes. Docs only | standard — a docs edit, no code | none | done | [#219](https://github.com/besnik/setlist/pull/219) |
| T-137 | Spike on real devices with a throwaway page and the CEO's Google project: the redirect sign-in and a read and write of `appDataFolder` work on iPhone, iPad, Android and Windows; code + PKCE without a secret is refused; Drive can return an older copy for a few seconds after a write. Its result accepted P-0014 | hard — security, an open design choice | [ARCHITECTURE.md — sync](../../../ARCHITECTURE.md#layers-of-the-app) | done | [#223](https://github.com/besnik/setlist/pull/223) |
| T-138 | Deletion marks and change times: database version 3 (`deleted`, `syncBase`), a change time always later than the stored one, samples at a fixed old time, Reset data forgets the marks. Unit tests of the database and the repositories | hard — storage schema | [sync.md — Merge](../../product/specs/sync.md#merge), [Reset data and samples](../../product/specs/sync.md#reset-data-and-samples) | done | [#224](https://github.com/besnik/setlist/pull/224) |
| T-139 | The sync file (`domain/sync-file.js`) with deletion marks and `syncVersion`; a newer version is refused, one unusable record makes the file damaged. A unit test pins the record fields to the version | hard — a shared data format | [sync.md — Sync now](../../product/specs/sync.md#sync-now) | done | [#225](https://github.com/besnik/setlist/pull/225) |
| T-140 | The merge (`domain/sync-merge.js`), a pure function of the device, the cloud and the base, with conflicts and the user's choices. Unit tests, also that repeating a sync changes nothing | hard — new module, the core contract | [sync.md — Merge](../../product/specs/sync.md#merge) | done | [#227](https://github.com/besnik/setlist/pull/227) |
| T-141 | The connector contract, the registry and the Sync now run (`data/sync/`), `applySync` in one transaction. Unit tests with a fake connector (offline, remote changed, retry, newer and damaged file) | hard — new component and contract | [sync.md — Sync now](../../product/specs/sync.md#sync-now) | done | [#228](https://github.com/besnik/setlist/pull/228) |
| T-142 | The Google Drive connector: the redirect sign-in handled before the router, read and write of the one sync file, the CSP `connect-src`. Unit tests with Drive faked | hard — security-sensitive | [sync.md — Connect](../../product/specs/sync.md#connect) | done | [#229](https://github.com/besnik/setlist/pull/229) |
| T-143 | A throwaway prototype of 2–3 variants of the Sync section and the conflict steps; the CEO chose variant A and its look went into sync.md | standard — a throwaway prototype, no app code | [sync.md — UX and visual design](../../product/specs/sync.md#ux-and-visual-design) | done | [#230](https://github.com/besnik/setlist/pull/230) |
| T-144 | The Sync section in Settings: connect, Sync now, last sync, the messages, not on previews, disconnect, the Reset data line, the import rule. One e2e test with Google's sign-in and Drive faked | hard — a new flow across Settings, import and reset | [Sync now](../../product/specs/sync.md#sync-now), [Disconnect](../../product/specs/sync.md#disconnect) | done | [#231](https://github.com/besnik/setlist/pull/231) |
| T-145 | The conflict steps: the summary question, one step per conflict, Keep both / mine / the cloud's, *Do the same for the remaining*, Back and Cancel, the cloud changed meanwhile. Covered in the same e2e test | hard — a new multi-step flow | [sync.md — Conflicts](../../product/specs/sync.md#conflicts) | done | [#233](https://github.com/besnik/setlist/pull/233) |

## Architecture review

Engineering lead, 2026-12-15: the layers hold — Google's name and API only in `data/sync/google-drive.js`, `main.js` stays wiring; 5 new e2e tests, each a flow or real IndexedDB, the variants unit-tested. Fixed in the close PR: a stale test header, the trigger of the `google-drive.js` debt, the shared `songNameKey`. To tech debt: split `mergeLibraries` before its next change. For the [M201](M201-starter-content.md) analysis: starter songs must survive the first sync of two devices (fixed ids and the samples' time, or an import). No cleanup task proposed.
