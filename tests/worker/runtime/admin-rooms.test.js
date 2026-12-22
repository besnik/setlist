// Live rooms through the admin API in Cloudflare's runtime (worker/src/admin-room.js,
// lobby.js; T-214): the list shows every live room, and closing one ends it for everybody
// in it and leaves the others and the key alone. Routing and methods in detail:
// tests/worker/unit/admin.test.js.

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { MIN_TOKEN_LENGTH } from '../../../worker/src/admin.js';
import { LOBBY_NAME } from '../../../worker/src/create-room.js';
import { startRoomServer } from '../room-sockets.js';

const TOKEN = 'T'.repeat(MIN_TOKEN_LENGTH);

let server, createRoom, lead, letIn, connect;
before(async () => {
  ({ server, createRoom, lead, letIn, connect } = await startRoomServer({ secrets: { ADMIN_TOKEN: TOKEN } }));
});
after(() => server?.dispose());

/** A call of the admin API with the token; each from an address of its own (the area's rate limit). */
const admin = (path, method = 'GET') => server.fetch(`/api/admin/room/${path}`, { method, headers: { authorization: `Bearer ${TOKEN}` } });

const roomsOf = async () => (await (await admin('rooms')).json()).rooms;

const lobbySql = (query, ...values) => server.sqlOf('Lobby', LOBBY_NAME, query, ...values);

test('the list shows every live room, newest first, and none past its time', async () => {
  const first = await createRoom('Žofia & <b>band</b>');
  const second = await createRoom('Soundcheck', { keep: true });
  const past = await createRoom('Yesterday', { keep: true });
  await lobbySql('UPDATE rooms SET created_at = created_at - 1000 WHERE pin = ?', first.pin);
  await lobbySql('UPDATE rooms SET ends_at = ? WHERE pin = ?', Date.now() - 1, past.pin);

  const rooms = await roomsOf();
  assert.deepEqual(rooms.map(({ id, pin, name, keyLabel }) => ({ id, pin, name, keyLabel })), [
    { id: second.id, pin: second.pin, name: 'Soundcheck', keyLabel: 'K-001' },
    { id: first.id, pin: first.pin, name: 'Žofia & <b>band</b>', keyLabel: 'K-001' },
  ]);
  assert.equal(rooms[0].endsAt, second.endsAt);
  assert.ok(Date.parse(rooms[0].createdAt) < Date.parse(rooms[0].endsAt));
});

test('closing a room ends it for everybody; other rooms and the key live on', async () => {
  const room = await createRoom('Gig');
  const other = await createRoom('Other gig', { keep: true });
  const leader = await lead(room);
  const { device: anna } = await letIn(room, leader, 'Anna');

  const response = await admin(`rooms/${room.id}/close`, 'POST');
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { id: room.id, pin: room.pin, name: 'Gig', keyLabel: 'K-001' });

  for (const device of [leader, anna]) assert.deepEqual(await device.closed, { code: 1000, reason: 'room-ended' });
  assert.deepEqual(await server.sqlOf('Room', { id: room.id }, "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'room'"), [], 'the room deleted its storage');
  const late = await connect({ pin: room.pin });
  assert.equal((await late.next('error')).code, 'room-not-found');
  assert.deepEqual((await roomsOf()).map(({ id }) => id), [other.id]);
  const [stats] = await lobbySql('SELECT rooms_created, rooms_ended, members_joined FROM daily_stats');
  assert.deepEqual({ ...stats }, { rooms_created: 2, rooms_ended: 1, members_joined: 1 }, 'the room reported when it ended, once');

  const again = await admin(`rooms/${room.id}/close`, 'POST');
  assert.equal(again.status, 404, 'a closed room is not live');
  await createRoom('New gig', { keep: true }); // the key still creates rooms
});

test('closing drops an entry left by a room that ended without the Lobby', async () => {
  const room = await createRoom('Left behind');
  const [entry] = await lobbySql('SELECT * FROM rooms WHERE pin = ?', room.pin);
  await admin(`rooms/${room.id}/close`, 'POST');
  const columns = Object.keys(entry);
  await lobbySql(`INSERT INTO rooms (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`, ...Object.values(entry));
  assert.equal((await roomsOf()).length, 1);
  assert.equal((await admin(`rooms/${room.id}/close`, 'POST')).status, 200);
  assert.deepEqual(await roomsOf(), []);
});

test('a Lobby made before the room name existed gets its column and keeps its rooms', async () => {
  const room = await createRoom('Old');
  await lobbySql('ALTER TABLE rooms DROP COLUMN name');
  await server.restart(); // every object is rebuilt: its constructor runs again
  const [listed] = await roomsOf();
  assert.deepEqual({ id: listed.id, name: listed.name }, { id: room.id, name: '' });
});
