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
function bindings({ refused, roomFails = false } = {}) {
  const calls = [];
  const lobby = {
    openRoom: async (keyHash, roomId, now) => {
      calls.push(['openRoom', keyHash, roomId]);
      return refused ? { refused } : { pin: '4821', keyLabel: 'K-001', createdAt: now, endsAt: now + 1000 };
    },
    freePin: async (pin, roomId) => { calls.push(['freePin', pin, roomId]); return true; },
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
  headers: { [BAND_KEY_HEADER]: key },
  body: await uploadBody(upload),
});

test('the key\'s hash, never the key, goes to the one Lobby, then the room opens', async () => {
  const { env, calls } = bindings();
  const response = await createRoom(await post({ name: 'Gig', file: setlistFile(2) }), env);
  assert.equal(response.status, 201);
  assert.deepEqual(calls[0], ['lobby', LOBBY_NAME]);
  assert.deepEqual(calls[1], ['openRoom', await hashKey(KEY), 'room-1']);
  const [, room] = calls[2];
  assert.equal(room.pin, '4821');
  assert.equal(room.name, 'Gig');
  assert.ok(room.setlist instanceof Uint8Array);
  assert.ok(!JSON.stringify(calls).includes(KEY));
});

test('a bad upload never reaches the Lobby', async () => {
  const { env, calls } = bindings();
  const response = await createRoom(await post({ name: 'Gig', file: { ...setlistFile(1), setlists: [] } }), env);
  assert.equal(response.status, 400);
  assert.deepEqual(calls, []);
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
