// The lifetime of a room in Cloudflare's runtime (worker/src/room.js, lobby.js; T-206):
// a room's alarm at its `ends_at` deletes all its data and frees its PIN in the Lobby;
// the Lobby checks its list every hour while any room is live and drops the rooms past
// their time, in case one failed to unregister. The alarms run for real, so a test opens
// a room whose time ends a moment after it opens.

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { hashKey } from '../../../worker/src/band-key.js';
import { LOBBY_NAME } from '../../../worker/src/create-room.js';
import { LIMITS } from '../../../worker/src/limits.js';
import { gzip } from '../../../worker/src/upload.js';
import { startServer } from '../server.js';

const HOUR = 60 * 60 * 1000;
const KEY = await hashKey('K7QF-2MZD-9XPA');

let server;
let lobby;
let rooms;
before(async () => {
  server = await startServer();
  lobby = (await server.miniflare.getDurableObjectNamespace('LOBBY')).getByName(LOBBY_NAME);
  rooms = await server.miniflare.getDurableObjectNamespace('ROOM');
  await lobby.addKey(KEY, 'K-001');
});
after(() => server?.dispose());

const lobbyRooms = () => server.sqlOf('Lobby', LOBBY_NAME, 'SELECT * FROM rooms');
const roomRows = (id) => server.sqlOf('Room', { id }, "SELECT name FROM sqlite_master WHERE type = 'table'");

/**
 * Opens a room in the Lobby and its own object, as *Create room* does, with a time that
 * ends `endsIn` milliseconds from now.
 */
async function openRoom(endsIn) {
  const id = rooms.newUniqueId();
  const createdAt = Date.now() + endsIn - LIMITS.roomLifetimeHours * HOUR;
  const { pin, endsAt, refused } = await lobby.openRoom(KEY, id.toString(), createdAt);
  assert.equal(refused, undefined);
  await rooms.get(id).open({ pin, name: 'Friday gig', keyLabel: 'K-001', createdAt, endsAt, leaderTokenHash: 'a'.repeat(64), setlist: await gzip('{}'), songCount: 1 });
  return { id: id.toString(), pin };
}

/** Waits up to 3 s for a condition, rather than a fixed time. */
async function until(condition) {
  for (let waited = 0; !(await condition()) && waited < 3000; waited += 25) await sleep(25);
  assert.ok(await condition());
}

test('a room ends at its time: its alarm deletes all its data and frees its PIN', async () => {
  const room = await openRoom(300);
  const other = await openRoom(HOUR);
  assert.equal((await server.sqlOf('Room', { id: room.id }, 'SELECT pin FROM room'))[0].pin, room.pin);
  await until(async () => (await lobbyRooms()).every((entry) => entry.pin !== room.pin));
  // deleteAll() leaves an empty object: no table, no row, no alarm.
  await until(async () => (await roomRows(room.id)).every((table) => table.name !== 'room'));
  assert.deepEqual((await lobbyRooms()).map((entry) => entry.pin), [other.pin]);
  await rooms.get(rooms.idFromString(other.id)).end();
});

test('a room ended before its time frees its PIN, and ending it again does no harm', async () => {
  const room = await openRoom(HOUR);
  const stub = rooms.get(rooms.idFromString(room.id));
  await stub.end();
  assert.equal((await lobbyRooms()).length, 0);
  await stub.end();
  assert.equal((await roomRows(room.id)).some((table) => table.name === 'room'), false);
});

test('the Lobby sets its hourly check when a room opens, and drops only rooms past their time', async () => {
  const live = await openRoom(HOUR);
  const next = await lobby.nextCheckAt();
  assert.ok(next > Date.now() && next <= Date.now() + LIMITS.lobbyCheckMinutes * 60 * 1000);
  // A room that failed to unregister: its entry is past its time, its object is gone.
  await server.sqlOf('Lobby', LOBBY_NAME, "INSERT INTO rooms (pin, room_id, key_label, created_at, ends_at) VALUES ('1234', 'gone', 'K-001', 0, 1)");
  assert.equal(await lobby.checkRooms(), 1);
  assert.deepEqual((await lobbyRooms()).map((entry) => entry.pin), [live.pin]);
  await rooms.get(rooms.idFromString(live.id)).end();
});

test('the hourly check stops when no room is live and starts again with the next room', async () => {
  assert.equal(await lobby.checkRooms(), 0);
  assert.equal((await lobbyRooms()).length, 0);
  assert.equal(await lobby.nextCheckAt(), null);
  const room = await openRoom(HOUR);
  assert.notEqual(await lobby.nextCheckAt(), null);
  await lobby.checkRooms();
  assert.notEqual(await lobby.nextCheckAt(), null);
  await rooms.get(rooms.idFromString(room.id)).end();
});
