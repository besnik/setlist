# P-0016. A server of ours for the live room (Durable Objects in the Worker `setlist`)

- **Status:** accepted
- **Date:** 2026-12-20
- **Decided by:** CEO (in chat during the M300 analysis and after the prototype, 2026-12-20; confirmed by merging the M300 spec PR)
- **Area:** product

## Context

M300 lets a band share one setlist and follow the leader's song switches in real time ([M300](../../plan/milestones/M300-live-room.md), spec [live-room.md](../specs/live-room.md)). Real time between devices of different people needs a meeting point on the internet. [ADR P-0004](P-0004-tech-stack-and-architecture.md), as narrowed by [P-0014](P-0014-sync-with-the-users-own-cloud.md), says the app has no server of ours and data leave the device only to the user's own cloud. The live room is the first exception to both rules.

Forces: free of cost (Cloudflare's free plan), no accounts, no runtime dependency, no build, offline-first play must never depend on the server, and the service must not become a free file store or be flooded. A throwaway prototype (Worker `room-prototype`, 2026-12-20) checked the risky parts on Cloudflare and on phones: hibernation with open WebSockets, the Rate Limiting binding on the free plan, unpacking with a limit (a gzip bomb refused at 2 MB), a phone with the screen off, Data Studio as a read-only view.

## Options considered

**Where the server runs**

1. **Durable Objects in the existing Worker `setlist`** (chosen) — same origin as the app (CSP `connect-src 'self'`, no CORS), one deployment, previews get their own isolated rooms, WebSockets with hibernation, SQLite storage per object, alarms; on the free plan (100,000 requests and 13,000 GB-s a day, 5 GB). About 1,000 rooms a day fit; above a limit rooms stop until 00:00 UTC and nothing is billed.
2. **A separate Worker or domain** — cleaner separation, but CORS, a second CSP host, a second deployment and no per-preview isolation.
3. **Peer to peer (WebRTC)** — still needs a signalling server, and phones behind mobile networks often cannot connect directly.
4. **A third-party real-time service** — an account, a runtime dependency or a foreign script, and the setlist goes to another company.

**Storage**

1. **Only Durable Object storage** (chosen) — one object per room (the setlist, members, current song) and one Lobby object (PINs, band keys, limits, statistics); the setlist lives and dies with its room.
2. **R2 for the setlist** — a second cleanup and orphans. **KV** — writes spread within ~60 s, no atomic PIN. **D1** — not isolated per preview. Storage stays behind one module, so it can move later (attachments → R2, lasting bands and accounts → D1, long-term charts → Analytics Engine).

**Who may create rooms**

1. **Open to everyone** — the easiest way in, and the easiest way to abuse it.
2. **Band access keys given by the CEO** (chosen) — invitation only; the server keeps only a hash and a label. Amended in T-204 (CEO, 2026-12-21): no server setting opens rooms to everyone; a key is always required.
3. **Plan B: Cloudflare Turnstile** on create, **plan C: Google sign-in** of the leader (the sync sign-in) — recorded, built only if abuse appears (B changes the CSP and the privacy text).

**Joining**

1. **A long secret code** — hard to type and read aloud.
2. **A PIN of 4 digits and approval by the leader** (chosen) — easy to share; a guessed PIN gives only a request to join, never the setlist; per-address limits on PIN tries.

## Decision

- **A small server of ours, only for the live room**, in the Worker `setlist`, folder `worker/` (a new part of the repository): plain JavaScript modules, no TypeScript, no build of our own, no framework, no runtime dependency; the runtime's Web APIs. Static files keep priority; the code runs only on `/api/…`.
- **Addresses:** the app's API `/api/room/…` (JSON over HTTPS for single operations, WebSocket for real time; not offered to others, may change; every input checked, no client trusted) and the admin API `/api/admin/<domain>/…` behind one admin token (a secret of the Worker, never in the repository). No version in the address; a **protocol version** in every call, a too old app gets "Update the app".
- **Durable Objects only:** one `Room` object per room with WebSockets in hibernation and a 24-hour alarm; one `Lobby` object for PINs, band keys (hashes), per-key and global limits, daily statistics and an hourly check.
- **What goes to the server:** one setlist as a Setlist file ([P-0010](P-0010-setlist-file.md)), compressed and checked by the app's own pure import code, the room name and nicknames; then small messages. Everything of a room is deleted when it ends (at the latest 24 hours after creation); only counts of the daily statistics stay.
- **Limits** start strict and are loosened only by the statistics; Cloudflare's Rate Limiting binding per address as the first layer, the Lobby's exact counts per key and globally as the second.
- **Offline first stays:** the received setlist is a guest setlist on the device and plays without a network; a lost connection never breaks play mode.
- **P-0004's rule becomes:** *the app has no server of ours except the live room's; the data leave the device only when the user taps Sync now (to the user's own cloud) or starts or joins a live room (one setlist, to our server, for at most 24 hours).*

## Consequences

- P-0004 gets a note pointing here. `ARCHITECTURE.md` gets the part `worker/` with T-200 (its first line "there is no backend" changes then), and links the server reference `docs/product/live-room-server.md` (T-229) instead of repeating it.
- The deployment changes: `wrangler.jsonc` gets a `main` module, the Durable Object bindings and migrations, the Rate Limiting bindings, and the secret `ADMIN_TOKEN` (set by the CEO in Cloudflare). Previews keep working with their own rooms (T-200 checks it).
- The CEO runs the back office through Claude Code (skill `live-room-admin`) and the admin API; Data Studio of the dashboard is a read-only fallback.
- *Terms and privacy* gets a line about the live room when the app first sends a setlist (T-222).
- **Amended (CEO, 2026-12-21, T-201): how the server is tested.** Tried in T-201: Miniflare under `node --test` runs a real Durable Object in Cloudflare's own runtime (`workerd`) with SQLite storage, WebSockets with hibernation and alarms; Cloudflare's test pool for Workers was refused (it brings a second test runner, Vitest, and lags behind Wrangler), and our own fakes were refused (they would imitate hibernation and alarms and cannot import `cloudflare:workers`, so tests could pass while the real server fails). Decision: **`miniflare` becomes the second development dependency** (an exception to [P-0005](P-0005-dev-tooling-tests-and-deployment.md)'s *only `@playwright/test`*), pinned to the exact version that the project's Wrangler uses. `tests/worker/server.js` starts the Worker with the settings of `wrangler.jsonc`; tests of a Durable Object or of the Worker in the runtime go into `tests/worker/runtime` (`npm run test:worker`), tests of pure modules stay in `tests/worker/unit` without it. The server runs locally with `npm run server` (`wrangler dev` at the workflows' version, serving `app/`), no further dependency.
- **Amended (CEO, 2026-12-21, T-210, T-212): the limits per address.** The Rate Limiting binding guards only the admin area. The app's API counts the wrong or costly tries of an address (creating a room, a wrong key, a PIN of no room) in the Lobby's memory, never in a table, and never counts joining: the phones of a band on one Wi-Fi share one address.
- A later phase with lasting bands or accounts needs a new ADR (likely D1), not an extension of this one.
