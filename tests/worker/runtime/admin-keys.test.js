// Band access keys through the admin API in Cloudflare's runtime (worker/src/admin-room.js,
// lobby.js; T-213): a key made by the API creates rooms, the list shows its use, and
// revoking it ends its live rooms for everybody in them and refuses new ones. The tables
// are read as Data Studio does. Routing and methods in detail:
// tests/worker/unit/admin.test.js.

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { MIN_TOKEN_LENGTH } from '../../../worker/src/admin.js';
import { hashKey } from '../../../worker/src/band-key.js';
import { LOBBY_NAME } from '../../../worker/src/create-room.js';
import { PROTOCOL, PROTOCOL_HEADER } from '../../../worker/src/router.js';
import { startRoomServer } from '../room-sockets.js';

const TOKEN = 'T'.repeat(MIN_TOKEN_LENGTH);

let server, createRoom, lead, letIn, connect;
before(async () => {
  ({ server, createRoom, lead, letIn, connect } = await startRoomServer({ secrets: { ADMIN_TOKEN: TOKEN } }));
});
after(() => server?.dispose());

/** A call of the admin API with the token; each from an address of its own (the area's rate limit). */
const admin = (path, method = 'GET') => server.fetch(`/api/admin/room/${path}`, { method, headers: { authorization: `Bearer ${TOKEN}` } });

const keysOf = async () => (await (await admin('keys')).json()).keys;

test('a new key gets the next label, is stored only as its hash and creates rooms', async () => {
  const response = await admin('keys', 'POST');
  assert.equal(response.status, 201);
  const created = await response.json();
  assert.equal(created.label, 'K-002', 'the test server already knows K-001');
  assert.match(created.key, /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  assert.ok(Date.parse(created.createdAt) <= Date.now());

  const stored = await server.sqlOf('Lobby', LOBBY_NAME, 'SELECT hash, label, revoked_at, valid_until FROM keys ORDER BY label');
  assert.deepEqual(stored.at(-1), { hash: await hashKey(created.key), label: 'K-002', revoked_at: null, valid_until: created.validUntil });
  assert.ok(!JSON.stringify(stored).includes(created.key.replaceAll('-', '')), 'the key itself is never stored');

  const room = await createRoom('Rehearsal', { key: created.key.toLowerCase() });
  const [entry] = await server.sqlOf('Lobby', LOBBY_NAME, 'SELECT key_label FROM rooms WHERE pin = ?', room.pin);
  assert.equal(entry.key_label, 'K-002');

  const next = await (await admin('keys', 'POST')).json();
  assert.equal(next.label, 'K-003');
  assert.notEqual(next.key, created.key);
});

test('the list shows every key with its live rooms, rooms created and last day of use', async () => {
  const { key, label } = await (await admin('keys', 'POST')).json();
  assert.equal((await admin(`keys/${label}/validity?until=2999-12-31`, 'POST')).status, 200);
  await createRoom('One', { key });
  await createRoom('Two', { key, keep: true });
  const keys = await keysOf();
  assert.deepEqual(keys.map((each) => each.label), keys.map((each) => each.label).toSorted((a, b) => Number(a.slice(2)) - Number(b.slice(2))));
  const mine = keys.at(-1);
  assert.deepEqual({ ...mine, createdAt: undefined }, {
    label: mine.label, createdAt: undefined, revokedAt: null, validUntil: '2999-12-31', liveRooms: 2, roomsCreated: 2, lastUsedDay: new Date().toISOString().slice(0, 10),
  });
  assert.ok(keys.every((each) => !('hash' in each)), 'no hash leaves the Lobby');
  const unused = keys.find((each) => each.roomsCreated === 0);
  assert.equal(unused.lastUsedDay, null);
});

test('revoking a key ends its live rooms for everybody, refuses new ones and keeps other keys working', async () => {
  const { key, label } = await (await admin('keys', 'POST')).json();
  const first = await createRoom('Gig', { key });
  const second = await createRoom('Soundcheck', { key, keep: true });
  const other = await createRoom('Other band', { keep: true });
  const leader = await lead(first);
  const { device: anna } = await letIn(first, leader, 'Anna');

  const response = await admin(`keys/${label}/revoke`, 'POST');
  assert.equal(response.status, 200);
  const revoked = await response.json();
  assert.deepEqual({ ...revoked, revokedAt: undefined }, { label, revokedAt: undefined, roomsEnded: 2, roomsNotEnded: 0 });

  for (const device of [leader, anna]) assert.deepEqual(await device.closed, { code: 1000, reason: 'room-ended' });
  for (const room of [first, second]) {
    assert.deepEqual(await server.sqlOf('Room', { id: room.id }, "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'room'"), [], 'the room deleted its storage');
    const late = await connect({ pin: room.pin });
    late.send({ type: 'join', nickname: 'Late' });
    assert.equal((await late.next('error')).code, 'room-not-found');
  }
  const pins = (await server.sqlOf('Lobby', LOBBY_NAME, 'SELECT pin FROM rooms')).map((row) => row.pin);
  assert.deepEqual(pins, [other.pin], 'the other key\'s room lives on');

  const refused = await server.fetch('/api/room/create', { method: 'POST', headers: { [PROTOCOL_HEADER]: String(PROTOCOL), 'x-band-key': key } });
  assert.equal(refused.status, 403);
  assert.deepEqual(await refused.json(), { error: { code: 'key-invalid' } });

  const listed = (await keysOf()).find((each) => each.label === label);
  assert.equal(listed.revokedAt, revoked.revokedAt);
  assert.equal(listed.liveRooms, 0);
  assert.equal(listed.roomsCreated, 2, 'the statistics keep the key\'s rooms');
  const [ended] = await server.sqlOf('Lobby', LOBBY_NAME, 'SELECT rooms_ended FROM daily_stats WHERE key_label = ?', label);
  assert.equal(ended.rooms_ended, 2, 'the rooms reported when they ended');
});

test('revoking again changes nothing; an unknown label is not-found', async () => {
  const { label } = await (await admin('keys', 'POST')).json();
  const first = await (await admin(`keys/${label}/revoke`, 'POST')).json();
  const again = await admin(`keys/${label}/revoke`, 'POST');
  assert.equal(again.status, 200);
  assert.deepEqual(await again.json(), { ...first, roomsEnded: 0, roomsNotEnded: 0 });
  const unknown = await admin('keys/K-999/revoke', 'POST');
  assert.equal(unknown.status, 404);
  assert.deepEqual(await unknown.json(), { error: { code: 'not-found' } });
});

test('a Lobby made before keys had a last day gets the column; its keys have no end and still create rooms (T-300)', async () => {
  const { key, label } = await (await admin('keys', 'POST')).json();
  await server.sqlOf('Lobby', LOBBY_NAME, 'ALTER TABLE keys DROP COLUMN valid_until');
  await server.restart(); // every object is rebuilt: its constructor runs again
  assert.equal((await keysOf()).find((each) => each.label === label).validUntil, null);
  await createRoom('Old key', { key });
});
