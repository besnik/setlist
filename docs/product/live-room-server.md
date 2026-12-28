# The live room server — reference

- **For:** the CEO (operating the server, reading its data) and anyone who changes the server's code.
- **Covers:** the server of the live room as built — stage A of [M300](../plan/milestones/M300-live-room.md) (T-200–T-211), the admin area (T-212), its keys (T-213), live rooms (T-214) and statistics (T-215).
- **Source of truth:** what the server should do is in the spec [live-room.md](specs/live-room.md); why it is built this way is in [ADR P-0016](decisions/P-0016-live-room-server.md); the rules of its code are in [ARCHITECTURE.md](../../ARCHITECTURE.md#the-server). This page says **how it works**: its workflows, its addresses, its messages and its tables. Where this page and the code disagree, the code is right and this page is fixed.
- **Kept true:** every task that changes an address, a message, an error code, a limit or a table of the server updates this page in the same pull request. A unit test (`tests/worker/unit/server-reference.test.js`) fails when an error code, a limit, a message type or a table column of the code is missing here.

## Parts at a glance

The server is the code of the Cloudflare Worker `setlist`, the same Worker that serves the app (`wrangler.jsonc`, folder `worker/`). Static files keep priority: the code runs only for an address that is no file of the app, and for `sw.js`, to count the openings of the app ([usage-statistics.md](specs/usage-statistics.md)), which is no part of the live room.

| Part | What it is | How many | Where it keeps data |
|---|---|---|---|
| **Worker** | The router of `/api/` (`router.js`): checks the protocol version, the band access key's form, reads and checks the upload, hashes secrets, then calls the Lobby and a room | one Worker; a new instance per call | nothing |
| **Lobby** | Durable Object `Lobby` (`lobby.js`): the band access keys, the PIN of every live room, the limits per key and of the whole service, the tries of each address, the daily statistics, the hourly check | exactly **one**, named `lobby` | its own SQLite: tables `keys`, `rooms`, `daily_stats`; the tries of each address in memory only |
| **Room** | Durable Object `Room` (`room.js`): one live room — its setlist, the leader token's hash, the current song, the lock, its members and all its WebSockets | **one per live room**, a new unique id each, deleted when the room ends | its own SQLite: tables `room`, `members`; each socket's role in the socket's attachment |

```
app ──HTTPS──▶ Worker ──RPC──▶ Lobby (one, "lobby")
     ──WSS───▶ Worker ──fetch─▶ Room (one per room) ──RPC──▶ Lobby (when it ends)
```

The Worker talks to the Durable Objects over RPC (methods of the class), except a room's WebSocket, which only `fetch` can carry. A preview of a pull request has its own Lobby and rooms, never those of production.

## Key workflows

### Create a room

The leader's app calls `POST /api/room/create` with the band access key and the setlist (see [the app's API](#the-apps-api)). Cheapest check first; nothing is kept until all passed:

1. **The key's form** (Worker, `band-key.js`): no key or no key's form → `key-invalid`, without asking the Lobby. The Worker hashes the key (SHA-256): the key itself never reaches the Lobby.
2. **The address and the key** (Lobby, `checkCreate`): an address that used up its tries → `too-many-tries`; then the try is counted; a key the Lobby does not know or that is revoked → `key-invalid` (and counted as a wrong key of the address); a key past its last day → `key-expired` (counted in the statistics under its label, not as a wrong key). All before the body is read.
3. **The upload** (Worker, `upload.js`, `room-file.js`): the body at most 128 KB, unpacked at most 512 KB, then the app's own import check of the Setlist file plus the room's rules: exactly one setlist, 1–50 songs, all its songs and no other, no damaged record. Too big → `too-big` (counted in the statistics); anything else wrong → `bad-request`.
4. **The limits and the PIN** (Lobby, `openRoom`, in one step): the key again, then the caps of the whole service (`busy`), the key's live rooms (`key-rooms-limit`), the key's rooms of today (`key-daily-limit`); then a random free PIN. The Lobby writes the row of `rooms`, counts `rooms_created` and starts its hourly check if it is not set.
5. **The room opens** (Room, `open`): it keeps the setlist (written again from the checked records, gzip), the leader token's hash, the PIN, the name, the key's label, the times, and sets its alarm at `ends_at`. If this fails, the Worker frees the PIN again.
6. **The answer** `201`: the PIN, the room name, when it ends and the **leader token — given once**; the server keeps only its hash.

### The leader connects

The leader's app opens the room's WebSocket (`GET /api/room/socket?v=1&pin=<PIN>`) and sends `lead` with the leader token as its first message. The room answers `room` (PIN, name, end, current song, lock) and `people`. A token the room does not know → `room-not-found` (as for a PIN of no room). The leader can connect from more than one device; each gets the same messages.

### Join and approve

1. A member's app opens the room's WebSocket with the PIN. The Worker asks the Lobby for the live room with that PIN (`findRoom`): a PIN of no live room → `room-not-found`, and counted as a wrong PIN of the address (past 5 a minute → `too-many-tries`). A PIN of a live room is never counted, so a band on one Wi-Fi joins freely.
2. The room accepts the socket. At most 10 sockets may be open that have not said who they are; one more refuses the oldest of them (`room-full`). Its first message is `join` with a nickname.
3. An older waiting request with the same `device` id is dropped first: the device asks again after its connection died, which the room may not know yet. Then the room checks, in this order: the room is locked → `room-locked`; 12 members or 10 waiting requests → `room-full`; the nickname 1–24 characters, at least one of them visible (`bad-request`), not a word for the leader in an offered language (`RESERVED_NICKNAMES` of `app/src/domain/nickname.js`) and not used by a member or another request, letter case and invisible characters ignored (`nickname-taken`).
4. The device gets `waiting` with the room name; the leader's `people` lists the request. **The request lives only in the socket**: when the socket closes, the request is gone.
5. The leader sends `approve` (with or without the right to switch) or `reject`.
   - `approve`: the room keeps the member (table `members`), counts `members_joined`, and the device gets `welcome` with its **member id and secret — given once**, then the setlist as one binary message. Everyone in gets `people`. In a full room the request is sent away with `room-full` and the leader gets the same error.
   - `reject`: the device gets the error `rejected` and its socket closes.

### A member comes back

After a lost connection the member's app opens the socket again and sends `rejoin` with its member id and secret — no new approval. It gets `welcome` without the secret and **no setlist** (it asks with `setlist` only if it lost it). An id or secret the room does not know (the member left or was removed, or it belongs to an older room that had the same PIN) → `room-not-found`.

### Switch songs and the right to switch

- The room has one **current song**: a position in its fixed setlist from 0, at first 0.
- The leader, or a member with the right, sends `switch` with the position. The room keeps it (and counts `songs_switched`) and everyone in — the leader and the members, not the waiting — gets `song`, the sender too. A member without the right gets `not-allowed`; a position outside the setlist gets `bad-request`. The room never waits for the leader: a member with the right switches while the leader is offline.
- The leader gives or takes the right with `can-switch`: the member's devices get `right`, the leader's `people` shows it.

### Lock, remove, leave

- **Lock:** the leader sends `lock` with `locked: true` (and `false` to open again). While locked, a `join` is refused `room-locked` and every waiting request is sent away with the same error; members and the leader come back as usual. The leader's devices get `locked`.
- **Remove:** the leader sends `remove` with a member id. The member's row is deleted, so its id and secret no longer let it back and its nickname is free; its open sockets get the error `removed` and close. Everyone in gets `people`.
- **Leave:** a member sends `leave`. The same as *Remove*, but its sockets close with 1000 and the reason `left`.

### End of a room

A room ends in one of these ways, all by the room's `end()`:

- **its time:** the room's alarm at `ends_at`, 24 hours after it was created, however active it is;
- **the leader's `end`** (*End room*);
- **its key is revoked** (T-213): the Lobby drops the key's entries in `rooms` at once, so their PINs find no room, and the admin area calls `end()` of each;
- **the admin closes it** (T-214): the admin area calls `end()` of the room.

`end()` closes every socket (1000, reason `room-ended`), calls the Lobby's `endRoom` once — it frees the PIN and adds the room's counts to the statistics of the day the room was created — and then deletes **all** the room's storage (setlist, name, token hash, members, counts, alarm). If the Lobby cannot be reached, the room is deleted all the same.

### The Lobby's hourly check

If a room failed to unregister, its row in `rooms` would stay. A room past its `ends_at` no longer counts anywhere and its PIN is free again, even before its row is gone. While any room is live, the Lobby's alarm runs every 60 minutes and deletes the rows past their `ends_at` (`checkRooms`); with no live room it sets no alarm, so an idle service costs no calls. Workers Logs shows a line when the check dropped a room.

### Limits per address

The Lobby counts, per caller's address (Cloudflare's `CF-Connecting-IP`; IPv6 by its first 64 bits), in its **memory only** — no table ever holds an address:

| What | Limit | Window | Answer past it |
|---|---|---|---|
| tries to create a room | 5 | 1 minute | `too-many-tries` |
| keys not valid or revoked | 10 | 1 hour | `too-many-tries` (to create) |
| PINs of no live room | 5 | 1 minute | `too-many-tries` (to connect) |

Joining a live room is never counted per address: the phones of a band on one club Wi-Fi share one address. When the Lobby is idle for a while, Cloudflare takes it out of memory and the counts start from zero.

### Daily statistics

Counts only, per UTC day and key label, never a room name, nickname, setlist or address (table [`daily_stats`](#lobby--table-daily_stats)). The Lobby counts what it sees at once (rooms created, its own refusals, an upload too big). A room counts its own (members let in, songs switched, refused as full, closed for a flood) in its row and reports them once, when it ends, to the day **it was created**. Refusals before any key is known go under the label `-` and are written at most once a minute, so a flood cannot use up Cloudflare's free writes. `rooms_created` minus `rooms_ended` of a past day shows rooms that ended without reporting.

## The app's API

All addresses are on the app's own origin (e.g. `https://playsetlist.halitestudios.dev`). Every answer is JSON, never cached. Every error is `{ "error": { "code": "…" } }` with the status of its code ([Error codes](#error-codes)); an unexpected error is logged and answered 500 `unavailable`. Any other address under `/api/` is 404 `not-found`; a wrong method is 405 `method`.

**Protocol version:** today `1` (`PROTOCOL` in `app/src/domain/room-protocol.js`, `MIN_PROTOCOL` in `router.js`). Every call except the health check sends it: in the header `x-protocol`, or for the WebSocket as `v` in its address (a browser cannot set a header on a WebSocket). Missing, not a whole number or older than `MIN_PROTOCOL` → 426 `update` (the app asks for an update); newer than `PROTOCOL` → 400 `unavailable`. `PROTOCOL` is raised when the API or the messages change.

### `GET /api/room/health`

Whether the server runs and which protocol it speaks; needs no protocol header (for scripts and people). Also `HEAD`.

```json
200 { "status": "ok", "protocol": 1, "minProtocol": 1 }
```

### `POST /api/room/create`

Creates a room ([workflow](#create-a-room)).

- **Headers:** `x-protocol: 1`; `x-band-key: <key>` — in any letter case, with or without dashes and spaces (`K7QF-2MZD-9XPA`). The header's name holds `key`, so Workers Logs redacts its value.
- **Body:** gzip of the JSON `{ "name": <room name, 1–40 characters>, "file": <Setlist file with exactly one setlist and its songs> }`.
- **Answer:**

```json
201 { "pin": "4821", "name": "Friday at the Anchor", "endsAt": "2026-12-22T19:30:00.000Z", "leaderToken": "<43 characters>" }
```

- **Errors:** `key-invalid`, `key-expired`, `too-many-tries`, `too-big`, `bad-request`, `busy`, `key-rooms-limit`, `key-daily-limit`, `update`, `method`.

### `GET /api/room/socket?v=1&pin=<PIN>`

The WebSocket of a room, with the upgrade `Upgrade: websocket`, for the leader, a member coming back and whoever asks to join. The PIN is in the address: it is the room's address, not a secret. **Tokens and secrets never go in the address**, only in the socket's first message. A browser cannot read the answer of a refused upgrade, so a refusal is a socket too: it gets one `error` message and closes ([close codes](#close-codes)). Refusals before the room: `update`, `unavailable`, `room-not-found`, `too-many-tries`; by the room: `room-not-found` (it ended), `room-full` (the oldest of more than 10 sockets that have not said who they are). Without the upgrade header → 400 `bad-request`; from a page of another origin (the header `Origin`) → 403 `not-allowed`, before anything is looked up or counted.

## WebSocket messages

Every text message is a JSON object with a `type`; at most 1,024 bytes (UTF-8) and 20 messages per 10 seconds per socket, or the socket is closed (`too-big`, `too-many-tries`). A wrong message from a socket that is in gets the error `bad-request` and the socket stays open; a wrong **first** message closes it.

**What the app and the server share** (the protocol version, the names of the headers, the heartbeat, the close code 4000) has one home, `app/src/domain/room-protocol.js`; the server imports it. The app checks every message there: a new message or field of the server is added to its table `MESSAGES`, or the app ignores the message.

**Heartbeat:** the app sends exactly `{"type":"ping"}` (every 20 s, T-219); Cloudflare answers `{"type":"pong"}` itself, without waking the room, so it costs nothing.

### From the app to the room

| `type` | Who | Fields | What it does |
|---|---|---|---|
| `join` | a new socket, first message | `nickname`, `device` (optional: a random UUID of this request to join) | asks to join ([workflow](#join-and-approve)) |
| `rejoin` | a new socket, first message | `memberId`, `secret` | a member comes back |
| `lead` | a new socket, first message | `token` (the leader token) | the leader connects |
| `approve` | leader | `requestId`, `canSwitch` (optional, `false`) | lets a waiting device in |
| `reject` | leader | `requestId` | does not let it in |
| `can-switch` | leader | `memberId`, `canSwitch` | gives or takes the right to switch |
| `remove` | leader | `memberId` | removes a member from the room |
| `lock` | leader | `locked` (`true` / `false`) | locks or opens the room |
| `end` | leader | — | ends the room for everybody |
| `switch` | leader, member with the right | `song` (position from 0) | moves the room to a song |
| `setlist` | leader, member | — | asks for the setlist again |
| `leave` | member | — | leaves the room |
| `ping` | anyone | — | heartbeat (above) |

### From the room to the app

| `type` | To | Fields | When |
|---|---|---|---|
| `waiting` | the waiting device | `name` (room name) | after a `join` was accepted |
| `room` | leader | `pin`, `name`, `endsAt` (ISO), `song`, `locked` | after `lead` |
| `welcome` | member | `memberId`, `secret` (**only the first time**), `nickname`, `name`, `canSwitch`, `song` | after `approve`, and after `rejoin` without the secret |
| *(binary)* | member, or who asked | the room's Setlist file as gzip bytes | after the first `welcome`, and on `setlist` |
| `people` | leader | `leaderOnline`, `waiting` (`[{ id, nickname }]`, in order of asking), `members` (`[{ id, nickname, online, canSwitch }]`) | whenever who is in changes |
| `people` | member | `leaderOnline`, `members` (`[{ nickname, online }]`) | the same |
| `song` | leader and members | `song` | after a `switch`, the sender too |
| `right` | the member's devices | `canSwitch` | after `can-switch` |
| `locked` | leader | `locked` | after `lock` |
| `pong` | the sender | — | the heartbeat's answer |
| `error` | the socket | `code` ([Error codes](#error-codes)) | a refusal, or a wrong message |

### Close codes

| Code | Reason | Meaning |
|---|---|---|
| 4000 | an error code, e.g. `room-full`, `rejected`, `removed`, `room-locked`, `too-big` | the server refused the socket or sent it away; an `error` message with the same code came first |
| 1000 | `left` | the member left (`leave`) |
| 1000 | `replaced` | the person has more than 3 open sockets and this was the oldest; the app tries again after 15 seconds |
| 1000 | `room-ended` | the room ended (its time, the leader, the admin) |
| 1000 | — | the room answers a close the app started |

## Error codes

One table in the code (`ERRORS` of `limits.js`); the app maps each code to its own line (spec, *Messages*); the server never sends text.

| Code | HTTP | When |
|---|---|---|
| `room-not-found` | 404 | no live room with the PIN; a leader token or member secret the room does not know |
| `room-locked` | 409 | `join` while the room is locked; waiting requests when it locks |
| `room-full` | 409 | 12 members, 10 waiting requests or more than 10 sockets that have not said who they are |
| `rejected` | 403 | the leader did not let the device in |
| `removed` | 403 | the leader removed the member |
| `nickname-taken` | 409 | a member or a request has the nickname, or it is a word for the leader (`RESERVED_NICKNAMES`) |
| `key-invalid` | 403 | the band access key is missing, not valid or revoked |
| `key-expired` | 403 | the band access key is the right one, but past its last day |
| `key-rooms-limit` | 429 | the key already leads 3 live rooms |
| `key-daily-limit` | 429 | the key created 10 rooms today (UTC) |
| `too-big` | 413 | the setlist (songs or bytes) or a WebSocket message |
| `too-many-tries` | 429 | the limits per address; a flood of messages of one socket |
| `busy` | 503 | the caps of the whole service (200 live rooms, 1,000 rooms a day) |
| `update` | 426 | the app is too old for the server |
| `unavailable` | 500 | anything unexpected (400 for an app newer than the server) |
| `bad-request` | 400 | input that is not what the API takes |
| `not-allowed` | 403 | a member without the right tried to switch; a page of another origin opened the socket |
| `not-found` | 404 | no such address |
| `unauthorized` | 401 | a call of the admin area without the admin token; the app never gets it |
| `method` | 405 | a wrong HTTP method |

## Limits

All in `LIMITS` of `limits.js`, the one place of them. Conservative starting values (CEO, 2026-12-20), loosened only when the statistics show a need.

| Name | Value | Unit, scope |
|---|---|---|
| `songsPerSetlist` | 50 | songs in a room's setlist |
| `uploadCompressedBytes` | 131072 | bytes (128 KB) of the gzip body of *Create room* |
| `uploadUnpackedBytes` | 524288 | bytes (512 KB) unpacked |
| `roomNameLength` | 40 | characters; shared with the app (`app/src/domain/room-name.js`) |
| `nicknameLength` | 24 | characters |
| `membersPerRoom` | 12 | members of one room |
| `waitingRequestsPerRoom` | 10 | waiting requests of one room |
| `silentSocketsPerRoom` | 10 | open WebSockets of one room that have not said who they are; one more refuses the oldest of them |
| `socketsPerPerson` | 3 | open WebSockets of the leader and of each member; one more closes the person's oldest (`replaced`) |
| `messageBytes` | 1024 | bytes of one WebSocket message |
| `messagesPerMember` | 20 | messages of one socket per window |
| `messagesWindowSeconds` | 10 | seconds |
| `liveRoomsPerKey` | 3 | live rooms of one key at once |
| `roomsPerKeyPerDay` | 10 | rooms of one key per UTC day |
| `keyMonths` | 3 | months a new key is valid when the admin does not say |
| `roomsPerAddressPerMinute` | 5 | tries to create a room, per address |
| `pinTriesPerAddressPerMinute` | 5 | PINs of no live room, per address |
| `failedKeyChecksPerAddressPerHour` | 10 | keys not valid or revoked, per address |
| `liveRoomsTotal` | 200 | live rooms of the whole service |
| `roomsPerDayTotal` | 1000 | rooms of the whole service per UTC day |
| `roomLifetimeHours` | 24 | hours a room lives, a fixed cap |
| `lobbyCheckMinutes` | 60 | minutes between the Lobby's checks |
| `statsDays` | 800 | days the daily statistics are kept |
| `adminCallsPerAddressPerMinute` | 20 | calls of the admin area per address, before the token is checked (the binding `ADMIN_LIMIT` of `wrangler.jsonc`, the same value) |

## The admin API

For the CEO, through Claude Code (skill [`live-room-admin`](../../.claude/skills/live-room-admin/SKILL.md)), never for the app. One area for every domain of the server: `/api/admin/<domain>/…` (`admin.js`). Every call passes, in this order, before any domain is reached:

1. **The rate limit of its address:** 20 calls a minute, wrong tokens included (Cloudflare's Rate Limiting binding `ADMIN_LIMIT` of `wrangler.jsonc`, the value of `adminCallsPerAddressPerMinute`; approximate and per Cloudflare location). Past it → 429 `too-many-tries`. A preview has the same limit, counted apart.
2. **The admin token:** the header `Authorization: Bearer <token>`, compared with the Worker's secret `ADMIN_TOKEN` by their SHA-256 hashes in constant time. No token, a wrong one or another scheme → 401 `unauthorized` (with `WWW-Authenticate: Bearer`), for every address of the area, so a caller without the token learns not even which domains exist. **The area is closed** while the secret is not set or shorter than 32 characters: every call is 401, and the Worker logs a warning. The CEO sets the secret in Cloudflare and in Claude Code ([Setting the admin token](#setting-the-admin-token)); it is never in the repository, and Claude Code gets it as a network secret of its environment and never sees it.
3. **The domain:** the first part of the path after `/api/admin/`. An unknown domain → 404 `not-found` (only behind the token).

Every call of the area is logged as one line `{ "admin": { "method", "path", "status" } }` — the audit of the admin's operations ([Logs](#logs)); the token and the address are never in it.

If the Worker's binding `ADMIN_LIMIT` is missing (a wrong configuration), the area is closed: 500 `unavailable`, and an error in the log.

### Setting the admin token

One value in two places, both entered by the CEO, never in chat. A leaked or lost token is replaced the same way: the old one stops working as soon as the Worker has the new one.

1. **Make it:** a password manager's generator, 48 letters and digits, no spaces or other characters (the server needs at least 32 characters). Keep it in the password manager.
2. **Cloudflare:** dashboard → **Workers & Pages** → `setlist` → **Settings** → **Variables and Secrets** → **Add** → type **Secret**, name `ADMIN_TOKEN`, the value → **Deploy**. Later releases from `main` keep it.
3. **Claude Code:** the settings of a cloud environment → **Network secrets** → add: host `playsetlist.halitestudios.dev`, header `Authorization`, prefix `Bearer`, the same value. The network adds it to every request to that host from **every session of that environment**, so use an environment of its own (e.g. *setlist-admin*), not the one for development: then no other session can touch production's keys and rooms. Saving the secret also allows the host there.
4. **Try it:** in a session of that environment write "Skontroluj admin token live room." (skill `live-room-admin`, the call below).

A preview does not get this token (a preview inherits no secret), so its admin area is closed.

### `GET /api/admin/check`

The token is right; touches no data. For trying the token after setting it.

```json
200 { "status": "ok" }
```

### Keys — `/api/admin/room/keys` (T-213)

A band access key is made by the server and shown **once**, in the answer that creates it; the Lobby stores only its hash (table `keys`). Times are ISO 8601 in UTC.

**`POST /api/admin/room/keys?until=<YYYY-MM-DD>`** — a new key, under the next free label (`K-001`, `K-002`, …; a label is never given twice, as keys are never deleted). No body. `until` is the last day (UTC) the key creates rooms, today or later; `never` is a key without an end; without `until` it is 3 months from today. Anything else → 400 `bad-request`, and no key is made.

```json
201 { "key": "K7QF-2MZD-9XPA", "label": "K-008", "createdAt": "2026-12-21T20:15:00.000Z", "validUntil": "2027-03-21" }
```

**`GET /api/admin/room/keys`** — every key with its use, in the order of their labels; never a hash.

```json
200 { "keys": [ { "label": "K-008", "createdAt": "…", "revokedAt": null, "validUntil": "2027-03-21", "liveRooms": 1, "roomsCreated": 12, "lastUsedDay": "2026-12-20" } ] }
```

- `validUntil` — the last day (UTC) the key creates rooms, `null` for a key without an end; a day before today means that the key has expired.
- `liveRooms` — rooms the key leads now; `roomsCreated` — rooms it created in the days the statistics keep (800); `lastUsedDay` — the last UTC day it created a room, `null` if none in the days the statistics keep.

**`POST /api/admin/room/keys/<label>/validity?until=<YYYY-MM-DD>`** — changes the last day of a key, also of an expired one: the band goes on with the same key. No body. `until` as for a new key, but it must be said.

```json
200 { "label": "K-008", "validUntil": "2028-03-21" }
```

- Live rooms are not touched. A day that is not real or has passed → 400 `bad-request`; an unknown or a revoked label → 404 `not-found`; another method → 405 `method`.

**`POST /api/admin/room/keys/<label>/revoke`** — the key creates no room any more (`key-invalid`), and its live rooms end. No body.

```json
200 { "label": "K-008", "revokedAt": "…", "roomsEnded": 2, "roomsNotEnded": 0 }
```

- In one step the Lobby marks the key revoked and drops its entries in `rooms`: from then on its PINs find no room, also for a room still being created. Then the admin area calls `end()` of each room: its sockets close with `room-ended`, it reports its counts and deletes its storage ([End of a room](#end-of-a-room)).
- `roomsNotEnded` counts rooms that could not be reached (logged as an error): nobody can join them, and their members stay until the room's time.
- Revoking a revoked key changes nothing: the first `revokedAt`, 0 rooms. An unknown label → 404 `not-found`; another method → 405 `method`.

A key can be created only once the [admin token is set](#setting-the-admin-token); until then **no room can be created in production**.

### Live rooms — `/api/admin/room/rooms` (T-214)

**`GET /api/admin/room/rooms`** — every live room, newest first; a room past its time is not in the list.

```json
200 { "rooms": [ { "id": "<64 hex digits>", "pin": "4821", "name": "Friday at the Anchor", "keyLabel": "K-008", "createdAt": "…", "endsAt": "…" } ] }
```

- `id` — the id of the room's Durable Object: closes the room, and opens it in Data Studio.

**`POST /api/admin/room/rooms/<id>/close`** — ends the room for everybody in it, as the leader's *End room* ([End of a room](#end-of-a-room)): its sockets close with `room-ended`, it reports its counts, frees its PIN and deletes its storage. No body.

```json
200 { "id": "<64 hex digits>", "pin": "4821", "name": "Friday at the Anchor", "keyLabel": "K-008" }
```

- By the `id`, not the PIN: a PIN is free again once its room ends, so a PIN read a while ago could by now belong to another band's room.
- The key stays valid: its band can create a new room at once. To stop that, revoke the key.
- A room that is not live (closed already, ended, unknown) → 404 `not-found`; another method → 405 `method`. A room that could not be reached → 500 `unavailable`; it stays in the list, so the call can be repeated.

### Statistics — `/api/admin/room/stats` (T-215)

**`GET /api/admin/room/stats?days=<N>`** — the [daily statistics](#daily-statistics) of the last N days in UTC, today included; N is 1–800 (`statsDays`), 30 when `days` is missing.

```json
200 { "from": "2026-12-16", "to": "2026-12-22", "stats": [ { "day": "2026-12-20", "keyLabel": "K-008", "roomsCreated": 2, "roomsEnded": 2, "membersJoined": 7, "songsSwitched": 41, "refusedBusy": 0, "refusedKeyRooms": 0, "refusedKeyDaily": 0, "refusedTooBig": 0, "refusedRoomFull": 0, "refusedMessages": 0, "refusedTries": 0, "refusedKeyInvalid": 0, "refusedKeyExpired": 0 } ] }
```

- One row per day and key label, newest day first; a day or a key without any count has no row. The label `-` holds the refusals before any key is known.
- Each count is a column of the table [`daily_stats`](#lobby--table-daily_stats), its meaning there (`rooms_created` → `roomsCreated`). A live room's members, songs and refusals are not in it yet: the room reports them when it ends.
- `days` that is not a whole number from 1 to 800 → 400 `bad-request`; another method → 405 `method`.

## Data model

All times are **milliseconds since 1970 (UTC)**, written as `INTEGER`. Every hash is SHA-256 as 64 hex digits; the key, the leader token and a member's secret themselves are **never stored**.

### Lobby — table `keys`

One row per band access key; never deleted, so the statistics keep the label.

| Column | Type | Meaning |
|---|---|---|
| `hash` | TEXT, primary key | SHA-256 of the key in its one form (12 capitals and digits, no dashes) |
| `label` | TEXT, unique | a label without personal data, e.g. `K-008`; who the band is lives only in the CEO's register of bands, a Google Sheet kept by the skill `live-room-admin` |
| `created_at` | INTEGER | when the key was stored |
| `revoked_at` | INTEGER | when it was revoked (`/api/admin/room/keys/<label>/revoke`); NULL while it is not revoked |
| `valid_until` | TEXT | the last day (UTC) the key creates rooms, `YYYY-MM-DD`; NULL for a key without an end |

### Lobby — table `rooms`

One row per live room, deleted when the room ends (or by the hourly check after `ends_at`).

| Column | Type | Meaning |
|---|---|---|
| `pin` | TEXT, primary key | the room's PIN, 4 digits, 1000–9999 |
| `room_id` | TEXT, unique | the id of the room's Durable Object — open the room in Data Studio by it |
| `key_label` | TEXT | the label of the key that created the room |
| `name` | TEXT | the room name, for the admin's list of live rooms; gone with the row, never in the statistics |
| `created_at` | INTEGER | when the room was created |
| `ends_at` | INTEGER | `created_at` + 24 hours; from then on the PIN is free |

### Lobby — table `daily_stats`

Counts per UTC day and key label, kept 800 days; the primary key is (`day`, `key_label`), every count starts at 0.

| Column | Type | Meaning |
|---|---|---|
| `day` | TEXT | the day in UTC, `YYYY-MM-DD` (Cloudflare's free limits restart at 00:00 UTC too) |
| `key_label` | TEXT | the key's label, or `-` for refusals before any key is known |
| `rooms_created` | INTEGER | rooms the key created that day |
| `rooms_ended` | INTEGER | rooms created that day that ended and reported |
| `members_joined` | INTEGER | members let in, in rooms created that day |
| `songs_switched` | INTEGER | songs switched, in rooms created that day |
| `refused_busy` | INTEGER | rooms refused for the caps of the whole service (`busy`) |
| `refused_key_rooms` | INTEGER | rooms refused for the key's live rooms (`key-rooms-limit`) |
| `refused_key_daily` | INTEGER | rooms refused for the key's rooms of the day (`key-daily-limit`) |
| `refused_too_big` | INTEGER | uploads refused as too big (`too-big`) |
| `refused_room_full` | INTEGER | sockets and requests refused as full (`room-full`), in rooms created that day |
| `refused_messages` | INTEGER | sockets closed for a message too big or too many, in rooms created that day |
| `refused_tries` | INTEGER | tries refused for the limits of an address (`too-many-tries`; label `-`) |
| `refused_key_invalid` | INTEGER | tries with a key not valid or revoked (label `-`) |
| `refused_key_expired` | INTEGER | tries with a key past its last day (`key-expired`) |

### Lobby — in memory only

- the tries of each address ([Limits per address](#limits-per-address)), lost when the Lobby goes idle;
- refusals under the label `-` not yet written (at most a minute's worth).

### Room — table `room`

One row (`id` = 1): the room itself.

| Column | Type | Meaning |
|---|---|---|
| `id` | INTEGER, primary key | always 1 |
| `pin` | TEXT | the room's PIN |
| `name` | TEXT | the room name, 1–40 characters |
| `key_label` | TEXT | the label of the key that created the room |
| `created_at` | INTEGER | when the room was created |
| `ends_at` | INTEGER | `created_at` + 24 hours; the room's alarm |
| `leader_token_hash` | TEXT | SHA-256 of the leader token |
| `setlist_gz` | BLOB | the Setlist file with the room's one setlist, gzip; never changes |
| `song_count` | INTEGER | songs of the setlist, 1–50 |
| `current_song` | INTEGER | the current song, its position in the setlist from 0 |
| `locked` | INTEGER | 1 while the leader has locked the room, else 0 |
| `members_joined` | INTEGER | members let in (statistics, reported at the end) |
| `songs_switched` | INTEGER | songs switched (statistics) |
| `refused_room_full` | INTEGER | sockets and requests refused as full (statistics; written at most once a minute, the rest at the end; those not written yet are lost when the room hibernates) |
| `refused_messages` | INTEGER | sockets closed for a flood of messages (statistics; written at most once a minute, the rest at the end; those not written yet are lost when the room hibernates) |

### Room — table `members`

One row per member the leader let in and that has not left or been removed.

| Column | Type | Meaning |
|---|---|---|
| `id` | TEXT, primary key | a random UUID, the member's id in the room |
| `nickname` | TEXT | 1–24 characters, as the member wrote it |
| `nickname_key` | TEXT, unique | the nickname without invisible characters, in lower case (NFC), so no two members share it |
| `secret_hash` | TEXT | SHA-256 of the member's secret |
| `joined_at` | INTEGER | when the leader let the member in |
| `can_switch` | INTEGER | 1 when the member has the right to switch songs, else 0 |

### Room — a socket's attachment

Not a table: each open WebSocket carries its role, and it outlives the room's hibernation. `{ role: 'new' }` until its first message, then `{ role: 'waiting', requestId, nickname, askedAt }`, `{ role: 'member', memberId }` or `{ role: 'leader' }`; each may also hold `rate` (`{ start, count }`, the socket's messages in its window). A **waiting request exists only here**, so Data Studio never shows one.

## Looking at the data (Data Studio)

Cloudflare's dashboard shows and edits the SQLite storage of each Durable Object. You need at least *Editor* access to the Worker `setlist`.

1. Dashboard → **Workers & Pages** → **Durable Objects** (or the Worker `setlist` → *Durable Objects*).
2. Pick the namespace: **`Lobby`** or **`Room`** (production's; a preview's objects are separate).
3. Select **Data Studio** and give the object:
   - the Lobby by its **name**: `lobby`;
   - a room by its **ID**: the `room_id` from the Lobby's table `rooms`. Never type a `room_id` as a name: that creates a new, empty object.

**Find a room by its PIN:** open the Lobby, then

```sql
SELECT pin, room_id, key_label, datetime(created_at / 1000, 'unixepoch') AS created, datetime(ends_at / 1000, 'unixepoch') AS ends FROM rooms WHERE pin = '4821';
```

and open the `Room` namespace with that `room_id`. A room that has ended has deleted all its storage: its id opens an empty object.

Useful queries in the Lobby:

```sql
-- live rooms, newest first
SELECT pin, name, key_label, datetime(created_at / 1000, 'unixepoch') AS created FROM rooms ORDER BY created_at DESC;
-- the last 30 days of statistics, all keys together
SELECT day, SUM(rooms_created) AS created, SUM(rooms_ended) AS ended, SUM(members_joined) AS members FROM daily_stats GROUP BY day ORDER BY day DESC LIMIT 30;
-- keys and whether they are valid
SELECT label, datetime(created_at / 1000, 'unixepoch') AS created, revoked_at IS NULL AS valid FROM keys ORDER BY label;
```

In a room: `SELECT pin, name, current_song, locked FROM room;` and `SELECT nickname, can_switch FROM members ORDER BY joined_at;`.

**Careful:**

- Data Studio works on the live, deployed objects: every query is a real request (it counts towards the free limits) and is recorded in the account's audit log.
- **Read only** (`SELECT`). Changing a row by hand can break a room (e.g. a row of `rooms` deleted while the room lives frees its PIN for another room). Keys are created, revoked and rooms closed through the admin API (T-213, T-214), not here.
- The tables hold no address, no band access key, no leader token and no member secret — only hashes. A room's name, its nicknames and its setlist are there while the room lives, and gone when it ends. One exception: if a room ends but cannot reach the Lobby, its row there (with the room name) stays until the hourly check after `ends_at`, or until the admin closes it.

## Logs

Workers Logs (7 days) records every call of the code with its method, address and request headers; Cloudflare redacts the values of headers whose name holds `token`, `key`, `secret` or `auth`. The code itself logs only unexpected errors, the Lobby's hourly check dropping a room, and one line per call of the admin area (`{ "admin": { "method", "path", "status" } }`, filter by `admin.path`). Dashboard → the Worker `setlist` → **Observability**; a Durable Object's lines can be filtered by its id (`$workers.durableObjectId`).

## Running it locally

- `npm run server` — the app with the server in Cloudflare's runtime (`wrangler dev`) at `http://localhost:8787/`; the local Durable Objects keep their data in `.wrangler/state/`.
- `npm run test:worker` — the server's runtime tests (Miniflare); `npm run test:unit` includes the server's unit tests.
- Try it: `curl http://localhost:8787/api/room/health`.
- The admin area locally needs the secret in a file `.dev.vars` in the repository's root (`ADMIN_TOKEN=<at least 32 characters>`; ignored by git, never committed); without it every admin call is 401.
