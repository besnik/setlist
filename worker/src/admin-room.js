// The live room's domain of the admin API `/api/admin/room/…` (live-room.md, *Back
// office*; ADR P-0016). The admin area (admin.js) has checked the rate limit and the
// admin token before any call gets here. Band access keys (T-213):
//   POST /api/admin/room/keys                 a new key, shown once in the answer;
//                                             the server keeps only its hash
//   GET  /api/admin/room/keys                 every key with its use
//   POST /api/admin/room/keys/<label>/revoke  revokes the key and ends its live rooms
// Live rooms (T-214) and statistics (T-215) come here too.
//
// A new key is made here, in the Worker, and only its hash goes to the Lobby, as with a
// key that creates a room (band-key.js). The answer that shows the key is never logged
// (admin.js logs only the method, the path and the status) and never cached.
// No module here imports the runtime's `cloudflare:` modules, so the router and its unit
// tests in Node load it.

import { error, json } from './answers.js';
import { LABEL_PATTERN, hashKey, randomKey } from './band-key.js';
import { LOBBY_NAME } from './create-room.js';

/** A time of the Lobby (milliseconds) as the admin API shows it: ISO 8601 in UTC. */
const iso = (time) => (time === null ? null : new Date(time).toISOString());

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
  return error('not-found');
}
