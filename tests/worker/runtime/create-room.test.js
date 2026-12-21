// *Create room* in Cloudflare's runtime (worker/src/create-room.js, room.js; T-205): the
// Worker checks the key's form and the upload, the Lobby the key and the limits and gives
// the PIN, the room's own object keeps the setlist and the hash of the leader token. A
// test calls the Worker over HTTP, as the app will, and reads the tables as Data Studio.

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readLibraryFile } from '../../../app/src/domain/library-file.js';
import { BAND_KEY_HEADER, hashKey } from '../../../worker/src/band-key.js';
import { LIMITS } from '../../../worker/src/limits.js';
import { PIN_PATTERN } from '../../../worker/src/pin.js';
import { PROTOCOL, PROTOCOL_HEADER } from '../../../worker/src/router.js';
import { SECRET_PATTERN, sha256Hex } from '../../../worker/src/token.js';
import { gunzip, gzip, utf8Text } from '../../../worker/src/upload.js';
import { setlistFile, songId, uploadBody } from '../room-upload.js';
import { startServer } from '../server.js';

const KEY = 'K7QF-2MZD-9XPA';
const REVOKED = 'M4RT-8WHE-3NJC';
const HOUR = 60 * 60 * 1000;

let server;
before(async () => {
  server = await startServer();
  const lobby = (await server.miniflare.getDurableObjectNamespace('LOBBY')).getByName('lobby');
  await lobby.addKey(await hashKey(KEY), 'K-001');
  await lobby.addKey(await hashKey(REVOKED), 'K-002');
  await server.sqlOf('Lobby', 'lobby', "UPDATE keys SET revoked_at = 1 WHERE label = 'K-002'");
});
after(() => server?.dispose());

/** Calls *Create room* with a body (bytes) and a key. */
const create = (body, { key = KEY, protocol = PROTOCOL, address } = {}) => server.fetch('/api/room/create', {
  method: 'POST',
  headers: { [PROTOCOL_HEADER]: String(protocol), [BAND_KEY_HEADER]: key, 'content-type': 'application/gzip', ...(address ? { 'cf-connecting-ip': address } : {}) },
  body,
});

/** The error code of an answer, after checking its status. */
async function refusal(response, status) {
  assert.equal(response.status, status);
  return (await response.json()).error.code;
}

const liveRooms = async () => Number((await server.sqlOf('Lobby', 'lobby', 'SELECT COUNT(*) AS count FROM rooms'))[0].count);

/** Frees the key's live rooms, so a test starts below the key's limit of 3. */
const endRooms = () => server.sqlOf('Lobby', 'lobby', 'DELETE FROM rooms');

test('a room is created: the PIN, the name, its end and the leader token, kept as hashes and fixed bytes', async () => {
  await endRooms();
  const file = setlistFile(3);
  file.setlists[0].songIds.reverse();
  file.songs[0].unknown = 'not kept';
  const before = Date.now();
  const response = await create(await uploadBody({ name: '  Friday gig ', file }));
  assert.equal(response.status, 201);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const answer = await response.json();
  assert.deepEqual(Object.keys(answer).sort(), ['endsAt', 'leaderToken', 'name', 'pin']);
  assert.match(answer.pin, PIN_PATTERN);
  assert.equal(answer.name, 'Friday gig');
  assert.match(answer.leaderToken, SECRET_PATTERN);
  const endsAt = Date.parse(answer.endsAt);
  assert.ok(endsAt >= before + LIMITS.roomLifetimeHours * HOUR && endsAt <= Date.now() + LIMITS.roomLifetimeHours * HOUR);

  const [entry] = await server.sqlOf('Lobby', 'lobby', 'SELECT * FROM rooms WHERE pin = ?', answer.pin);
  assert.equal(entry.key_label, 'K-001');
  assert.equal(entry.ends_at, endsAt);
  const [room] = await server.sqlOf('Room', { id: entry.room_id }, 'SELECT * FROM room');
  assert.equal(room.pin, answer.pin);
  assert.equal(room.name, 'Friday gig');
  assert.equal(room.key_label, 'K-001');
  assert.equal(room.ends_at, endsAt);
  assert.equal(room.leader_token_hash, await sha256Hex(answer.leaderToken));
  assert.ok(!Object.values(room).includes(answer.leaderToken));

  const unpacked = await gunzip(new Uint8Array(room.setlist_gz), LIMITS.uploadUnpackedBytes);
  const text = utf8Text(unpacked.bytes);
  assert.ok(!text.includes('not kept'));
  const kept = readLibraryFile(text);
  assert.equal(kept.ok, true);
  assert.deepEqual(kept.file.songs.map((song) => song.id), [songId(3), songId(2), songId(1)]);
  assert.equal(kept.file.setlists.length, 1);
});

test('a key that is not valid or revoked is refused, and nothing is kept', async () => {
  await endRooms();
  const body = await uploadBody({ name: 'Gig', file: setlistFile(1) });
  assert.equal(await refusal(await create(body, { key: 'not a key' }), 403), 'key-invalid');
  assert.equal(await refusal(await create(body, { key: '2345-6789-ABCD' }), 403), 'key-invalid');
  assert.equal(await refusal(await create(body, { key: REVOKED }), 403), 'key-invalid');
  assert.equal(await liveRooms(), 0);
});

test('a too old app is asked to update', async () => {
  const response = await create(await uploadBody({ name: 'Gig', file: setlistFile(1) }), { protocol: 0 });
  assert.equal(await refusal(response, 426), 'update');
});

test('a setlist past the limits is too big, before the Lobby is asked', async () => {
  await endRooms();
  assert.equal(await refusal(await create(await uploadBody({ name: 'Gig', file: setlistFile(LIMITS.songsPerSetlist + 1) })), 413), 'too-big');
  const bomb = await gzip(JSON.stringify({ name: 'Gig', file: setlistFile(1), padding: ' '.repeat(LIMITS.uploadUnpackedBytes) }));
  assert.equal(await refusal(await create(bomb), 413), 'too-big');
  const large = new Uint8Array(LIMITS.uploadCompressedBytes + 1).fill(7);
  assert.equal(await refusal(await create(large), 413), 'too-big');
  assert.equal(await liveRooms(), 0);
});

test('a body that is no gzip, no UTF-8 or no valid upload is a bad request', async () => {
  await endRooms();
  const noSetlist = { ...setlistFile(1), setlists: [] };
  const bodies = [
    new TextEncoder().encode(JSON.stringify({ name: 'Gig', file: setlistFile(1) })),
    await gzip('not JSON'),
    await uploadBody({ name: '', file: setlistFile(1) }),
    await uploadBody({ name: 'Gig', file: noSetlist }),
  ];
  for (const body of bodies) assert.equal(await refusal(await create(body), 400), 'bad-request');
  const latin = new Uint8Array(await new Response(new Blob([new Uint8Array([0x7b, 0xff, 0x7d])]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
  assert.equal(await refusal(await create(latin), 400), 'bad-request');
  assert.equal(await liveRooms(), 0);
});

test('the key\'s limit of live rooms is answered by the Lobby', async () => {
  await endRooms();
  const body = () => uploadBody({ name: 'Gig', file: setlistFile(1) });
  const pins = new Set();
  for (let room = 0; room < LIMITS.liveRoomsPerKey; room += 1) {
    const response = await create(await body());
    assert.equal(response.status, 201);
    pins.add((await response.json()).pin);
  }
  assert.equal(pins.size, LIMITS.liveRoomsPerKey);
  assert.equal(await refusal(await create(await body()), 429), 'key-rooms-limit');
});

test('an address that tried too often is refused before its key or its body (T-210)', async () => {
  const body = await uploadBody({ name: 'Gig', file: setlistFile(1) });
  const address = '198.51.100.70';
  for (let i = 0; i < LIMITS.roomsPerAddressPerMinute; i += 1) {
    assert.equal(await refusal(await create(body, { key: REVOKED, address }), 403), 'key-invalid');
  }
  assert.equal(await refusal(await create(body, { address }), 429), 'too-many-tries');
  await endRooms();
  assert.equal((await create(body, { address: '198.51.100.71' })).status, 201);
});

test('create takes only POST', async () => {
  const response = await server.fetch('/api/room/create', { headers: { [PROTOCOL_HEADER]: String(PROTOCOL) } });
  assert.equal(await refusal(response, 405), 'method');
});
