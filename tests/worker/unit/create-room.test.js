// Unit tests of *Create room* (worker/src/create-room.js; T-205) with stand-ins of the
// Durable Objects, for what the runtime cannot show easily: the order of the work (a bad
// upload never reaches the Lobby) and that a room that fails to open frees its PIN. The
// whole flow in the runtime: tests/worker/runtime/create-room.test.js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BAND_KEY_HEADER, hashKey } from '../../../worker/src/band-key.js';
import { LOBBY_NAME, createRoom } from '../../../worker/src/create-room.js';
import { setlistFile, uploadBody } from '../room-upload.js';

const KEY = 'K7QF-2MZD-9XPA';

/** Bindings that record their calls; the room's `open` fails when asked to. */
function bindings({ refused, roomFails = false, checked = 'ok', freeFails = false } = {}) {
  const calls = [];
  const lobby = {
    checkCreate: async (keyHash, address) => { calls.push(['checkCreate', keyHash, address]); return checked; },
    openRoom: async (keyHash, roomId, now) => {
      calls.push(['openRoom', keyHash, roomId]);
      return refused ? { refused } : { pin: '4821', keyLabel: 'K-001', createdAt: now, endsAt: now + 1000 };
    },
    freePin: async (pin, roomId) => {
      calls.push(['freePin', pin, roomId]);
      if (freeFails) throw new Error('Lobby unavailable');
      return true;
    },
  };
  const env = {
    LOBBY: { getByName: (name) => { calls.push(['lobby', name]); return lobby; } },
    ROOM: {
      newUniqueId: () => ({ toString: () => 'room-1' }),
      get: () => ({
        open: async (room) => {
          calls.push(['open', room]);
          if (roomFails) throw new Error('storage failed');
        },
      }),
    },
  };
  return { env, calls };
}

const post = async (upload, key = KEY) => new Request('https://setlist.example/api/room/create', {
  method: 'POST',
  headers: { [BAND_KEY_HEADER]: key, 'cf-connecting-ip': '203.0.113.7' },
  body: await uploadBody(upload),
});

test('the key\'s hash, never the key, and the caller\'s address go to the one Lobby, then the room opens', async () => {
  const { env, calls } = bindings();
  const response = await createRoom(await post({ name: 'Gig', file: setlistFile(2) }), env);
  assert.equal(response.status, 201);
  assert.deepEqual(calls[0], ['lobby', LOBBY_NAME]);
  assert.deepEqual(calls[1], ['checkCreate', await hashKey(KEY), '203.0.113.7']);
  assert.deepEqual(calls[2], ['openRoom', await hashKey(KEY), 'room-1']);
  const [, room] = calls[3];
  assert.equal(room.pin, '4821');
  assert.equal(room.name, 'Gig');
  assert.ok(room.setlist instanceof Uint8Array);
  assert.ok(!JSON.stringify(calls).includes(KEY));
});

test('a bad upload is refused before the Lobby opens a room', async () => {
  const { env, calls } = bindings();
  const response = await createRoom(await post({ name: 'Gig', file: { ...setlistFile(1), setlists: [] } }), env);
  assert.equal(response.status, 400);
  assert.deepEqual(calls.map(([name]) => name), ['lobby', 'checkCreate']);
});

for (const code of ['key-invalid', 'too-many-tries']) test(`a refusal of the first check (${code}) comes before the body is read`, async () => {
  const { env, calls } = bindings({ checked: code });
  let read = false;
  const body = new ReadableStream({ pull(controller) { read = true; controller.close(); } }, { highWaterMark: 0 });
  const request = new Request('https://setlist.example/api/room/create', { method: 'POST', headers: { [BAND_KEY_HEADER]: KEY }, body, duplex: 'half' });
  const response = await createRoom(request, env);
  assert.deepEqual(await response.json(), { error: { code } });
  assert.equal(read, false);
  assert.deepEqual(calls.map(([name]) => name), ['lobby', 'checkCreate']);
});

test('a refusal of the Lobby is the answer, and no room opens', async () => {
  const { env, calls } = bindings({ refused: 'busy' });
  const response = await createRoom(await post({ name: 'Gig', file: setlistFile(1) }), env);
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: { code: 'busy' } });
  assert.ok(!calls.some(([name]) => name === 'open'));
});

test('a room that fails to open frees its PIN, and the error goes on', async () => {
  const { env, calls } = bindings({ roomFails: true });
  await assert.rejects(createRoom(await post({ name: 'Gig', file: setlistFile(1) }), env), /storage failed/);
  assert.deepEqual(calls.at(-1), ['freePin', '4821', 'room-1']);
});

test('when freeing the PIN fails too, that is logged and the room\'s own error goes on', async (t) => {
  const logged = t.mock.method(console, 'error', () => {});
  const { env } = bindings({ roomFails: true, freeFails: true });
  await assert.rejects(createRoom(await post({ name: 'Gig', file: setlistFile(1) }), env), /storage failed/);
  assert.equal(logged.mock.callCount(), 1);
});
