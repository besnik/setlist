# M300 — Live room

- **Mode:** big (task PRs, M300)
- **PRs:** [#314](https://github.com/besnik/setlist/pull/314) (T-200), [#316](https://github.com/besnik/setlist/pull/316) (T-201), [#319](https://github.com/besnik/setlist/pull/319) (T-203), [#320](https://github.com/besnik/setlist/pull/320) (T-204), [#321](https://github.com/besnik/setlist/pull/321) (T-205), [#322](https://github.com/besnik/setlist/pull/322) (T-206), [#323](https://github.com/besnik/setlist/pull/323) (T-207), [#325](https://github.com/besnik/setlist/pull/325) (T-208), [#326](https://github.com/besnik/setlist/pull/326) (T-209), [#327](https://github.com/besnik/setlist/pull/327) (T-210), [#328](https://github.com/besnik/setlist/pull/328) (T-211), [#329](https://github.com/besnik/setlist/pull/329) (T-229), [#330](https://github.com/besnik/setlist/pull/330) (T-212), [#331](https://github.com/besnik/setlist/pull/331) (T-213), [#332](https://github.com/besnik/setlist/pull/332) (T-214), [#333](https://github.com/besnik/setlist/pull/333) (T-215); the file grows with each task PR that uses a lead, [#337](https://github.com/besnik/setlist/pull/337) (T-218), [#338](https://github.com/besnik/setlist/pull/338) (T-219), [#339](https://github.com/besnik/setlist/pull/339) (T-220), [#341](https://github.com/besnik/setlist/pull/341) (T-221), [#344](https://github.com/besnik/setlist/pull/344) (T-224), [#345](https://github.com/besnik/setlist/pull/345) (T-225), [#346](https://github.com/besnik/setlist/pull/346) (T-226)
- **Date:** 2026-12-21 – 2026-12-22

## Lead runs

| Step | Who | Model | Tokens | Time | Tool uses | Note |
|---|---|---|---|---|---|---|
| T-200 — server skeleton: implementation | GM | n/a | n/a | n/a | n/a | not measured |
| T-200 — QA (larger task: new part, deployment) | qa-lead | standard | 38,326 | 0:26 | 3 | 0 blocking, 1 other (fixed) |
| T-201 — trial of the options, tooling | GM | n/a | n/a | n/a | n/a | not measured |
| T-201 — light QA (CI, dev tooling) | qa-lead | standard | 39,615 | 0:01 | 4 | 0 blocking, 1 should-fix (fixed), 5 nits (1 fixed) |
| T-203 — Lobby PINs: implementation | GM | n/a | n/a | n/a | n/a | not measured |
| T-203 — light QA (stored data, deployment) | qa-lead | standard | 26,352 | 0:01 | 3 | 0 blocking, 2 should-fix (1 fixed, 1 checked by CI), 3 nits (1 fixed) |
| T-204 — band keys and limits: implementation | GM | n/a | n/a | n/a | n/a | not measured |
| T-204 — light QA (security, stored data) | qa-lead | standard | 32,985 | 0:01 | 6 | 0 blocking, 4 suggestions (notes for T-205, T-206, T-211) |
| T-205 — create a room: implementation | GM | n/a | n/a | n/a | n/a | not measured |
| T-205 — QA (larger task: new Durable Object, security, stored data) | qa-lead | standard | 55,105 | 0:01 | 9 | 0 blocking, 2 should-fix (fixed), 5 nits (3 fixed) |
| T-206 — lifetime: implementation | GM | n/a | n/a | n/a | n/a | not measured |
| T-206 — light QA (stored data, alarms) | qa-lead | standard | 32,974 | 0:01 | 4 | 0 blocking, 0 should-fix, 3 nits (1 fixed) |
| T-207 — join over a WebSocket: implementation | GM | n/a | n/a | n/a | n/a | not measured |
| T-207 — QA (larger task: core protocol, security, stored data) | qa-lead | standard | 52,499 | 0:01 | 8 | 0 blocking, 3 should-fix (2 fixed, 1 to tech-debt), 6 nits (2 fixed) |
| T-208 — switching songs: implementation | GM | n/a | n/a | n/a | n/a | not measured |
| T-208 — light QA (core protocol, stored data) | qa-lead | standard | 42,652 | 0:01 | 5 | 0 blocking, 0 should-fix, 4 nits (2 fixed) |
| T-209 — lock, end, leave: implementation | GM | n/a | n/a | n/a | n/a | not measured |
| T-209 — light QA (core protocol, stored data) | qa-lead | standard | 39,392 | 0:01 | 5 | 0 blocking, 0 should-fix, 6 nits (3 fixed, 1 already covered, 2 keep) |
| T-210 — abuse limits: implementation | GM | n/a | n/a | n/a | n/a | not measured |
| T-210 — QA (larger task: security, ~7 code files) | qa-lead | standard | 41,070 | 0:01 | 3 | 0 blocking, 0 should-fix, 3 suggestions (1 fixed: IPv4 octets; 2 keep) |
| T-211 — daily statistics: implementation | GM | n/a | n/a | n/a | n/a | not measured |
| T-211 — light QA (stored data) | qa-lead | standard | 34,840 | 0:01 | 2 | 0 blocking, 2 should-fix (1 fixed: refusals without a key written once a minute; 1 not needed: no room lives before T-213), 3 nits (1 comment added, 2 keep) |
| T-229 — server reference: written by the GM, no lead (docs; small task outside a risky area) | GM | n/a | n/a | n/a | n/a | not measured |
| T-212 — admin area: implementation | GM | n/a | n/a | n/a | n/a | not measured |
| T-212 — light QA (security) | qa-lead | standard | 33,965 | 0:01 | 5 | 0 blocking, 1 should-fix (fixed: the spec's log line), 2 suggestions (fixed: a wrapped comment, a test of encoded and doubled paths) |
| T-213 — keys through the admin API: implementation | GM | n/a | n/a | n/a | n/a | not measured |
| T-213 — light QA (security, stored data) | qa-lead | standard | 75,192 | 0:01 | 11 | 0 blocking, 2 should-fix (fixed: the audit line of a failing domain, a stale comment), 4 nits (3 fixed: a comment on the race with *Create room*, two doc wordings; 1 keep: a room not reached at revoke ends at its time) |
| T-214 — live rooms through the admin API: implementation | GM | n/a | n/a | n/a | n/a | not measured |
| T-214 — light QA (security, stored data) | qa-lead | standard | 70,569 | 0:01 | 9 | 0 blocking, 1 should-fix (fixed: a comment on the race with *Create room*), 2 suggestions (1 fixed: a doc clause; 1 keep: two ends of a room at one moment may count its statistics twice) |
| T-215 — statistics through the admin API: implementation | GM | n/a | n/a | n/a | n/a | not measured |
| T-215 — light QA (security, stored data) | qa-lead | standard | 59,650 | 0:01 | 9 | 0 blocking, 2 should-fix (this record and the task's status, both done before the PR), 1 nit (fixed: a doc paragraph moved to *Keys*) |
| T-216 — skill `live-room-admin`, CEO guide, admin token | GM | n/a | n/a | n/a | n/a | not measured; no lead (documents and a skill only) |
| T-217 — register of bands in the skill `live-room-admin` | GM | n/a | n/a | n/a | n/a | not measured; no lead (documents and a skill only) |
| T-218 — Band screen: prototype, implementation | GM | n/a | n/a | n/a | n/a | not measured |
| T-218 — QA (larger task: new screen) | qa-lead | standard | 70,714 | 0:01 | 15 | 1 blocking (fixed: a wrong import in a new unit test), 0 should-fix, 4 nits (3 fixed, 1 keep: scroll position after Reset data) |
| T-219 — client of the room: implementation | GM | n/a | n/a | n/a | n/a | not measured |
| T-219 — QA (larger task: new module) | qa-lead | standard | 101,881 | 0:02 | 21 | 1 blocking (fixed: a waiting device was refused by its own old request), 0 should-fix, 3 suggestions (fixed) |
| T-220 — band access key: prototype, implementation | GM | n/a | n/a | n/a | n/a | not measured |
| T-220 — QA (larger task: two screens, stored data) | qa-lead | standard | 103,080 | 0:02 | 21 | 0 blocking, 3 should-fix (fixed), 3 suggestions (2 fixed, 1 to T-223) |
| T-221 — guest setlist: implementation (hard task, standard-tier session) | engineering-lead | strong | 227,292 | 0:06 | 38 | — |
| T-221 — QA (larger task: stored data, untrusted data) | qa-lead | standard | 119,754 | 0:04 | 21 | 0 blocking, 1 should-fix (fixed: a replaced guest setlist played a neighbour song), 4 suggestions (1 fixed: a comment; 1 to T-223) |
| T-222 — the leader's room: prototype, implementation | GM | n/a | n/a | n/a | n/a | not measured |
| T-222 — QA (larger task: new screens, stored data) | qa-lead | standard | 113,826 | 0:02 | 23 | 1 blocking (fixed: *Later* forgotten after a lost connection), 6 should-fix (fixed), 4 suggestions (2 settled) |
| T-223 — join a room: prototype, implementation | GM | n/a | n/a | n/a | n/a | not measured |
| T-223 — QA (larger task: new screens, a stored secret) | qa-lead | standard | 131,492 | 0:02 | 18 | 2 blocking (fixed: a stale tab forgot another room; a request not answered yet did not count as a room), 4 should-fix (fixed), 6 suggestions (4 fixed) |
| T-224 — follow in play mode: prototype, implementation | GM | n/a | n/a | n/a | n/a | not measured |
| T-224 — QA (larger task: play mode, order of events) | qa-lead | standard | 151,706 | 0:04 | 27 | 3 blocking (fixed: a room change under the Leave question, a new setlist arriving during play, a rejection lost during play), 1 should-fix (fixed), 3 suggestions (2 fixed, 1 to tech debt) |
| T-225 — lock and end: prototype, implementation | GM | n/a | n/a | n/a | n/a | not measured |
| T-225 — QA (larger task: new controls, order of events) | qa-lead | standard | 122,285 | 0:01 | 15 | 0 blocking, 0 should-fix, 6 suggestions (2 fixed) |
| T-226 — save to my library: prototype, implementation | GM | n/a | n/a | n/a | n/a | not measured |
| T-226 — QA (larger task: the import's last steps shared) | qa-lead | standard | 71,166 | 0:01 | 12 | 0 blocking, 2 should-fix (fixed), 2 suggestions (1 done) |
| **Total** | | | **1,888,382** | **1:05** | **297** | |

## What drove cost

- T-200: trying the Worker with `wrangler dev` found that the runtime refuses an entry module with exports other than handlers; the entry and the router were split, and a unit test guards it.
- T-201: one CEO stop for the new dependency. Miniflare 5's configuration is new and its README is out of date; the right shape was found in its types.
- T-203: the entry's new Durable Object export imports `cloudflare:workers`, which Node cannot load, so the handler moved to `router.js` and the PIN rules to a pure `pin.js`.
- T-204: two CEO stops before the code: the plan (limit values, UTC day, key required, lookup by hash), then questions on table growth and midnight, which set 800 days of statistics and dropped the setting *key required*. Filling the tables up to the global caps directly (Miniflare's `unsafeGetDurableObjectStorage`) keeps the runtime tests at about 3 s instead of 16 s.
- T-205: one CEO stop for the plan, one for the limits (a gig of 3 hours: 50 songs, 512 KB). QA found that an unknown key of a valid form did the whole work of an upload; the Worker now asks the Lobby `hasKey` before it reads the body. Locally, the worst realistic upload (50 long songs, ~330 KB) takes 4–7 ms in Node, mostly Node's own streams; on Cloudflare it is measured with T-213 (tech-debt.md). The first call of a Durable Object on a preview failed: a preview inherits no binding, so `wrangler.jsonc` lists them under `previews` too.
- T-206: the runtime refuses `alarm()` over RPC, so the Lobby's check is its own method `checkRooms()` that tests call; after `deleteAll()` the room's instance lives on without its table, so `end()` asks whether the table is there.
- T-207: one CEO stop for the plan (the socket's address, tokens in the first message, the nickname limit, unknown secrets answered `room-not-found`). Miniflare showed that the runtime does not answer a client's close at our compatibility date: the room closes the socket in `webSocketClose`. QA found that a room could end while a handler awaited a hash; handlers check the room again after every such `await`.
- T-208: no CEO stop (the task's protocol has no open user-facing choice; the GM's choices are in the PR). The tests' socket helpers moved to `tests/worker/room-sockets.js`, shared by the join and switch tests, and learned binary messages (the setlist).
- T-209: no CEO stop. The GM added the server side of *Remove* (the leader removes a member) to the task: it is the same mechanism as *Leave* and no other task held it.
- T-210: one CEO stop for the plan. Reading the spec against a real gig found that the phones of a band on one club Wi-Fi share one address, so the limit of waiting requests per address was dropped and only wrong tries (keys, PINs of no room) and creates are counted per address; the counts stay in the Lobby's memory, so no table holds an address. A role change of a socket first reset its message count; `attach()` keeps it.
- T-211: one CEO stop for the plan (the columns, the day of a room's counts, the label `-`). QA found that refusals of an address, unbounded, wrote a row each and could use up the free rows written before the free requests; they are kept in memory and written at most once a minute. The runtime tests got `restart()` (Miniflare's `setOptions`), which rebuilds every object with its storage, to test the Lobby's migration of an old table.
- T-229: no CEO stop. Writing the reference from the code found `ARCHITECTURE.md` out of date (the Lobby's `hasKey`, now `checkCreate`; `daily_stats` with one count): its server section now links the reference instead of repeating the tables, and a unit test keeps the reference naming every error code, limit, message type and column.
- T-212: one CEO stop for the rate limit (20 calls a minute per address). Miniflare has no secret with a value, so the tests give `ADMIN_TOKEN` as a text binding; `wrangler deploy --dry-run` confirmed that the configuration takes the Rate Limiting binding, also under `previews`.
- T-213: no CEO stop (a clear, approved task; the GM's choices are in the PR: labels given by the server, revoke drops the room entries before it ends the rooms). QA found that a domain that throws skipped the audit line; the admin area now logs it with 500.
- T-214: no CEO stop (a clear, approved task; the GM's choices are in the PR: a room is closed by its id, as a PIN is reused; it ends before its Lobby entry is dropped, so closing can be repeated).
- T-215: no CEO stop (a clear, approved task; the GM's choices are in the PR: 30 days when not said, rows per day and key without sums).
- T-216: no CEO stop (a clear, approved task; the GM's choices are in the PR: an environment of its own for the admin token, no token on previews). The skill's calls were tried against the server run locally with a throwaway token; production waits for the CEO to set the real one.
- T-217: no CEO stop. The plan counted on the Google Drive connector alone; trying it showed that it finds, creates and reads a sheet but cannot change its content, so writing rows needs the Google Sheets connector, and the skill gives the row to enter by hand without it. The Drive connector also sees only the files it created, so the skill makes the folder and the sheet itself. With Google Sheets connected, adding, changing and clearing rows was tried on a throwaway sheet.
- T-218: one CEO stop for the prototype (3 variants; card, people icon, tab hidden until rooms work). The layout e2e step found that the offline line never went away: `render()` refuses a plain empty string.
- T-219: no CEO stop (a clear, approved task; the GM's choices are in the PR). QA played a connection that dies without the room noticing: fakes that always close cleanly hide that case, so the runtime test keeps the old socket open.
- T-220: two CEO stops for the prototype (3 variants, then a fourth that joins two of them). The CEO asked for one neutral line for every wrong key. QA simulated a keyboard that composes the text: the dashes never came, as no input event follows the last composed one.
- T-221: no CEO stop before the code (a clear, approved task; the card's look was chosen in T-218). The session ran on the standard tier, so the implementation went to the engineering lead.
- T-222: two CEO stops for the prototype (three variants, then B with the large PIN of A). Walking the whole way against the real server code in Miniflare, with real joining clients, took one script and checked what the e2e test's played server cannot. QA proved that a put-off request came back after a lost connection.
- T-223: two CEO stops: the prototype (three variants, four decisions in one answer), then, from a screenshot of the PR, the Band card after a room (a static picture of two variants). A state picture of every end of a room in the first prototype would have saved the second. The two-device walk against the real server code in Miniflare passed at the first try; what it could not show, QA found by thinking of two tabs and of the seconds before the server's first answer. Waiting for a setlist to be read before drawing joined two changes into one and showed that a redraw took the focus from the card's heading.
- T-224: three CEO stops: the variants, then C2 (the end said at the top) with a clearer text, then the text approved. The two-device walk passed; QA found all three bugs where the new screen met what was already there: an older guest setlist still playing, a question in the panel's place, the end kept for the next screen.
- T-225: one CEO stop: three variants, the answer joined two of them (Lock of C, End room of B). The prototype ran the app's own views and styles, so its look was the real one. The two-device walk passed at the first try.
- T-226: one CEO stop: three variants and two questions (also in the room? the words?) in one answer. The prototype ran the app's own views and import plan, so its question and numbers were the real ones.
