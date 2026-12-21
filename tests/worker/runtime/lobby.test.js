// The Lobby's PINs in Cloudflare's runtime (worker/src/lobby.js; T-203): each live room
// gets a unique PIN of 4 digits, the PIN is freed by its own room only, and a PIN whose
// room is past its time is free again. The Lobby is called over RPC, as the Worker does.

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { LIMITS } from '../../../worker/src/limits.js';
import { PIN_PATTERN } from '../../../worker/src/pin.js';
import { startServer } from '../server.js';

const HOUR = 60 * 60 * 1000;

let server;
let lobbies;
before(async () => {
  server = await startServer();
  lobbies = await server.miniflare.getDurableObjectNamespace('LOBBY');
});
after(() => server?.dispose());

/** A Lobby of its own for each test, so the tests do not share PINs (the server's one Lobby is named `lobby`). */
let count = 0;
const freshLobby = () => lobbies.getByName(`lobby-test-${(count += 1)}`);

test('a room gets a PIN of 4 digits without a leading zero and its lifetime', async () => {
  const lobby = freshLobby();
  const now = Date.UTC(2026, 11, 21, 18);
  const claim = await lobby.claimPin('room-a', now);
  assert.match(claim.pin, PIN_PATTERN);
  assert.equal(claim.createdAt, now);
  assert.equal(claim.endsAt, now + LIMITS.roomLifetimeHours * HOUR);
});

test('live rooms never share a PIN', async () => {
  const lobby = freshLobby();
  const pins = new Set();
  for (let room = 0; room < 300; room += 1) pins.add((await lobby.claimPin(`room-${room}`)).pin);
  assert.equal(pins.size, 300);
});

test('only the room that holds a PIN frees it', async () => {
  const lobby = freshLobby();
  const { pin } = await lobby.claimPin('room-a');
  assert.equal(await lobby.freePin(pin, 'room-b'), false);
  assert.equal(await lobby.freePin('12a4', 'room-a'), false);
  assert.equal(await lobby.freePin(pin, 'room-a'), true);
  assert.equal(await lobby.freePin(pin, 'room-a'), false);
});

test('the PIN of a room past its time is free again, even before the room frees it', async () => {
  const lobby = freshLobby();
  const now = Date.UTC(2026, 11, 21, 18);
  const old = await lobby.claimPin('room-a', now);
  await lobby.claimPin('room-b', old.endsAt - 1);
  assert.equal(await lobby.freePin(old.pin, 'room-a'), true, 'just before its end the room still holds its PIN');
  const ended = await lobby.claimPin('room-c', now);
  await lobby.claimPin('room-d', ended.endsAt);
  assert.equal(await lobby.freePin(ended.pin, 'room-c'), false, 'at its end the PIN no longer belongs to the room');
});

test('a room without an id gets no PIN', async () => {
  const lobby = freshLobby();
  await assert.rejects(lobby.claimPin(''), /room id/);
});
