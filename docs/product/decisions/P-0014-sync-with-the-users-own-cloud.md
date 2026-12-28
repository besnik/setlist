# P-0014. Sync with the user's own cloud

- **Status:** accepted
- **Date:** 2026-12-13 (proposed), 2026-12-14 (accepted after the T-137 spike)
- **Decided by:** CEO
- **Area:** product

## Context

M104 makes the songs and setlists of one musician the same on all of their devices ([M104](../../plan/milestones/M104-sync.md), spec [sync.md](../specs/sync.md)). [ADR P-0004](P-0004-tech-stack-and-architecture.md) says the app has no backend and all data stay on the device. Sync must keep the spirit of that rule: no server of ours, no accounts in the app, no runtime dependency.

Facts checked by the Engineering lead's analysis (2026-12-13, sources in the M104 spec PR):

- A browser app with no server of its own gets a **1-hour access token** from Google (the token flow, by a redirect or a popup); Google asks for consent only the first time, later sign-ins pass without input while the Google session is alive. Google documents no refresh token for a pure browser app; the T-137 spike confirmed that code + PKCE without a client secret is refused (`invalid_request: client_secret is missing`). Microsoft (24-hour refresh token) and Dropbox (long-lived refresh token) both offer PKCE without a secret for browser apps.
- The scope `drive.appdata` (a hidden folder only our app can read) is **non-sensitive**: no Google verification is needed. A Google project can be *Personal* (only its owner signs in, no warning screen, no 7-day expiry, cannot be changed later), *Testing* (up to 100 test users, a warning, consent expires after 7 days) or *Production* (no verification for this scope; a name and logo need brand verification on an own domain).
- Google needs exact redirect addresses, so the previews of [P-0013](P-0013-previews-and-prod-on-cloudflare-workers.md) (one origin per PR) cannot sign in.
- Drive v3 has no documented compare-and-swap write; Dropbox (`rev`) and OneDrive (`eTag`, `If-Match`) have one.

## Options considered

**Sign-in**

1. **Redirect token flow, own code** (recommended) — no dependency, no change of `script-src`, nothing long-lived stored (the token lives in `sessionStorage`, dies with the tab). A Sync now more than an hour after the last sign-in leaves the app for 1–2 s.
2. **Code + PKCE with a stored refresh token** — no hourly round trip, but a long-lived secret in IndexedDB; ruled out by the T-137 spike: Google refuses the exchange without a client secret.
3. **Google Identity Services library** — a runtime dependency, a new script host in the CSP, popup only (popups are fragile in a home-screen app).

**Conflicts of the same song changed on two devices between syncs**

1. **The newer change wins, per record** — a pure merge with no memory of the last sync, but the older of two edits of one song is dropped silently.
2. **Keep both automatically** (a "conflicted copy", as Dropbox or OneDrive) — nothing is lost, but duplicates appear that must be cleaned by hand.
3. **Ask the user, song by song** (chosen, CEO 2026-12-13: nothing may be overwritten silently) — each device remembers the change time of every record at the last sync (a few bytes each, no copy of the content); only a record changed on both sides is a conflict, the rest syncs without a question. Choices as in the import of M008: Keep both, Keep mine, Keep the cloud's.
4. **Sync in one direction** (replace the cloud or the device) — a recovery tool, not a way to sync; to the inbox, the M008 backup and import cover it today.

**Google project**

1. **Personal** — only the account that created the project signs in, no warnings; but it cannot become External, so the public release needs a new project: a new client id, and the hidden folder belongs to the old project, so every user's cloud copy starts empty again. A throwaway step for an open-source app.
2. **External, in Testing now and published to Production in the same project at the public release** (chosen, CEO 2026-12-13) — in Testing only the listed test users (at most 100; the CEO's own account, maybe friends) sign in, with a warning screen and a new consent about every 7 days; *Publish app* later moves the same project, client id and folders to Production.
3. **External in Production right away** — anyone signs in; the name and logo need brand verification (a homepage and a privacy page, [M213](../../plan/milestones/M213-terms-and-privacy.md), on a verified domain); too early for phase 1.

## Decision

Accepted (options marked *recommended* or *chosen* above; confirmed by the T-137 spike):

- **No backend of ours.** P-0004's rule becomes: *the app has no server of ours; the data leave the device only when the user taps Sync now, and only to the user's own cloud.* Without sync the app works exactly as before.
- **Providers are replaceable:** one sync file and one pure merge owned by the app; a narrow connector contract (sign in, sign out, read the file, write it if unchanged, readable errors); a registry lists the providers. Google Drive (`appDataFolder`, scope `drive.appdata`) is the first and only provider of M104.
- **Sign-in:** the redirect token flow written in our own code, no dependency. The access token and its expiry are kept in `sessionStorage` only, never logged. The client id is public and lives in the code; no client secret exists in the app or the repository.
- **Merge:** a change on one side only reaches the other side without a question; a song or setlist changed on both sides is a conflict the user decides one by one (Keep both, Keep mine, Keep the cloud's); a change beats a delete. Each device remembers the change times of the last sync (the base). A deleted song or setlist leaves a deletion mark that is kept for ever and synced. A new change time is always later than the stored one (at least 1 ms), even when the device's clock is behind; equal times: a deletion mark wins, else a fixed order of the records' content. Sample songs and the sample setlist get a fixed old time (`2000-01-01T00:00:00.000Z`), so untouched samples on a new device never beat real changes.
- **Sync file:** the Setlist file of [P-0010](P-0010-setlist-file.md) (`jsonVersion: 1`, called `fileVersion` before [ADR P-0015](P-0015-data-versions-and-their-names.md)) with two optional fields, `deleted` (the marks) and `syncVersion: 1`. The cloud file is also a valid backup for Import. An app that finds a higher `syncVersion` refuses to write and asks to update the app on that device.
- **Only on registered origins:** prod and `localhost` for development. The registry entry of a connector holds its origins (registration data, like the client id); elsewhere (previews) the Sync section says sync is not available there. No knowledge of environments in the app.
- **CSP:** `connect-src 'self' https://www.googleapis.com` (sign-in is a top-level navigation and needs no CSP entry).
- **Google project:** External, in Testing for phase 1, published to Production in the same project at the public release; owned by the CEO's own Google account, the one in daily use (CEO, 2026-12-13): losing the project would cut every user off from the app's hidden folder, so it belongs to the account least likely to be lost; another owner can be added later. The consent screen shows the app's name and the support e-mail, which is the same contact address as on the About screen, not the owner. Users' songs go to the Drive of whoever signs in. The `workers.dev` address is enough; an own domain matters only for brand verification and can be added to the same project later. Amended (CEO, 2026-12-19, [M214](../../plan/milestones/M214-google-production.md)): the project is published to Production in phase 2 (friends), without brand verification — Google cannot verify a brand on `workers.dev` (on the Public Suffix List) — and the brand can be verified on the own domain later. The app is on the own domain since [M314](../../plan/milestones/M314-own-domain.md), in the same project with the same client id.
- **Client id and secret:** the client id is public and is a constant in the Google connector; no client secret is used or stored. Whoever hosts the app at another address uses their own Google project and client id.

## Consequences

- P-0004 gets a note (with T-138, after this ADR is accepted) that its "no backend, data stay on the device" rule is narrowed by this ADR.
- The database gets version 3 with a store of deletion marks and a store of the last synced change times; existing records need no migration ([P-0009](P-0009-song-storage.md)).
- The specs of the sample songs and the sample setlist change (fixed old time); *Reset data…* also disconnects, forgets the deletion marks and leaves the cloud copy.
- Every new field of `Song` or `Setlist` raises `syncVersion`, or an older app on another device would drop it.
- The T-137 spike (2026-12-14, a throwaway page on a separate address) proved the redirect sign-in and a read and write of `appDataFolder` on an iPhone and an iPad home-screen app, Android (tab and installed app) and Windows (Chrome, Edge): the redirect comes back into the home-screen app, `sessionStorage` and `state` survive, a later sign-in passes with no input in about 1 s. Closing a home-screen app on iOS clears `sessionStorage`, so the first Sync now after a restart passes through the sign-in again. Drive can return an older copy of the file for a few seconds after a write, which the merge must tolerate ([sync.md](../specs/sync.md#merge)).
- Adding OneDrive or Dropbox later: one connector file, its registration and its CSP host.
