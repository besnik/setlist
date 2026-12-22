# M300 — Live room

- **Status:** in-progress — outline (CEO, 2026-12-09), analysis on Cloudflare's free plan and the task plan agreed in chat (CEO, 2026-12-20); the throwaway prototype is built and tried on phones (2026-12-20, *Prototype findings* below); the spec PR [#313](https://github.com/besnik/setlist/pull/313) (spec, ADR, tasks) is merged, so the tasks are approved; stage A started with T-200 (2026-12-21); stage B started with T-212 (2026-12-21); stage C started with T-218 (2026-12-22). **Phase 3** (the Facebook group; [roadmap](../roadmap.md#phases)): it is built when real demand for band features shows there. It needs [M213](M213-terms-and-privacy.md) first (the page *Terms and privacy*) and, like [M104](M104-sync.md), the app's hosting on Cloudflare ([M103](M103-deploy-and-environments.md)) — but no separate domain and no Google sign-in.
- **Spec:** [live-room.md](../../product/specs/live-room.md) (draft).
- **ADR:** [P-0016](../../product/decisions/P-0016-live-room-server.md) — a server of ours for the live room, an exception to two rules of [ADR P-0004](../../product/decisions/P-0004-tech-stack-and-architecture.md) (no backend, all data stays on the device); it records the decisions of the analysis below. Amended in T-201 (CEO, 2026-12-21): the server is tested with Miniflare, the second development dependency.

## Goal

A band shares a setlist and plays it together: the leader creates a temporary room, the others join with a PIN, the leader approves them, they get the setlist, and when the leader (or a member with the right) moves to the next song, the others follow — without accounts. Only bands invited by the CEO can create rooms.

## Outline

Agreed in chat (CEO, 2026-12-09; demand seen on a forum), refined in the analysis (CEO, 2026-12-20):

- **A temporary room, no accounts.** The leader picks a setlist and creates a room. The server gives it a **PIN of 4 digits**, unique among the live rooms. The PIN goes to the band, for example on WhatsApp. The others enter the PIN and a **nickname** in the app (or open a link with the PIN) and wait.
- **A room name** (CEO, 2026-12-20): the leader names the room when creating it; the name of the setlist is filled in and can be changed; short text (about 40 characters, set in the spec), checked by the server. Members see it already while waiting for approval (it confirms the right room), then in the room and with the guest setlist; the leader sees it on the card and with each of their rooms. The field hints that everyone who enters the PIN sees it. Stored only with the live room (the room object and its entry in the Lobby) and deleted with it; the admin API shows it in the list of live rooms (for debugging, like Data Studio), but it never goes into the daily statistics, which outlive the room.
- **The leader approves who joins** (CEO, 2026-12-20): the leader sees the nicknames that ask to join and accepts or rejects each. A guessed PIN therefore gives only a request to join, never the setlist. The PIN is the room's address, not a secret.
- **Who may switch songs:** the leader, and the members the leader gives the right (when approving or later). The leader's device keeps a secret **leader token** that proves it created the room.
- **The setlist in a room does not change** (CEO, 2026-12-20): a room carries one final setlist. To change it, the leader changes it locally and creates a new room. The server keeps only fixed bytes and "the current song is N".
- **What goes to the server:** only the setlist as our JSON (the Setlist file format, [ADR P-0010](../../product/decisions/P-0010-setlist-file.md)), compressed on the way, checked by the server; after that only small messages such as "now playing song 4". No PDFs, no images.
- **The received setlist is a guest setlist** (CEO, 2026-12-09), not an import into the library:
  - It is stored on the device in its own place, outside the library, so it plays offline during the gig; it is not in the song list and not in the backup of [M008](M008-import-export.md).
  - A new room **replaces** the guest setlist, so a band that meets every Friday never collects copies.
  - *Save to my library* is explicit and optional; only then the import of M008 runs, with its conflict question.
- **A Band tab (CEO, 2026-12-13):** a third tab at the bottom, *Band*, next to Songs and Setlists, as the home of the band features, with cards; at first only *Live room*. The card shows the state — the active room or the last guest setlist, with *Play*, *Leave room* and *Save to my library*. No "coming soon" cards. The tab bar rule of the [setlists spec](../../product/specs/setlists.md#navigation-m006) (two tabs) changes to three in this milestone's spec.
- **Lock the room:** the leader can lock the room when everyone is inside, so nobody else can ask to join.
- **Offline first:** the room is a convenience. Once the setlist has arrived it plays without a network. A lost connection never breaks play mode; following resumes when the connection returns.
- **Separate from sync:** sync ([M104](M104-sync.md)) is about one musician's own devices; the room is a shared session of a band. They share only the JSON format and the import.

### Invitation only (CEO, 2026-12-20)

- Creating a room needs a **band access key** (e.g. `K7QF-2MZD-9XPA`), given by the CEO to a band's leader on request (*Request access* in the app, through the existing feedback channel). The leader enters it once; the app keeps it. Members join without a key.
- The server keeps only a **hash** of each key and a label without personal data (e.g. `K-008`). Who a label belongs to is kept by the CEO outside the server (see *Back office*).
- A key can be **revoked**; revoking also closes the key's live rooms.
- A key is always required: no setting opens rooms to everyone (CEO, 2026-12-21, T-204; it would be its own task if ever wanted).
- If abuse appears anyway, the next layers are recorded in the ADR, not built now: **plan B** Cloudflare Turnstile on *Create room* (a third-party script: CSP and privacy text change); **plan C** creating a room only for a leader signed in with Google (reusing the sync sign-in).

### Three different things

| Name | What it is | Who has it | Lifetime |
|---|---|---|---|
| Band access key | permission to create rooms | the band's leader | until the CEO revokes it |
| Room PIN | the address of one room, to join | the whole band | the room's life, then free again |
| Leader token | proof that a device created the room (approve, give rights, end) | the leader's device, kept by the app | the room's life |

### Limits that protect the service (CEO, 2026-12-20)

- **Start strict, loosen only when the statistics show a need** (the Lobby counts refusals by limit). The values are set in each task that adds a limit, in one place in the server's code, and written into the spec.
- Kinds of limits: per room (songs, compressed and uncompressed size — the server stops unpacking at the limit, text of one song, members, waiting requests, nickname, message size and rate); per key (**3 live rooms at once**, rooms created per day); per address (rooms created, PIN tries); a global cap on live rooms and rooms per day, so a flood can never use up the free limits of Cloudflare.
- The server accepts only a valid Setlist file with one setlist, so a room cannot be used to store other files.

### Cleanup

- Every room has an **alarm 24 hours after it was created** (a fixed cap, not "24 hours without activity", which could be extended forever): it deletes all its data, disconnects the members and unregisters from the Lobby. The leader can end a room earlier (*End room*), the CEO can close it.
- The Lobby checks its list every hour and drops rooms past their time, in case a room failed to unregister.
- Daily statistics are written to the Lobby before a room is deleted and stay.

### Back office (CEO, 2026-12-20)

- **Through Claude Code and an admin API**, with Cloudflare's *Data Studio* (a table viewer for Durable Objects in the dashboard) as a read-only fallback. No admin page in the first version; a page behind Cloudflare Access can be added later on the same API.
- The admin API on the same Worker (`/api/admin/room/…`): create a key (shown once), list keys with their use, revoke a key (closes its rooms), list live rooms, close a room, daily statistics for N days. Every call needs an **admin token**, a secret of the Worker set by the CEO, never in the repository; Claude Code gets it as a network secret of its environment and never sees it.
- A skill `live-room-admin` tells every session how to run these operations and show the result; revoking a key or closing a room only after the CEO confirms; a generated key is shown only to the CEO and never written to a file.
- Extension: the skill keeps the CEO's register of bands — a Google Sheet in the CEO's Drive found by its name (label, band, contact person, contact, issued, state, note; not the key itself) — which needs the Google Drive connector in Claude Code (find, create, read) and the Google Sheets connector to write its rows: Drive cannot change a file's content (T-217). The page *Terms and privacy* says that the name and contact of whoever asks for access are kept to manage the key and deleted on request.
- **Server reference for the CEO** (CEO, 2026-12-20): one document, `docs/product/live-room-server.md`, the single place for the server's key workflows (create a room, join and approve, switch songs, lock and end, cleanup, keys), its API (the app's API, the WebSocket messages, the admin API) and the **data model of the Durable Objects** (the Lobby's and a room's tables and columns, what each value means, how to find a room in Data Studio). Written in its own task (T-229) once the server of stage A exists; after that, every server task that changes a table, an address or a message updates it in the same PR. `ARCHITECTURE.md` links to it instead of repeating it; the CEO guide gets a section *Live room* with the link, how to look at the data and the admin operations (T-216).
- How many bands use rooms: the statistics per key (rooms, members, last use). Counting distinct people is not in the first version; users of the whole app are a separate topic ([inbox](../inbox.md), *Usage statistics*).

### Architecture (analysis, CEO 2026-12-20)

- **Everything in Durable Objects, in the Worker `setlist`** (folder `worker/` in this repository): static files keep priority, so the code runs only on `/api/…`; same origin, so the Content-Security-Policy keeps `connect-src 'self'` and there is no CORS. Each preview of a pull request gets its own, separate rooms (Cloudflare isolates Durable Objects per preview).
- **Technology:** plain JavaScript modules on Cloudflare Workers, as the app: no TypeScript, no build, no framework, no runtime dependency; a small own router; Web APIs of the runtime (`Request`/`Response`, `WebSocket`, `DecompressionStream`, `crypto.subtle`). JSON over HTTPS for single operations, WebSocket for real time.
- **Addresses (CEO, 2026-12-20):** everything of the server is under `/api/`, apart from the app's files. **The app's API** `/api/room/…` is what our app calls; it is reachable from the internet but not offered to others, not documented for them and may change, so the server checks every input and trusts no client. **The admin API** `/api/admin/<domain>/…` (today `/api/admin/room/…`) is one area for every present and later domain of the server: one check of one admin token (`ADMIN_TOKEN`) before any domain is reached, one place for its rate limit and logging, and later for Cloudflare Access on an own domain. Scoped tokens (e.g. read only) only if a second admin ever comes.
- **Protocol version:** an installed app may be older than the server (offline first), so the app's API and its WebSocket messages carry a protocol version; the server answers a too old app with "Update the app" instead of failing. No version in the address (`/api/v1/…`): app and server are released together from this repository, rooms live 24 hours, and old installs are handled by the protocol version (GM recommendation, CEO 2026-12-20).
- **One object per room:** WebSockets with hibernation (no `setTimeout`, no `accept()`), the setlist and the state in its own SQLite storage.
- **One Lobby object:** PINs of the live rooms, band keys, per-key and global limits, daily statistics.
- **Why not R2, KV or D1:** the setlist lives and dies with its room and must be readable at once; R2 would add a second cleanup and orphans, KV spreads writes only within ~60 s and cannot take a PIN atomically, and none of them is isolated per preview. Storage sits behind one module of the server, so it can move later: attachments → R2, lasting bands and accounts (phase 4) → D1, long-term charts → Analytics Engine. The ADR records this.
- **Free plan (checked 2026-12-20):** Durable Objects are on the free plan (SQLite storage only): 100,000 requests and 13,000 GB-s a day, 5 GB storage; WebSocket messages count 20:1, ping/pong and outgoing messages are free; Workers 100,000 requests a day, static files free and unlimited. A rehearsal or gig costs roughly 50–150 requests, so about 1,000 rooms a day fit. Above a limit nothing is billed: rooms stop until 00:00 UTC, the app and the guest setlist keep working.
- **Monitoring without code:** the dashboard's Durable Objects metrics (requests, total storage per hour) and Workers Logs (7 days).

## Questions for the analysis

Answered in chat on 2026-12-20 (above): the code (PIN of 4 digits with approval), storage, limits, monitoring, the admin, cost. The ones left after the prototype are the spec's [open questions](../../product/specs/live-room.md#open-questions), each with a recommendation:

- The prototype answers: does the object hibernate with open WebSockets as expected (yes); what a phone does with the connection when the screen turns off (it drops and reconnects when the screen turns on); is the Rate Limiting binding available on the free plan (yes); Data Studio on a real object (works, find a room by its `room_id`). See *Prototype findings*.
- What the room does when the leader's connection drops: may a member with the right keep switching, does the room wait? (The prototype keeps the room running; recommended in *Prototype findings*.)
- The Band tab: also a shortcut *Start live room* on the Setlist screen (the GM recommends both ways)? What the tab shows without a network.
- How the server is tested: likely a new development dependency for testing Workers (CEO decision, in the ADR after the prototype).
- For a setlist saved from a room, should the import's default be *Replace mine*?

## Prototype findings (GM, 2026-12-20)

A throwaway Worker `room-prototype` on the CEO's account (workers.dev, not in the repository; deleted after the spec PR): the Lobby (PINs, band keys, limits, statistics, hourly check), a room object, the admin API and a test page. A script ran the whole flow against it, locally (`wrangler dev`) and on Cloudflare.

- **Hibernation works as expected.** With one WebSocket open and 80 s of silence, the room object was rebuilt for the next message (its constructor ran again) while the socket stayed open. A heartbeat `{"type":"ping"}` is answered by `setWebSocketAutoResponse` without waking the object (and is free). Consequence: everything a room needs lives in its storage or in the socket's attachment, never only in memory; the constructor runs on every wake, so it must stay cheap.
- **The Rate Limiting binding works on the free plan** (`ratelimits` in the configuration, counted per address): 5 rooms a minute per address refused the sixth. It is approximate and per location, so it is a first layer; the per-key and global counts in the Lobby are the exact ones.
- **Unpacking with a limit works:** a gzip bomb (48 KB that unpacks to 50 MB) is refused with 413 once 2 MB are unpacked; the Worker reads the stream in pieces and stops.
- **The server is small:** the router, the Lobby, the room and the admin API are about 500 lines of plain JavaScript without a build (test page aside).
- **A socket that closes is still listed** by `getWebSockets()` while its close handler runs: presence (who is online) must leave it out explicitly.
- **When the leader's connection drops,** the prototype keeps the room running: a member with the right keeps switching, members see the leader offline, and the leader comes back with the leader token at the current song. Recommendation for the spec: keep this behavior (the room does not wait).
- **A member who reconnects** comes back without a new approval: on the first join the server gives the member an id and a secret, kept by the app for the room's life; a waiting request disappears when its socket closes.
- **Screen off on a phone (CEO's test, 2026-12-20, web and phone):** with the screen off the phone drops the connection after a while (the leader and the others see the member offline); when the screen turns on the member is back online at once and shows the right song. The app therefore reconnects when the page becomes visible again (checking an open socket with a ping) and takes the current song from the server; nothing is lost while the screen is off.
- **Managing the room is a must** (CEO, 2026-12-20): approving and rejecting, giving and taking the right to switch (when approving or later), locking and ending — all as in the prototype.
- **Two jobs in the UI** (CEO, 2026-12-20): switching songs (the room's control) is one thing, showing the chords of the song being played is another. The screens of stages C are designed for both, with a clickable prototype first (T-222, T-223, T-224).
- **Data Studio works as a read-only view (CEO, 2026-12-20).** The Lobby is opened by its name (`lobby`); a room has no name, so it is found by its `room_id` from the Lobby's table `rooms` (PIN → `room_id`) and opened by **ID**. Pitfalls for the skill `live-room-admin` and the CEO guide: a `room_id` entered as a *name* creates a new, empty object (it then shows in the list as a second instance with that name); ended rooms stay in the list for a while as empty objects (their data are deleted, as intended). Data Studio can also write: only for reading.

## Depends on

- [M103](M103-deploy-and-environments.md): the app's own address and hosting on Cloudflare.
- [M213](M213-terms-and-privacy.md): the page *Terms and privacy* comes first. It has no way to report content (CEO, 2026-12-19: the app holds none); rooms are invitation only and private to an approved band, and they live 24 hours.

## Before the tasks

1. **Throwaway prototype** (not in the repository): a Worker `room-prototype` on the CEO's account with a room object, the Lobby with PINs, keys and statistics, and a test page; answers the prototype questions above. Deleted afterwards.
2. **Spec PR:** spec `live-room.md`, the ADR, these tasks updated; merging it approves the spec and the tasks.

## Tasks

Proposed (CEO, 2026-12-20: small steps, stages in this order). Limits are conservative: the spec's values are starting proposals, each confirmed with the CEO in the task that implements it (e.g. PIN tries at most 5 a minute). Every UI extension or change gets a clickable prototype with several variants first (CEO, 2026-12-20: the UI is key). Stage A is tried with a script, without the app; stage B gives the CEO control before anyone sees rooms in the app.

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| | **Stage A — server** | | | | |
| T-200 | Server skeleton: folder `worker/`, the Worker `setlist` gets code while static files keep priority, the router for `/api/` with `/api/room/health`, the protocol version, Workers Logs; checked on a preview that the app still works | hard — new component, changes the deployment | [Notes](../../product/specs/live-room.md#notes-for-design--engineering) | done | [#314](https://github.com/besnik/setlist/pull/314) |
| T-201 | Tooling to run and unit-test the server locally (Durable Objects included): Miniflare under `node --test`, `npm run server` | hard — a new development dependency (CEO decision, 2026-12-21) | [Open questions](../../product/specs/live-room.md#open-questions) | done | [#316](https://github.com/besnik/setlist/pull/316) |
| T-202 | Limits in one place in the server, one format of errors | standard | [Limits](../../product/specs/live-room.md#limits-m300-planned), [Messages](../../product/specs/live-room.md#messages-m300-planned) | done | [#317](https://github.com/besnik/setlist/pull/317) |
| T-203 | Lobby: give and free a unique PIN of 4 digits | hard — new module | [Start a room](../../product/specs/live-room.md#start-a-room-m300-planned) | done | [#319](https://github.com/besnik/setlist/pull/319) |
| T-204 | Band keys in the Lobby: check the key's hash on *create*, 3 live rooms and a daily limit per key (UTC day), global cap, daily counts kept 800 days (the table of T-211's statistics); no setting *key required* (CEO, 2026-12-21: a key is always required) | hard — security | [Band access key](../../product/specs/live-room.md#band-access-key-m300-planned), [Limits](../../product/specs/live-room.md#limits-m300-planned) | done | [#320](https://github.com/besnik/setlist/pull/320) |
| T-205 | Create a room: upload of the setlist (unpack up to the limit, check the format and limits), leader token; limits 50 songs, 128 KB / 512 KB (CEO, 2026-12-21) | hard — security, user input | [Start a room](../../product/specs/live-room.md#start-a-room-m300-planned) | done | [#321](https://github.com/besnik/setlist/pull/321) |
| T-206 | Lifetime: alarm after 24 hours, delete and unregister from the Lobby, the Lobby's hourly check (only while any room is live) | standard | [Lifetime](../../product/specs/live-room.md#lifetime-m300-planned) | done | [#322](https://github.com/besnik/setlist/pull/322) |
| T-207 | WebSocket: request to join with a nickname (unique in the room, not "Leader"), waiting, approve or reject by the leader, hibernation; tokens in a header or the first message, never in the address | hard — core of the protocol | [Join a room](../../product/specs/live-room.md#join-a-room-m300-planned), [Letting people in](../../product/specs/live-room.md#letting-people-in-m300-planned) | done | [#323](https://github.com/besnik/setlist/pull/323) |
| T-208 | Deliver the setlist to approved members, the current song, switching songs, give and take the right to switch | standard | [Switching songs](../../product/specs/live-room.md#switching-songs-m300-planned) | done | [#325](https://github.com/besnik/setlist/pull/325) |
| T-209 | Lock the room, end it by the leader, a member leaves or is removed by the leader (the server side of *Remove* of *Letting people in*) | standard | [Lock, end, leave](../../product/specs/live-room.md#lock-end-leave-m300-planned) | done | [#326](https://github.com/besnik/setlist/pull/326) |
| T-210 | Protection against abuse: tries per address (create, wrong keys, PINs of no room; in the Lobby's memory only), size and rate of messages, max members, waiting requests and connections of a room; no limit of requests per address (one Wi-Fi of a band) (CEO, 2026-12-21) | hard — security | [Limits](../../product/specs/live-room.md#limits-m300-planned) | done | [#327](https://github.com/besnik/setlist/pull/327) |
| T-211 | Daily statistics in the Lobby, refusals by limit included: new columns of its table `daily_stats` (T-204); a room's counts on the day it was created, refusals without a key under the label `-` (CEO, 2026-12-21) | standard | [Privacy](../../product/specs/live-room.md#privacy-m300-planned) | done | [#328](https://github.com/besnik/setlist/pull/328) |
| T-229 | Server reference `docs/product/live-room-server.md`: key workflows, the app's API and WebSocket messages, the admin API, the data model of the Lobby and a room (tables, columns, meaning, how to find a room in Data Studio); linked from `ARCHITECTURE.md`; later server tasks keep it true (a unit test checks it names every error code, limit, message type and column) | standard | [Back office](../../product/specs/live-room.md#back-office-m300-planned) | done | [#329](https://github.com/besnik/setlist/pull/329) |
| | **Stage B — back office** | | | | |
| T-212 | Admin area `/api/admin/`: one check of the admin token for every domain, its rate limit (20 calls a minute per address, CEO 2026-12-21) and logging | hard — security | [Back office](../../product/specs/live-room.md#back-office-m300-planned) | done | [#330](https://github.com/besnik/setlist/pull/330) |
| T-213 | Keys: create, list with use, revoke (closes the key's live rooms) | standard | [Back office](../../product/specs/live-room.md#back-office-m300-planned) | done | [#331](https://github.com/besnik/setlist/pull/331) |
| T-214 | Live rooms: list (PIN, room name, key, times), close a room | standard | [Back office](../../product/specs/live-room.md#back-office-m300-planned) | done | [#332](https://github.com/besnik/setlist/pull/332) |
| T-215 | Statistics for N days | standard | [Back office](../../product/specs/live-room.md#back-office-m300-planned) | done | [#333](https://github.com/besnik/setlist/pull/333) |
| T-216 | Skill `live-room-admin`, the CEO guide (section *Live room*: link to the server reference, Data Studio, admin operations), setting the admin token in Cloudflare and in Claude Code | standard | [Back office](../../product/specs/live-room.md#back-office-m300-planned) | done | [#334](https://github.com/besnik/setlist/pull/334) |
| T-217 | The skill keeps the CEO's register of bands in a Google Sheet (needs the Google Drive connector, and Google Sheets to write rows: a CEO action) | standard | [Privacy](../../product/specs/live-room.md#privacy-m300-planned) | done | [#335](https://github.com/besnik/setlist/pull/335) |
| | **Stage C — app** | | | | |
| T-218 | Band tab: a third tab, the card *Live room* (empty, offline) — the tab hidden until rooms work in the app (CEO, 2026-12-22) | hard — changes the navigation | [Band tab](../../product/specs/live-room.md#band-tab-m300-planned) | done | [#337](https://github.com/besnik/setlist/pull/337) |
| T-219 | Client module of the room: connection, reconnect, compression | hard — new module | [Following in play mode](../../product/specs/live-room.md#following-in-play-mode-m300-planned) | done | [#338](https://github.com/besnik/setlist/pull/338) |
| T-220 | Band access key and the section *Live room* in Settings: the key (enter, keep, masked with *Remove*, *Request access* through the feedback channel) and the optional nickname that fills in Join — prototype first (2–3 variants), also what the Live room card shows without a key | hard — new screens and settings, open design choice | [Band access key](../../product/specs/live-room.md#band-access-key-m300-planned), [Live room in Settings](../../product/specs/live-room.md#live-room-in-settings-m300-planned) | done | [#339](https://github.com/besnik/setlist/pull/339) |
| T-221 | Guest setlist: its own place outside the library (a new store, dbVersion 5), replaced by a new room, plays offline in play mode (`#/play/guest/…`, its place), *Remove* with a question, *Reset data…* forgets it (leaving the rooms comes with T-222 and T-223, which store them) | hard — storage schema | [Guest setlist](../../product/specs/live-room.md#guest-setlist-m300-planned) | done | [#341](https://github.com/besnik/setlist/pull/341) |
| T-222 | Leader: create a room (from the card and from a setlist, after `askBandKey` of T-220; a refused key opens the question again with "Invalid key."), show the PIN, approve, give the right to switch; the live room's lines in *Terms and privacy* (the first task that sends a setlist); *Reset data…* forgets the leader tokens and snapshots this task stores and leaves those rooms — prototype first (2–3 variants) | hard — new screens | [Start a room](../../product/specs/live-room.md#start-a-room-m300-planned), [Letting people in](../../product/specs/live-room.md#letting-people-in-m300-planned), [Privacy](../../product/specs/live-room.md#privacy-m300-planned) | done | [#342](https://github.com/besnik/setlist/pull/342) |
| T-223 | Member: join with PIN and nickname (Settings accept "Leader", which the room refuses), wait for approval, receive the setlist (`saveGuestSetlist` of T-221, once per room: it forgets the place); *Reset data…* forgets the member's token this task stores and leaves the room; show the Band tab and the Live room section of Settings everywhere (`BAND_TAB_SHOWN`), as T-222 is done by then, and only then the user guide may name it — prototype first (2–3 variants); the room name limit (`domain/room-name.js`, shared by server and app since T-222) checked also in the guest setlist (QA of T-221); with the prototype decide two points left from T-221 (CEO, 2026-12-22): *Join a room* as an outline button while the card shows a guest setlist (two filled buttons today), and naming the guest setlist in the *Reset data?* question | hard — new screens | [Join a room](../../product/specs/live-room.md#join-a-room-m300-planned) | proposed | |
| T-224 | Follow in play mode: switch with the leader, detach and follow again, resume after a lost connection; *Play* for the leader on the Band card and the leader's room screen (`#/play/room/<PIN>/<song id>`, the stored snapshot); how requests to join show during play without covering the chords (CEO, 2026-12-22, T-222); the room's controls (switching, who is in, the right to switch) kept apart from the chords of the current song — prototype first (2–3 variants) | hard — changes play mode | [Following in play mode](../../product/specs/live-room.md#following-in-play-mode-m300-planned) | proposed | |
| T-225 | Leader: lock, end (their place: a More menu on the leader's room screen, T-222); member: leave the room — prototype first (2–3 variants) | hard — new screens and questions | [Lock, end, leave](../../product/specs/live-room.md#lock-end-leave-m300-planned) | proposed | |
| T-226 | Save the guest setlist to my library (import of M008), next to *Play* and *Remove* of T-221 — prototype first (2–3 variants) | standard — the import exists; the prototype decides only the place on the card | [Save to my library](../../product/specs/live-room.md#save-to-my-library-m300-planned) | proposed | |
| T-227 | Link to join (an address with the PIN) — prototype first (2–3 variants) | standard | [Link to join](../../product/specs/live-room.md#link-to-join-m300-planned) | proposed | |
| | **Stage D — documents** | | | | |
| T-228 | User guide chapter *Live room* (the Band tab, start and join, following, the guest setlist); *Terms and privacy* checked against the finished feature (its lines came with T-222) | standard | [user-guide.md](../../product/specs/user-guide.md) | proposed | |
