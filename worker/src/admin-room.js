// The live room's domain of the admin API `/api/admin/room/…` (live-room.md, *Back
// office*; ADR P-0016). The admin area (admin.js) has checked the rate limit and the
// admin token before any call gets here. Band access keys (T-213):
//   POST /api/admin/room/keys                 a new key, shown once in the answer;
//                                             the server keeps only its hash
//   GET  /api/admin/room/keys                 every key with its use
//   POST /api/admin/room/keys/<label>/revoke  revokes the key and ends its live rooms
// Live rooms (T-214):
//   GET  /api/admin/room/rooms                every live room
//   POST /api/admin/room/rooms/<id>/close     ends the room for everybody in it
// Daily statistics (T-215):
//   GET  /api/admin/room/stats?days=<N>       the counts of the last N days (UTC)
//
// A room is closed by its id from the list, not by its PIN: a PIN is free again once its
// room ends, so a PIN read a while ago could by now belong to another band's room.
//
// A new key is made here, in the Worker, and only its hash goes to the Lobby, as with a
// key that creates a room (band-key.js). The answer that shows the key is never logged
// (admin.js logs only the method, the path and the status) and never cached.
// No module here imports the runtime's `cloudflare:` modules, so the router and its unit
// tests in Node load it.

import { error, json } from './answers.js';
import { LABEL_PATTERN, hashKey, randomKey } from './band-key.js';
import { LOBBY_NAME } from './create-room.js';
import { LIMITS } from './limits.js';

/** A time of the Lobby (milliseconds) as the admin API shows it: ISO 8601 in UTC. */
const iso = (time) => (time === null ? null : new Date(time).toISOString());

/** The id of a Durable Object as text: 64 hex digits. */
const ROOM_ID_PATTERN = /^[0-9a-f]{64}$/;

/** The days of the statistics when the call does not say how many. */
const DEFAULT_STATS_DAYS = 30;

/**
 * `POST /api/admin/room/keys`: a new key under the next label.
 * @param {DurableObjectStub} lobby
 * @returns {Promise<Response>}
 */
async function createKey(lobby) {
  const key = randomKey();
  const created = await lobby.createKey(await hashKey(key));
  // A random key of about 59 bits never meets a stored one; a failure here is a bug.
  if (created === null) return error('unavailable');
  return json(201, { key, label: created.label, createdAt: iso(created.createdAt) });
}

/**
 * `GET /api/admin/room/keys`: every key with its use.
 * @param {DurableObjectStub} lobby
 * @returns {Promise<Response>}
 */
async function listKeys(lobby) {
  const keys = await lobby.listKeys();
  return json(200, {
    keys: keys.map((key) => ({ ...key, createdAt: iso(key.createdAt), revokedAt: iso(key.revokedAt) })),
  });
}

/**
 * `POST /api/admin/room/keys/<label>/revoke`: the key creates no room any more, and its
 * live rooms end (their members are disconnected with `room-ended`). A room that cannot
 * be reached keeps its connected members until its time, but nobody can join it: its
 * PIN is already free.
 * @param {DurableObjectStub} lobby
 * @param {string} label
 * @param {{ ROOM: DurableObjectNamespace }} env
 * @returns {Promise<Response>}
 */
async function revokeKey(lobby, label, env) {
  const revoked = await lobby.revokeKey(label);
  if (revoked === null) return error('not-found');
  const ended = await Promise.allSettled(revoked.roomIds.map((id) => env.ROOM.get(env.ROOM.idFromString(id)).end()));
  for (const result of ended) {
    if (result.status === 'rejected') console.error('A room of a revoked key could not be ended; it ends at its time:', result.reason);
  }
  const roomsEnded = ended.filter((result) => result.status === 'fulfilled').length;
  return json(200, { label, revokedAt: iso(revoked.revokedAt), roomsEnded, roomsNotEnded: ended.length - roomsEnded });
}

/**
 * `GET /api/admin/room/rooms`: every live room, newest first.
 * @param {DurableObjectStub} lobby
 * @returns {Promise<Response>}
 */
async function listRooms(lobby) {
  const rooms = await lobby.listRooms();
  return json(200, {
    rooms: rooms.map((room) => ({ ...room, createdAt: iso(room.createdAt), endsAt: iso(room.endsAt) })),
  });
}

/**
 * `POST /api/admin/room/rooms/<id>/close`: ends a live room as *End room* of its leader
 * does. The Lobby's entry is dropped only after the room ended: a room that cannot be
 * reached stays in the list (500), so the admin can try again. The room frees its PIN
 * itself; `freePin` drops an entry left by a room that ended without reaching the Lobby.
 * @param {DurableObjectStub} lobby
 * @param {string} id the room's id from the list
 * @param {{ ROOM: DurableObjectNamespace }} env
 * @returns {Promise<Response>}
 */
async function closeRoom(lobby, id, env) {
  const room = (await lobby.listRooms()).find((live) => live.id === id);
  if (!room) return error('not-found');
  await env.ROOM.get(env.ROOM.idFromString(id)).end();
  await lobby.freePin(room.pin, id);
  return json(200, { id, pin: room.pin, name: room.name, keyLabel: room.keyLabel });
}

/**
 * `GET /api/admin/room/stats?days=<N>`: the daily statistics of the last N days in UTC,
 * today included; N is 1 to LIMITS.statsDays, the days the Lobby keeps.
 * @param {DurableObjectStub} lobby
 * @param {string | null} days the parameter as sent, null when it is missing
 * @returns {Promise<Response>}
 */
async function showStats(lobby, days) {
  const count = days === null ? DEFAULT_STATS_DAYS : /^[1-9]\d*$/.test(days) ? Number(days) : 0;
  if (count < 1 || count > LIMITS.statsDays) return error('bad-request');
  return json(200, await lobby.dailyStats(count));
}

/**
 * The domain `room` of the admin area.
 * @param {Request} request
 * @param {string} path the path after `/api/admin/room/`
 * @param {{ LOBBY: DurableObjectNamespace, ROOM: DurableObjectNamespace }} env
 * @returns {Promise<Response>}
 */
export async function adminRoom(request, path, env) {
  const lobby = env.LOBBY.getByName(LOBBY_NAME);
  if (path === 'keys') {
    if (request.method === 'POST') return createKey(lobby);
    if (request.method === 'GET') return listKeys(lobby);
    return error('method', { headers: { allow: 'GET, POST' } });
  }
  const revoke = /^keys\/([^/]+)\/revoke$/.exec(path);
  if (revoke && LABEL_PATTERN.test(revoke[1])) {
    if (request.method !== 'POST') return error('method', { headers: { allow: 'POST' } });
    return revokeKey(lobby, revoke[1], env);
  }
  if (path === 'rooms') {
    if (request.method !== 'GET') return error('method', { headers: { allow: 'GET' } });
    return listRooms(lobby);
  }
  const close = /^rooms\/([^/]+)\/close$/.exec(path);
  if (close && ROOM_ID_PATTERN.test(close[1])) {
    if (request.method !== 'POST') return error('method', { headers: { allow: 'POST' } });
    return closeRoom(lobby, close[1], env);
  }
  if (path === 'stats') {
    if (request.method !== 'GET') return error('method', { headers: { allow: 'GET' } });
    return showStats(lobby, new URL(request.url).searchParams.get('days'));
  }
  return error('not-found');
}
