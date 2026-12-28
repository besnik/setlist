// The Lobby in Cloudflare's runtime (worker/src/lobby.js; T-203, T-204): a room opens
// only for a valid band access key and within the limits per key and of the whole
// service; each live room gets a unique PIN of 4 digits, the PIN is freed by its own
// room only, and a room past its time no longer counts. The Lobby is called over RPC,
// as the Worker does; a test fills a table up to a limit directly, as Data Studio could.

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { KEY_ALPHABET, hashKey } from '../../../worker/src/band-key.js';
import { LIMITS } from '../../../worker/src/limits.js';
import { PIN_PATTERN } from '../../../worker/src/pin.js';
import { startServer } from '../server.js';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
/** 18:00 UTC; the day's limits start at 00:00 UTC. */
const NOW = Date.UTC(2026, 11, 21, 18);

let server;
let lobbies;
before(async () => {
  server = await startServer();
  lobbies = await server.miniflare.getDurableObjectNamespace('LOBBY');
});
after(() => server?.dispose());

/** A Lobby of its own for each test, so the tests share nothing (the server's one Lobby is named `lobby`). */
let count = 0;
const freshLobby = () => lobbies.getByName(`lobby-test-${(count += 1)}`);

/** SQL in the Lobby of the running test. */
const sql = (query, ...values) => server.sqlOf('Lobby', `lobby-test-${count}`, query, ...values);

/** Band keys of the tests: their hashes, as the Worker passes them. */
const KEY_A = await hashKey('K7QF-2MZD-9XPA');
const KEY_B = await hashKey('M4RT-8WHE-3NJC');

/** A Lobby with the keys A (`K-001`) and B (`K-002`). */
async function lobbyWithKeys() {
  const lobby = freshLobby();
  assert.equal(await lobby.addKey(KEY_A, 'K-001', NOW), true);
  assert.equal(await lobby.addKey(KEY_B, 'K-002', NOW), true);
  return lobby;
}

let roomCount = 0;
const roomId = () => `room-${(roomCount += 1)}`;

/** Why a room was refused, or undefined when it opened (an RPC answer is no plain object). */
const refusal = async (opening) => (await opening).refused;

/** Opens `rooms` rooms with a key at a time and asserts that each opened; returns their PINs and ids. */
async function open(lobby, key, rooms, time = NOW) {
  const opened = [];
  for (let room = 0; room < rooms; room += 1) {
    const id = roomId();
    const { pin, refused } = await lobby.openRoom(key, id, time);
    assert.equal(refused, undefined);
    assert.match(pin, PIN_PATTERN);
    opened.push({ pin, id });
  }
  return opened;
}

test('a room gets a PIN of 4 digits without a leading zero, its key label and its lifetime', async () => {
  const lobby = await lobbyWithKeys();
  const { pin, keyLabel, createdAt, endsAt } = await lobby.openRoom(KEY_A, roomId(), NOW);
  assert.match(pin, PIN_PATTERN);
  assert.equal(keyLabel, 'K-001');
  assert.equal(createdAt, NOW);
  assert.equal(endsAt, NOW + LIMITS.roomLifetimeHours * HOUR);
});

test('a room opens only with a known key that was not revoked', async () => {
  const lobby = await lobbyWithKeys();
  assert.equal(await refusal(lobby.openRoom(null, roomId(), NOW)), 'key-invalid');
  assert.equal(await refusal(lobby.openRoom(await hashKey('ZZZZ-ZZZZ-ZZZZ'), roomId(), NOW)), 'key-invalid');
  assert.equal(await refusal(lobby.openRoom('K7QF2MZD9XPA', roomId(), NOW)), 'key-invalid', 'the key itself is no hash');
  // Revoking is the admin API's (T-213); here the table is changed directly.
  await sql('UPDATE keys SET revoked_at = ? WHERE label = ?', NOW, 'K-001');
  assert.equal(await refusal(lobby.openRoom(KEY_A, roomId(), NOW)), 'key-invalid');
  await open(lobby, KEY_B, 1);
});

test('the Lobby stores only the hash of a key, once, with a label', async () => {
  const lobby = await lobbyWithKeys();
  assert.deepEqual(await sql('SELECT hash, label FROM keys ORDER BY label'), [{ hash: KEY_A, label: 'K-001' }, { hash: KEY_B, label: 'K-002' }]);
  assert.equal(await lobby.addKey(KEY_A, 'K-003', NOW), false, 'the hash is taken');
  assert.equal(await lobby.addKey(await hashKey('ZZZZ-ZZZZ-ZZZZ'), 'K-001', NOW), false, 'the label is taken');
  await assert.rejects(lobby.addKey('K7QF2MZD9XPA', 'K-003', NOW), /hash/);
  await assert.rejects(lobby.addKey(KEY_A.toUpperCase(), 'K-003', NOW), /hash/);
  await assert.rejects(lobby.addKey(await hashKey('ZZZZ-ZZZZ-ZZZZ'), "Anna's band", NOW), /label/);
});

test('a key leads at most its live rooms at once; a room that ends or is past its time frees a place', async () => {
  const lobby = await lobbyWithKeys();
  const [first] = await open(lobby, KEY_A, LIMITS.liveRoomsPerKey);
  assert.equal(await refusal(lobby.openRoom(KEY_A, roomId(), NOW)), 'key-rooms-limit');
  await open(lobby, KEY_B, 1); // another key is not limited by it
  assert.equal(await lobby.freePin(first.pin, first.id), true);
  await open(lobby, KEY_A, 1);
  assert.equal(await refusal(lobby.openRoom(KEY_A, roomId(), NOW)), 'key-rooms-limit');
  // 24 hours later all of them are past their time.
  await open(lobby, KEY_A, LIMITS.liveRoomsPerKey, NOW + LIMITS.roomLifetimeHours * HOUR);
});

test('a key creates at most its rooms a day; the day starts at 00:00 UTC, and a room made before midnight lives on', async () => {
  const lobby = await lobbyWithKeys();
  const lateEvening = Date.UTC(2026, 11, 21, 23, 0);
  const [lastOfDay] = await open(lobby, KEY_A, 1, lateEvening);
  // The other rooms of the day end at once, so only the daily limit counts.
  for (let room = 1; room < LIMITS.roomsPerKeyPerDay; room += 1) {
    const [{ pin, id }] = await open(lobby, KEY_A, 1, lateEvening);
    assert.equal(await lobby.freePin(pin, id), true);
  }
  assert.equal(await refusal(lobby.openRoom(KEY_A, roomId(), lateEvening + HOUR - 1)), 'key-daily-limit');
  await open(lobby, KEY_B, 1, lateEvening + HOUR - 1); // another key is not limited by it
  await open(lobby, KEY_A, 1, Date.UTC(2026, 11, 22, 0, 0)); // a new day in UTC
  assert.equal((await sql('SELECT COUNT(*) AS rooms FROM rooms WHERE pin = ?', lastOfDay.pin))[0].rooms, 1, 'the room of the evening still lives');
});

test('the whole service has a cap of live rooms, refused as busy before any key limit', async () => {
  const lobby = await lobbyWithKeys();
  for (let room = 1; room < LIMITS.liveRoomsTotal; room += 1) {
    await sql('INSERT INTO rooms (pin, room_id, key_label, created_at, ends_at) VALUES (?, ?, ?, ?, ?)', String(1000 + room), `filler-${room}`, 'K-900', NOW, NOW + DAY);
  }
  await open(lobby, KEY_A, 1); // the last place
  assert.equal(await refusal(lobby.openRoom(KEY_B, roomId(), NOW)), 'busy');
  assert.equal(await refusal(lobby.openRoom(KEY_A, roomId(), NOW)), 'busy');
  assert.equal(await refusal(lobby.openRoom(null, roomId(), NOW)), 'key-invalid', 'a wrong key learns nothing about the service');
});

test('the whole service has a cap of rooms a day', async () => {
  const lobby = await lobbyWithKeys();
  await sql('INSERT INTO daily_stats (day, key_label, rooms_created) VALUES (?, ?, ?)', '2026-12-21', 'K-900', LIMITS.roomsPerDayTotal - 1);
  await open(lobby, KEY_A, 1); // the last room of the day
  assert.equal(await refusal(lobby.openRoom(KEY_B, roomId(), NOW)), 'busy');
  await open(lobby, KEY_B, 1, Date.UTC(2026, 11, 22, 0, 0));
});

test('the daily statistics count rooms per day and key, are kept their days, then dropped', async () => {
  const lobby = await lobbyWithKeys();
  const first = Date.UTC(2025, 0, 1, 12);
  await open(lobby, KEY_A, 2, first);
  await open(lobby, KEY_B, 1, first);
  assert.deepEqual(await sql('SELECT day, key_label, rooms_created FROM daily_stats ORDER BY key_label'), [
    { day: '2025-01-01', key_label: 'K-001', rooms_created: 2 },
    { day: '2025-01-01', key_label: 'K-002', rooms_created: 1 },
  ]);
  const lastDayKept = first + (LIMITS.statsDays - 1) * DAY;
  await open(lobby, KEY_A, 1, lastDayKept);
  assert.equal((await sql("SELECT COUNT(*) AS rows FROM daily_stats WHERE day = '2025-01-01'"))[0].rows, 2);
  await open(lobby, KEY_A, 1, lastDayKept + DAY);
  assert.equal((await sql("SELECT COUNT(*) AS rows FROM daily_stats WHERE day = '2025-01-01'"))[0].rows, 0);
  assert.equal((await sql('SELECT COUNT(*) AS rows FROM daily_stats'))[0].rows, 2);
});

test('live rooms never share a PIN', async () => {
  const lobby = freshLobby();
  const keys = [];
  for (let index = 0; index < 100; index += 1) {
    const key = KEY_ALPHABET[index % KEY_ALPHABET.length] + KEY_ALPHABET[Math.floor(index / KEY_ALPHABET.length)] + 'ZZZZZZZZZZ';
    keys.push(await hashKey(key));
    assert.equal(await lobby.addKey(keys.at(-1), `K-${String(index + 1).padStart(3, '0')}`, NOW), true);
  }
  const pins = new Set();
  for (let room = 0; room < LIMITS.liveRoomsTotal; room += 1) {
    const [{ pin }] = await open(lobby, keys[Math.floor(room / LIMITS.liveRoomsPerKey)], 1);
    pins.add(pin);
  }
  assert.equal(pins.size, LIMITS.liveRoomsTotal);
});

test('only the room that holds a PIN frees it', async () => {
  const lobby = await lobbyWithKeys();
  const [{ pin, id }] = await open(lobby, KEY_A, 1);
  assert.equal(await lobby.freePin(pin, 'room-other'), false);
  assert.equal(await lobby.freePin('12a4', id), false);
  assert.equal(await lobby.freePin(pin, id), true);
  assert.equal(await lobby.freePin(pin, id), false);
});

test('a room opens once, and a room without an id does not open', async () => {
  const lobby = await lobbyWithKeys();
  await lobby.openRoom(KEY_A, 'room-once', NOW);
  await assert.rejects(lobby.openRoom(KEY_B, 'room-once', NOW));
  await assert.rejects(lobby.openRoom(KEY_A, '', NOW), /room id/);
});

test('the first check of a create knows a valid key only, not a revoked or unknown one', async () => {
  const lobby = await lobbyWithKeys();
  assert.equal(await lobby.checkCreate(KEY_A, '203.0.113.1', NOW), 'ok');
  await sql("UPDATE keys SET revoked_at = ? WHERE label = 'K-002'", NOW);
  assert.equal(await lobby.checkCreate(KEY_B, '203.0.113.2', NOW), 'key-invalid');
  assert.equal(await lobby.checkCreate(await hashKey('2345-6789-ABCD'), '203.0.113.3', NOW), 'key-invalid');
  assert.equal(await lobby.checkCreate(null, '203.0.113.4', NOW), 'key-invalid');
  await assert.rejects(lobby.checkCreate(KEY_A, '', NOW), /address/);
});

const MINUTE = 60 * 1000;

test('a key creates rooms to the end of its last day in UTC, then is refused key-expired until it is extended', async () => {
  const lobby = await lobbyWithKeys();
  const midnight = Date.UTC(2026, 11, 22); // the end of the day of NOW
  assert.equal(await lobby.setValidUntil('K-001', '2026-12-21'), true);
  assert.equal(await lobby.checkCreate(KEY_A, '203.0.113.30', midnight - 1), 'ok');
  const [{ pin }] = await open(lobby, KEY_A, 1, midnight - 1);

  assert.equal(await lobby.checkCreate(KEY_A, '203.0.113.30', midnight), 'key-expired');
  assert.equal(await refusal(lobby.openRoom(KEY_A, roomId(), midnight)), 'key-expired');
  assert.equal(await lobby.checkCreate(KEY_B, '203.0.113.31', midnight), 'ok', 'a key without a last day has no end');
  assert.equal(await refusal(lobby.findRoom(pin, '203.0.113.32', midnight)), undefined, 'the live room goes on');
  assert.deepEqual(await sql("SELECT refused_key_expired, refused_key_invalid FROM daily_stats WHERE day = '2026-12-22' AND key_label = 'K-001'"), [{ refused_key_expired: 1, refused_key_invalid: 0 }]);

  assert.equal(await lobby.setValidUntil('K-001', '2027-12-21'), true);
  await open(lobby, KEY_A, 1, midnight);
  assert.equal(await lobby.setValidUntil('K-001', null), true);
  assert.equal(await lobby.checkCreate(KEY_A, '203.0.113.33', Date.UTC(2099, 0, 1)), 'ok');
});

test('an expired key is no wrong key of its address; a revoked key stays invalid and cannot be extended', async () => {
  const lobby = await lobbyWithKeys();
  await lobby.setValidUntil('K-001', '2026-12-20');
  for (let i = 0; i <= LIMITS.failedKeyChecksPerAddressPerHour; i += 1) {
    assert.equal(await lobby.checkCreate(KEY_A, '203.0.113.40', NOW + i * MINUTE), 'key-expired');
  }
  await lobby.revokeKey('K-001', NOW);
  assert.equal(await lobby.setValidUntil('K-001', null), false);
  assert.equal(await lobby.checkCreate(KEY_A, '203.0.113.41', NOW), 'key-invalid', 'revoked says nothing of the last day');
  assert.equal(await lobby.setValidUntil('K-999', null), false);
});

test('an address tries to create at most its rooms a minute, a valid key or not; another address is not held up', async () => {
  const lobby = await lobbyWithKeys();
  for (let i = 0; i < LIMITS.roomsPerAddressPerMinute; i += 1) assert.equal(await lobby.checkCreate(KEY_A, '203.0.113.10', NOW + i), 'ok');
  assert.equal(await lobby.checkCreate(KEY_A, '203.0.113.10', NOW + 10), 'too-many-tries');
  assert.equal(await lobby.checkCreate(KEY_A, '203.0.113.11', NOW + 10), 'ok');
  assert.equal(await lobby.checkCreate(KEY_A, '203.0.113.10', NOW + MINUTE), 'ok');
});

test('an address sends at most its wrong keys an hour; then even a valid key is refused, so a guess cannot pass', async () => {
  const lobby = await lobbyWithKeys();
  const wrong = await hashKey('2345-6789-ABCD');
  // Spread over the hour, so the limit of creates a minute is not reached.
  for (let i = 0; i < LIMITS.failedKeyChecksPerAddressPerHour; i += 1) {
    assert.equal(await lobby.checkCreate(wrong, '203.0.113.20', NOW + i * MINUTE), 'key-invalid');
  }
  const later = NOW + LIMITS.failedKeyChecksPerAddressPerHour * MINUTE;
  assert.equal(await lobby.checkCreate(KEY_A, '203.0.113.20', later), 'too-many-tries');
  assert.equal(await lobby.checkCreate(KEY_A, '203.0.113.20', NOW + HOUR), 'ok');
});

test('a PIN of a live room finds it from any address and is never counted; a PIN of no room is', async () => {
  const stub = await lobbyWithKeys();
  // An answer over RPC as plain data.
  const lobby = { findRoom: async (...args) => JSON.parse(JSON.stringify(await stub.findRoom(...args))) };
  const { pin } = await stub.openRoom(KEY_A, 'room-pin', NOW);
  // A whole band on one Wi-Fi joins and comes back: more than the limit, all found.
  for (let i = 0; i < LIMITS.pinTriesPerAddressPerMinute * 3; i += 1) {
    assert.deepEqual(await lobby.findRoom(pin, '203.0.113.30', NOW + i), { roomId: 'room-pin' });
  }
  const other = pin === '1000' ? '1001' : '1000';
  for (let i = 0; i < LIMITS.pinTriesPerAddressPerMinute; i += 1) {
    assert.deepEqual(await lobby.findRoom(other, '203.0.113.30', NOW + 100 + i), { refused: 'room-not-found' });
  }
  // Used up: even the right PIN is refused for a while, from this address only.
  assert.deepEqual(await lobby.findRoom(pin, '203.0.113.30', NOW + 200), { refused: 'too-many-tries' });
  assert.deepEqual(await lobby.findRoom(pin, '203.0.113.31', NOW + 200), { roomId: 'room-pin' });
  assert.deepEqual(await lobby.findRoom(pin, '203.0.113.30', NOW + 100 + MINUTE), { roomId: 'room-pin' });
  // A room past its time is no room.
  assert.deepEqual(await lobby.findRoom(pin, '203.0.113.32', NOW + DAY), { refused: 'room-not-found' });
  await assert.rejects(stub.findRoom(pin, '', NOW), /address/);
});
