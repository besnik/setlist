# M300 — Live room

- **Status:** done — outline 2026-12-09, analysis, throwaway prototype and spec PR [#313](https://github.com/besnik/setlist/pull/313) 2026-12-20; T-200–T-229 done (2026-12-22). **Phase 3** (the Facebook group; [roadmap](../roadmap.md#phases)).
- **Spec:** [live-room.md](../../product/specs/live-room.md); how the server works: the [server reference](../../product/live-room-server.md).
- **ADR:** [P-0016](../../product/decisions/P-0016-live-room-server.md) — a server of ours for the live room, an exception to two rules of [P-0004](../../product/decisions/P-0004-tech-stack-and-architecture.md) (no backend, all data stays on the device).

## Goal

A band shares a setlist and plays it together: the leader creates a temporary room, the others join with a PIN, the leader approves them, they get the setlist, and when the leader (or a member with the right) moves to the next song, the others follow — without accounts. Only bands invited by the CEO can create rooms.

## Try it

A room needs a band access key: ask for one in a session of the environment with the admin token ("Vytvor kľúč pre kapelu."; [CEO guide](../../harness/ceo-guide.md#live-room)). Then on prod (`https://setlist.halitestudios.workers.dev/`): Band → **Start a room** on one device, open the link of **Share link** on another, let it in, tap *Play* on both and move to the next song. Lock and end the room; the setlist stays on the second device.

## Scope

- A room for at most 24 hours with one fixed setlist, a PIN of 4 digits and a name; the leader lets people in and gives the right to switch.
- The guest setlist: kept outside the library, plays offline, saved to the library only on request.
- Following in play mode; a lost connection never breaks it.
- Invitation only: band access keys, strict limits, an admin API with the skill `live-room-admin` instead of an admin page.
- Not in this milestone: accounts, lasting bands, changing the setlist in a live room, a QR code ([out of scope](../../product/specs/live-room.md#out-of-scope)).

## Key decisions

Not recorded elsewhere (the rest is in P-0016 and the spec):

- Separate from sync ([M104](M104-sync.md)): sync is about one musician's own devices, the room is a shared session of a band; they share only the JSON format and the import (CEO, 2026-12-09).
- No way to report content: rooms are invitation only, private to an approved band and live 24 hours (CEO, 2026-12-19).
- One server reference as the single place for the workflows, the API and the tables; every server task updates it in the same PR (CEO, 2026-12-20).
- Two jobs in the UI kept apart: switching songs (the room's control) and showing the chords of the song being played (CEO, 2026-12-20).
- Every screen of stage C decided by a clickable prototype with 2–3 variants (CEO, 2026-12-20).
- The statistics count rooms and members per key, not distinct people; the users of the whole app are a separate topic ([inbox](../inbox.md), *Usage statistics*) (CEO, 2026-12-20).

## Tasks

| ID | Task | Difficulty | Spec | Status | PR |
|---|---|---|---|---|---|
| | **Stage A — server** | | | | |
| T-200 | Server skeleton: the folder `worker/`, the Worker `setlist` with code while static files keep priority, the router of `/api/`, the protocol version, Workers Logs. Checked on a preview that the app still works | hard — new component, changes the deployment | [ARCHITECTURE.md](../../../ARCHITECTURE.md#the-server) | done | [#314](https://github.com/besnik/setlist/pull/314) |
| T-201 | The server runs and is tested locally, Durable Objects included: Miniflare under `node --test`, `npm run server` (CEO, 2026-12-21; [P-0016](../../product/decisions/P-0016-live-room-server.md)) | hard — a new development dependency | [ARCHITECTURE.md](../../../ARCHITECTURE.md#parts-and-tests) | done | [#316](https://github.com/besnik/setlist/pull/316) |
| T-202 | All limits in one place in the server and one format of errors. Unit tests | standard | [Limits](../../product/specs/live-room.md#limits), [Messages](../../product/specs/live-room.md#messages) | done | [#317](https://github.com/besnik/setlist/pull/317) |
| T-203 | The Lobby gives and frees a unique PIN of 4 digits. Unit and runtime tests | hard — new module | [Start a room](../../product/specs/live-room.md#start-a-room) | done | [#319](https://github.com/besnik/setlist/pull/319) |
| T-204 | Band keys in the Lobby: the key checked by its hash, live rooms and rooms a day per key, global caps, daily counts kept 800 days; a key is always required (CEO, 2026-12-21). Unit and runtime tests | hard — security | [Band access key](../../product/specs/live-room.md#band-access-key), [Limits](../../product/specs/live-room.md#limits) | done | [#320](https://github.com/besnik/setlist/pull/320) |
| T-205 | Create a room: the upload unpacked up to its limit and checked by the app's own import code, the leader token; 50 songs, 128 KB / 512 KB (CEO, 2026-12-21). Unit and runtime tests | hard — security, user input | [Start a room](../../product/specs/live-room.md#start-a-room) | done | [#321](https://github.com/besnik/setlist/pull/321) |
| T-206 | Lifetime: the alarm after 24 hours deletes the room and frees its PIN; the Lobby's hourly check while any room is live. Unit and runtime tests | standard | [Lifetime](../../product/specs/live-room.md#lifetime) | done | [#322](https://github.com/besnik/setlist/pull/322) |
| T-207 | The room's WebSocket: ask to join with a nickname, wait, let in or reject, come back; hibernation; secrets only in the first message. Unit and runtime tests | hard — core of the protocol | [Join a room](../../product/specs/live-room.md#join-a-room), [Letting people in](../../product/specs/live-room.md#letting-people-in) | done | [#323](https://github.com/besnik/setlist/pull/323) |
| T-208 | The setlist for members, the current song, switching songs, the right to switch given and taken. Runtime tests | standard | [Switching songs](../../product/specs/live-room.md#switching-songs) | done | [#325](https://github.com/besnik/setlist/pull/325) |
| T-209 | Lock the room, end it by the leader, a member leaves or is removed. Runtime tests | standard | [Lock, end, leave](../../product/specs/live-room.md#lock-end-leave) | done | [#326](https://github.com/besnik/setlist/pull/326) |
| T-210 | Protection against abuse: tries per address (in the Lobby's memory only), size and rate of messages, members, waiting requests and connections of a room; joining is not counted per address, as a band shares one Wi-Fi (CEO, 2026-12-21). Unit and runtime tests | hard — security | [Limits](../../product/specs/live-room.md#limits) | done | [#327](https://github.com/besnik/setlist/pull/327) |
| T-211 | Daily statistics in the Lobby, refusals by limit included; a room's counts belong to the day it was created (CEO, 2026-12-21). Runtime tests | standard | [Privacy](../../product/specs/live-room.md#privacy) | done | [#328](https://github.com/besnik/setlist/pull/328) |
| T-229 | The [server reference](../../product/live-room-server.md): workflows, API, messages, admin API, data model. A unit test checks that it names every error code, limit, message type and column | standard | [Back office](../../product/specs/live-room.md#back-office) | done | [#329](https://github.com/besnik/setlist/pull/329) |
| | **Stage B — back office** | | | | |
| T-212 | The admin area `/api/admin/`: one check of the admin token for every domain, its rate limit of 20 calls a minute per address (CEO, 2026-12-21), one log line per call. Unit and runtime tests | hard — security | [Back office](../../product/specs/live-room.md#back-office) | done | [#330](https://github.com/besnik/setlist/pull/330) |
| T-213 | Keys: create (shown once), list with use, revoke (closes the key's live rooms). Unit and runtime tests | standard | [Back office](../../product/specs/live-room.md#back-office) | done | [#331](https://github.com/besnik/setlist/pull/331) |
| T-214 | Live rooms: list, close a room. Unit and runtime tests | standard | [Back office](../../product/specs/live-room.md#back-office) | done | [#332](https://github.com/besnik/setlist/pull/332) |
| T-215 | Statistics for N days. Unit and runtime tests | standard | [Back office](../../product/specs/live-room.md#back-office) | done | [#333](https://github.com/besnik/setlist/pull/333) |
| T-216 | The skill `live-room-admin`, the section *Live room* of the CEO guide, the admin token. Tried against the server run locally | standard | [Back office](../../product/specs/live-room.md#back-office) | done | [#334](https://github.com/besnik/setlist/pull/334) |
| T-217 | The skill keeps the CEO's register of bands in a Google Sheet; it needs the Google Drive and the Google Sheets connector, as Drive alone cannot change a file's content | standard | [Privacy](../../product/specs/live-room.md#privacy) | done | [#335](https://github.com/besnik/setlist/pull/335) |
| | **Stage C — app** | | | | |
| T-218 | The Band tab with the card *Live room* (empty, offline); hidden until T-223 (CEO, 2026-12-22). Prototype, unit tests, the layout e2e step | hard — changes the navigation | [Band tab](../../product/specs/live-room.md#band-tab) | done | [#337](https://github.com/besnik/setlist/pull/337) |
| T-219 | The client of the room: connection, reconnect, compression, the check of every message. Unit tests with fakes, a runtime test against the real server | hard — new module | [Following in play mode](../../product/specs/live-room.md#following-in-play-mode) | done | [#338](https://github.com/besnik/setlist/pull/338) |
| T-220 | The band access key and the section *Live room* in Settings with the nickname; one neutral line for every wrong key (CEO, 2026-12-22). Prototype, unit and e2e tests | hard — new screens and settings, open design choice | [Band access key](../../product/specs/live-room.md#band-access-key), [Live room in Settings](../../product/specs/live-room.md#live-room-in-settings) | done | [#339](https://github.com/besnik/setlist/pull/339) |
| T-221 | The guest setlist: its own store outside the library (dbVersion 5), plays offline, *Remove*, *Reset data…* forgets it. Unit and e2e tests | hard — storage schema | [Guest setlist](../../product/specs/live-room.md#guest-setlist) | done | [#341](https://github.com/besnik/setlist/pull/341) |
| T-222 | The leader: create a room (from the card and from a setlist), the PIN, let people in, the right to switch; the rooms a device leads (dbVersion 6); the live room's lines in *Terms and privacy*. Prototype, unit and e2e tests, a walk against the real server | hard — new screens | [Start a room](../../product/specs/live-room.md#start-a-room), [Letting people in](../../product/specs/live-room.md#letting-people-in), [Privacy](../../product/specs/live-room.md#privacy) | done | [#342](https://github.com/besnik/setlist/pull/342) |
| T-223 | The member: join with PIN and nickname, wait, get the setlist, come back after a restart, *Leave room*; the Band tab and the Live room section show everywhere. Prototype, unit and e2e tests, a two-device walk | hard — new screens | [Join a room](../../product/specs/live-room.md#join-a-room) | done | [#343](https://github.com/besnik/setlist/pull/343) |
| T-224 | Follow in play mode: the Room button and panel, detach and follow again, resume after a lost connection, *Play* for the leader, requests during play. Prototype, unit and e2e tests, a two-device walk | hard — changes play mode | [Following in play mode](../../product/specs/live-room.md#following-in-play-mode) | done | [#344](https://github.com/besnik/setlist/pull/344) |
| T-225 | The leader locks and ends the room; one live room per device (CEO, 2026-12-22). Prototype, unit and e2e tests, a two-device walk | hard — new screens and questions | [Lock, end, leave](../../product/specs/live-room.md#lock-end-leave) | done | [#345](https://github.com/besnik/setlist/pull/345) |
| T-226 | Save the guest setlist to my library through the import. Prototype, unit and e2e tests | standard — the import exists; the prototype decides only the place on the card | [Save to my library](../../product/specs/live-room.md#save-to-my-library) | done | [#346](https://github.com/besnik/setlist/pull/346) |
| T-227 | A link to join with the PIN (`#/join/<PIN>`), sent with *Share link*. Prototype, unit and e2e tests | standard | [Link to join](../../product/specs/live-room.md#link-to-join) | done | [#347](https://github.com/besnik/setlist/pull/347) |
| | **Stage D — documents** | | | | |
| T-228 | The user guide chapter *Live room*; *Terms and privacy* checked against the finished feature | standard | [user-guide.md](../../product/specs/user-guide.md) | done | [#348](https://github.com/besnik/setlist/pull/348) |

## Architecture review

Engineering lead, 2026-12-23: the live room is built cleanly and in the right layers — `domain` stays pure, views never read data, the server imports only `domain`, the protocol has one home shared by the app and the server, and play mode knows a room only through one adapter. Fixed in the close PR: stale comments of `room.js` and `limits.js`, gaps of `ARCHITECTURE.md`, P-0016 on the limits per address, three tech-debt entries. To tech debt: the statistics out of `lobby.js`. Cleanup task T-233 in [M310](M310-slovak-and-czech.md), approved by the CEO (2026-12-23).
