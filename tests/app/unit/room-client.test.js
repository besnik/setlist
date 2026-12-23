// *Create room* from the app (data/room/room-client.js) and the setlist's packing
// (data/room/room-packing.js; live-room.md, *Start a room*, *Messages*, *Security*), with
// a fake fetch. The calls against the real server: tests/worker/runtime/app-client.test.js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gunzipSync, gzipSync } from 'node:zlib';
import { createRoom } from '../../../app/src/data/room/room-client.js';
import { packUpload, unpackSetlist } from '../../../app/src/data/room/room-packing.js';
import { readRoomUpload } from '../../../worker/src/room-file.js';
import { setlistFile, songId } from '../../worker/room-upload.js';

const { songs, setlists: [setlist] } = setlistFile(3);
const CREATED = { pin: '4821', name: 'Friday gig', endsAt: '2026-12-23T18:00:00.000Z', leaderToken: 't'.repeat(43) };
const KEY = 'K7QF-2MZD-9XPA';

const create = (fetch, { online = true, bandKey = KEY } = {}) => createRoom(
  { bandKey, name: 'Friday gig', roomSetlist: { setlist, songs } },
  { fetch, online: () => online, now: () => 0 },
);
const answers = (status, body) => async () => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });

test('the key goes only into its header, and the answer is the created room', async () => {
  const calls = [];
  const room = await create(async (url, init) => {
    calls.push({ url, init });
    return answers(201, { ...CREATED, more: 1 })();
  });
  assert.deepEqual(room, CREATED);
  const [{ url, init }] = calls;
  assert.equal(url, '/api/room/create');
  assert.equal(init.headers['x-band-key'], KEY);
  assert.equal(init.headers['x-protocol'], '1');
});

test('every failure is a RoomError with its code, and none names the key', async () => {
  const failing = (error) => async () => { throw error; };
  const cases = [
    ['key-daily-limit', answers(429, { error: { code: 'key-daily-limit' } })],
    ['unavailable', answers(500, { error: { code: 'a-newer-code' } })],
    ['unavailable', answers(404, 'Not found')],
    ['unavailable', answers(201, { ...CREATED, leaderToken: undefined })],
    ['unavailable', answers(201, 'null')],
    ['unavailable', failing(new TypeError('Failed to fetch'))],
    ['unavailable', failing(new DOMException('No answer', 'TimeoutError'))],
    ['offline', failing(new TypeError('Failed to fetch')), { online: false }],
    ['key-invalid', () => assert.fail('not sent'), { bandKey: 'kľúč' }],
    ['key-invalid', () => assert.fail('not sent'), { bandKey: '' }],
  ];
  for (const [code, fetch, options] of cases) {
    await assert.rejects(create(fetch, options), (error) => error.name === 'RoomError' && error.code === code && !error.message.includes(KEY), code);
  }
  // A bug is not dressed up as an unavailable server.
  await assert.rejects(create(failing(new RangeError('bug'))), RangeError);
});

test('the upload passes the server\'s check, without songs the library no longer has', async () => {
  const packed = await packUpload('Friday gig', { setlist, songs: [songs[2], songs[0]] }, '2026-12-22T18:00:00.000Z');
  const read = readRoomUpload(gunzipSync(packed).toString('utf8'));
  assert.equal(read.ok, true);
  assert.equal(read.name, 'Friday gig');
  assert.deepEqual(read.songs.map((song) => song.id), [songId(3), songId(1)]);
});

test('a setlist from a room is unpacked in its order; anything damaged is null', async () => {
  const pack = (file) => { const { buffer, byteOffset, byteLength } = gzipSync(JSON.stringify(file)); return buffer.slice(byteOffset, byteOffset + byteLength); };
  const file = setlistFile(3);
  const read = await unpackSetlist(pack({ ...file, songs: [...file.songs].reverse() }));
  assert.deepEqual(read.songs.map((song) => song.id), [songId(1), songId(2), songId(3)]);
  assert.equal(read.setlist.name, 'Friday gig');
  const damaged = [
    { ...file, songs: file.songs.slice(1) }, // a position would name another song
    { ...file, setlists: [] },
    { ...file, songs: [...file.songs, { id: 'x' }] },
    { hello: 1 },
  ];
  for (const wrong of damaged) assert.equal(await unpackSetlist(pack(wrong)), null);
  assert.equal(await unpackSetlist(new TextEncoder().encode('no gzip').buffer), null);
  assert.equal(await unpackSetlist(pack(file).slice(0, 60)), null);
});

// Rule (songs.md, "Private note"; live-room.md, Privacy; T-232): a private note never
// leaves the device for a live room; the songs given to the upload keep theirs.
test('the upload has no private notes', async () => {
  const noted = songs.map((song) => ({ ...song, privateNote: 'secret-note' }));
  const text = gunzipSync(await packUpload('Friday gig', { setlist, songs: noted }, '2026-12-22T18:00:00.000Z')).toString('utf8');
  assert.equal(readRoomUpload(text).ok, true);
  assert.doesNotMatch(text, /secret-note|privateNote/);
  assert.equal(noted[0].privateNote, 'secret-note');
});
