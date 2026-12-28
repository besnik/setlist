// *Create room* (live-room.md, *Start a room*, *Limits* and *Security*; ADR P-0016):
// `POST /api/room/create`. The leader's app sends the band access key in the header
// `x-band-key` and gzip of `{ "name": <room name>, "file": <Setlist file> }` in the body
// (room-file.js). The answer `201` gives the room's PIN, its name, when it ends and the
// leader token, once: the server keeps only the token's hash.
//
// The order of the work, cheapest first and nothing kept until all is checked:
//   1. the address and the key: no key or no key's form is `key-invalid` without the
//      Lobby (no guess of a key); then the Lobby counts the try of the caller's address
//      and refuses `too-many-tries` past its limits, and a key it does not know or
//      revoked is `key-invalid`, one past its last day `key-expired` (`checkCreate`), all before the body is read;
//   2. the body: at most LIMITS.uploadCompressedBytes, unpacked at most
//      LIMITS.uploadUnpackedBytes (upload.js), then the upload's rules (room-file.js);
//      An upload refused as too big is counted in the Lobby's statistics (T-211);
//   3. the Lobby: the key again and the limits per key and of the service, and the PIN
//      (lobby.js, `openRoom`);
//   4. the room's own Durable Object keeps the setlist and the token's hash (room.js); if
//      that fails, the Lobby frees the PIN again.
// No module here imports the runtime's `cloudflare:` modules, so the router and its unit
// tests in Node load it.

import { addressOf } from './address.js';
import { BAND_KEY_HEADER, hashKey } from './band-key.js';
import { LIMITS } from './limits.js';
import { readRoomUpload, roomFileText } from './room-file.js';
import { error, json } from './answers.js';
import { randomSecret, sha256Hex } from './token.js';
import { gunzip, gzip, readBody, utf8Text } from './upload.js';

/** The name of the one Lobby (lobby.js): Data Studio opens it by this name. */
export const LOBBY_NAME = 'lobby';

/**
 * The checked upload of a request, or the error code to answer.
 * @param {Request} request
 * @returns {Promise<import('./room-file.js').RoomUpload>}
 */
async function readUpload(request) {
  const body = await readBody(request, LIMITS.uploadCompressedBytes);
  if (!body.ok) return body;
  const unpacked = await gunzip(body.bytes, LIMITS.uploadUnpackedBytes);
  if (!unpacked.ok) return unpacked;
  const text = utf8Text(unpacked.bytes);
  if (text === null) return { ok: false, code: 'bad-request' };
  return readRoomUpload(text);
}

/**
 * Answers `POST /api/room/create`.
 * @param {Request} request
 * @param {{ LOBBY: DurableObjectNamespace, ROOM: DurableObjectNamespace }} env
 * @returns {Promise<Response>}
 */
export async function createRoom(request, env) {
  if (request.method !== 'POST') return error('method', { headers: { allow: 'POST' } });
  const keyHash = await hashKey(request.headers.get(BAND_KEY_HEADER));
  if (keyHash === null) return error('key-invalid');
  const lobby = env.LOBBY.getByName(LOBBY_NAME);
  const checked = await lobby.checkCreate(keyHash, addressOf(request));
  if (checked !== 'ok') return error(checked);
  const upload = await readUpload(request);
  if (!upload.ok) {
    // A setlist too big is a limit the statistics count (T-211); a damaged one is not.
    if (upload.code === 'too-big') await lobby.refuseUpload(keyHash);
    return error(upload.code);
  }

  const createdAt = Date.now();
  const setlist = await gzip(roomFileText(upload, createdAt));
  const leaderToken = randomSecret();
  const leaderTokenHash = await sha256Hex(leaderToken);

  const roomId = env.ROOM.newUniqueId();
  const opened = await lobby.openRoom(keyHash, roomId.toString(), createdAt, upload.name);
  if (opened.refused) return error(opened.refused);
  const { pin, keyLabel, endsAt } = opened;
  // If the admin revokes the key or closes this room right now, the admin area drops the
  // room's entry in the Lobby and may end the room before it opens: `open` then fails
  // (500, nothing kept), or in the rarest case opens a room nobody can join, which ends
  // at its time.
  try {
    await env.ROOM.get(roomId).open({ pin, name: upload.name, keyLabel, createdAt, endsAt, leaderTokenHash, setlist, songCount: upload.songs.length });
  } catch (failure) {
    // The room did not open: its PIN must not stay taken. The error itself goes on to
    // the router, which logs it and answers `unavailable`; if freeing fails too, that is
    // logged here and the PIN is free at the latest when its time has passed.
    await lobby.freePin(pin, roomId.toString()).catch((freeing) => console.error('A PIN of a room that did not open stays taken:', freeing));
    throw failure;
  }
  return json(201, { pin, name: upload.name, endsAt: new Date(endsAt).toISOString(), leaderToken });
}
