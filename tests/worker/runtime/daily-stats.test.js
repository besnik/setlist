// The daily statistics in Cloudflare's runtime (worker/src/lobby.js, room.js; T-211): counts
// only, per day in UTC and key label. The Lobby counts rooms created and the refusals it
// makes (refusals before any key is known under the label `-`); a room counts its members,
// switches and refusals and reports them once when it ends, on the day it was created.
// A Lobby made before the counts existed gets their columns and keeps its rows. The admin
// API reads them for the last N days (T-215; its routing: tests/worker/unit/admin.test.js).

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { MIN_TOKEN_LENGTH } from '../../../worker/src/admin.js';
import { BAND_KEY_HEADER, hashKey } from '../../../worker/src/band-key.js';
import { LOBBY_NAME } from '../../../worker/src/create-room.js';
import { LIMITS } from '../../../worker/src/limits.js';
import { PROTOCOL, PROTOCOL_HEADER } from '../../../worker/src/router.js';
import { KEY, startRoomServer } from '../room-sockets.js';
import { setlistFile, uploadBody } from '../room-upload.js';

const TOKEN = 'T'.repeat(MIN_TOKEN_LENGTH);
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
/** 23:00 UTC: a room created now ends the next day, but counts on this one. */
const NOW = Date.UTC(2026, 11, 21, 23);
const TODAY = '2026-12-21';

/** The counts of daily_stats (lobby.js), in its order. */
const COUNTS = ['rooms_created', 'rooms_ended', 'members_joined', 'songs_switched',
  'refused_busy', 'refused_key_rooms', 'refused_key_daily', 'refused_too_big',
  'refused_room_full', 'refused_messages', 'refused_tries', 'refused_key_invalid', 'refused_key_expired'];

let server, createRoom, connect, ask, lead, refused, letIn, lobbies;
before(async () => {
  ({ server, createRoom, connect, ask, lead, refused, letIn } = await startRoomServer({ secrets: { ADMIN_TOKEN: TOKEN } }));
  lobbies = await server.miniflare.getDurableObjectNamespace('LOBBY');
});
after(() => server?.dispose());

/** A Lobby of its own for a test, with the key A (`K-001`). */
let count = 0;
const KEY_A = await hashKey('K7QF-2MZD-9XPA');
async function freshLobby() {
  count += 1;
  const lobby = lobbies.getByName(`stats-test-${count}`);
  assert.equal(await lobby.addKey(KEY_A, 'K-001', NOW), true);
  return lobby;
}
const sql = (query, ...values) => server.sqlOf('Lobby', `stats-test-${count}`, query, ...values);

/** The rows of a Lobby's statistics, only the counts that are not 0. */
async function statsOf(query = sql) {
  const rows = await query('SELECT * FROM daily_stats ORDER BY day, key_label');
  return rows.map((row) => Object.fromEntries(Object.entries(row).filter(([column, value]) => !COUNTS.includes(column) || value !== 0)));
}

let roomCount = 0;
const roomId = () => `stats-room-${(roomCount += 1)}`;

test('the table has every count', async () => {
  await freshLobby();
  const columns = (await sql("SELECT name FROM pragma_table_info('daily_stats')")).map(({ name }) => name);
  assert.deepEqual(columns, ['day', 'key_label', ...COUNTS]);
});

test('the Lobby counts the rooms it opens and the limits it refuses, per day and key', async () => {
  const lobby = await freshLobby();
  for (let room = 0; room < LIMITS.liveRoomsPerKey; room += 1) assert.equal((await lobby.openRoom(KEY_A, roomId(), NOW)).refused, undefined);
  assert.equal((await lobby.openRoom(KEY_A, roomId(), NOW)).refused, 'key-rooms-limit');
  await sql('UPDATE daily_stats SET rooms_created = ? WHERE key_label = ?', LIMITS.roomsPerKeyPerDay, 'K-001');
  await sql('DELETE FROM rooms');
  assert.equal((await lobby.openRoom(KEY_A, roomId(), NOW)).refused, 'key-daily-limit');
  await sql('UPDATE daily_stats SET rooms_created = ? WHERE key_label = ?', LIMITS.roomsPerDayTotal, 'K-001');
  assert.equal((await lobby.openRoom(KEY_A, roomId(), NOW)).refused, 'busy');
  await lobby.refuseUpload(KEY_A, NOW);
  await lobby.refuseUpload(await hashKey('M4RT-8WHE-3NJC'), NOW); // a key the Lobby does not know counts nothing
  assert.deepEqual(await statsOf(), [
    { day: TODAY, key_label: 'K-001', rooms_created: LIMITS.roomsPerDayTotal, refused_busy: 1, refused_key_rooms: 1, refused_key_daily: 1, refused_too_big: 1 },
  ]);
});

test('refusals before any key is known count under the label -, at most one write a minute, never with an address', async () => {
  const lobby = await freshLobby();
  const address = '203.0.113.7';
  assert.equal(await lobby.checkCreate(null, address, NOW), 'key-invalid');
  for (let pin = 0; pin < LIMITS.pinTriesPerAddressPerMinute; pin += 1) await lobby.findRoom('1234', address, NOW);
  assert.equal((await lobby.findRoom('1234', address, NOW)).refused, 'too-many-tries');
  for (let tries = 1; tries < LIMITS.roomsPerAddressPerMinute; tries += 1) await lobby.checkCreate(KEY_A, address, NOW);
  assert.equal(await lobby.checkCreate(KEY_A, address, NOW), 'too-many-tries');
  // Only the first is written at once: a flood writes at most once a minute.
  assert.deepEqual(await statsOf(), [{ day: TODAY, key_label: '-', refused_key_invalid: 1 }]);
  await lobby.checkCreate(null, '203.0.113.9', NOW + 30 * 1000);
  assert.deepEqual(await statsOf(), [{ day: TODAY, key_label: '-', refused_key_invalid: 1 }]);
  await lobby.checkCreate(null, '203.0.113.9', NOW + 60 * 1000);
  assert.deepEqual(await statsOf(), [{ day: TODAY, key_label: '-', refused_tries: 2, refused_key_invalid: 3 }]);
  // Any other write of the statistics writes them too.
  await lobby.checkCreate(null, '203.0.113.10', NOW + 70 * 1000);
  await lobby.openRoom(KEY_A, roomId(), NOW + 70 * 1000);
  assert.deepEqual(await statsOf(), [
    { day: TODAY, key_label: '-', refused_tries: 2, refused_key_invalid: 4 },
    { day: TODAY, key_label: 'K-001', rooms_created: 1 },
  ]);
  const text = JSON.stringify(await sql('SELECT * FROM daily_stats'));
  assert.equal(text.includes(address), false);
});

test('a room that ends frees its PIN and adds its counts to the day it was created', async () => {
  const lobby = await freshLobby();
  const id = roomId();
  const { pin } = await lobby.openRoom(KEY_A, id, NOW);
  const report = { keyLabel: 'K-001', createdAt: NOW, membersJoined: 4, songsSwitched: 17, refusedRoomFull: 1, refusedMessages: 0 };
  assert.equal(await lobby.endRoom(pin, id, report), true);
  assert.deepEqual(await sql('SELECT pin FROM rooms'), []);
  // Its entry already dropped (the room's alarm came after its time): its counts still count.
  const late = roomId();
  const second = await lobby.openRoom(KEY_A, late, NOW + HOUR);
  await sql('DELETE FROM rooms WHERE pin = ?', second.pin);
  assert.equal(await lobby.endRoom(second.pin, late, { ...report, createdAt: NOW + HOUR, membersJoined: 1, songsSwitched: 2, refusedRoomFull: 0 }), false);
  assert.deepEqual(await statsOf(), [
    { day: TODAY, key_label: 'K-001', rooms_created: 1, rooms_ended: 1, members_joined: 4, songs_switched: 17, refused_room_full: 1 },
    { day: '2026-12-22', key_label: 'K-001', rooms_created: 1, rooms_ended: 1, members_joined: 1, songs_switched: 2 },
  ]);
  for (const bad of [{ ...report, keyLabel: 'Anna' }, { ...report, membersJoined: -1 }, { ...report, songsSwitched: 1.5 }, { ...report, createdAt: undefined }]) {
    await assert.rejects(lobby.endRoom('5555', roomId(), bad), TypeError);
  }
});

test('the statistics of a day are kept their days, the label - too', async () => {
  const lobby = await freshLobby();
  await lobby.checkCreate(null, '203.0.113.8', NOW);
  await lobby.openRoom(KEY_A, roomId(), NOW + (LIMITS.statsDays - 1) * DAY);
  assert.equal((await sql('SELECT COUNT(*) AS rows FROM daily_stats WHERE day = ?', TODAY))[0].rows, 1);
  await lobby.openRoom(KEY_A, roomId(), NOW + LIMITS.statsDays * DAY);
  assert.equal((await sql('SELECT COUNT(*) AS rows FROM daily_stats WHERE day = ?', TODAY))[0].rows, 0);
});

test('the admin reads the last N days, newest first, with every count and the refusals still in memory', async () => {
  const lobby = await freshLobby();
  await lobby.openRoom(KEY_A, roomId(), NOW - 2 * DAY);
  await lobby.openRoom(KEY_A, roomId(), NOW);
  const id = roomId();
  const { pin } = await lobby.openRoom(KEY_A, id, NOW);
  await lobby.endRoom(pin, id, { keyLabel: 'K-001', createdAt: NOW, membersJoined: 4, songsSwitched: 17, refusedRoomFull: 1, refusedMessages: 2 });
  for (let tries = 0; tries < 3; tries += 1) await lobby.checkCreate(null, '203.0.113.7', NOW); // two of them only in memory

  const read = async (days) => ({ ...(await lobby.dailyStats(days, NOW)) }); // a copy: Miniflare adds a symbol of its own to the answer
  const none = { roomsCreated: 0, roomsEnded: 0, membersJoined: 0, songsSwitched: 0, refusedBusy: 0, refusedKeyRooms: 0, refusedKeyDaily: 0, refusedTooBig: 0, refusedRoomFull: 0, refusedMessages: 0, refusedTries: 0, refusedKeyInvalid: 0, refusedKeyExpired: 0 };
  const today = [
    { day: TODAY, keyLabel: '-', ...none, refusedKeyInvalid: 3 },
    { day: TODAY, keyLabel: 'K-001', ...none, roomsCreated: 2, roomsEnded: 1, membersJoined: 4, songsSwitched: 17, refusedRoomFull: 1, refusedMessages: 2 },
  ];
  assert.deepEqual(await read(1), { from: TODAY, to: TODAY, stats: today });
  assert.deepEqual(await read(2), { from: '2026-12-20', to: TODAY, stats: today }, 'a day without counts has no row');
  assert.deepEqual(await read(3), { from: '2026-12-19', to: TODAY, stats: [...today, { day: '2026-12-19', keyLabel: 'K-001', ...none, roomsCreated: 1 }] });
  for (const days of [0, 1.5, LIMITS.statsDays + 1]) await assert.rejects(lobby.dailyStats(days, NOW), TypeError);
});

test('a room counts its members, switches and refusals and reports them when it ends', async () => {
  const room = await createRoom('Friday gig', { songs: 5 });
  const leader = await lead(room);
  await leader.next('room');
  const { device: anna } = await letIn(room, leader, 'Anna', true);
  const { device: ben } = await letIn(room, leader, 'Ben');
  for (const song of [1, 2, 3]) {
    leader.send({ type: 'switch', song });
    await anna.latest('song', (moved) => moved.song === song);
  }
  anna.send({ type: 'switch', song: 4 });
  await ben.latest('song', (moved) => moved.song === 4);
  // A flood: a message over the limit closes its socket.
  const flood = await connect({ pin: room.pin });
  flood.send('x'.repeat(LIMITS.messageBytes + 1));
  await refused(flood, 'too-big');
  // A full room: members up to the limit, as Data Studio could fill them.
  for (let member = 2; member < LIMITS.membersPerRoom; member += 1) {
    await server.sqlOf('Room', { id: room.id }, 'INSERT INTO members (id, nickname, nickname_key, secret_hash, joined_at) VALUES (?, ?, ?, ?, ?)',
      crypto.randomUUID(), `M${member}`, `m${member}`, '0'.repeat(64), Date.now());
  }
  await refused(await ask(room.pin, 'Cyril'), 'room-full');
  const [counted] = await server.sqlOf('Room', { id: room.id }, 'SELECT members_joined, songs_switched, refused_room_full, refused_messages FROM room');
  assert.deepEqual({ ...counted }, { members_joined: 2, songs_switched: 4, refused_room_full: 1, refused_messages: 1 });

  leader.send({ type: 'end' });
  await anna.closed;
  const lobby = (query, ...values) => server.sqlOf('Lobby', LOBBY_NAME, query, ...values);
  let stats;
  for (let wait = 0; wait < 50; wait += 1) {
    stats = await statsOf(lobby);
    if (stats.some((row) => row.rooms_ended === 1)) break;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  const day = new Date(room.endsAt).getTime() - LIMITS.roomLifetimeHours * HOUR;
  assert.deepEqual(stats, [
    { day: new Date(day).toISOString().slice(0, 10), key_label: 'K-001', rooms_created: 1, rooms_ended: 1, members_joined: 2, songs_switched: 4, refused_room_full: 1, refused_messages: 1 },
  ]);
  for (const device of [leader, ben]) device.close();

  const response = await server.fetch('/api/admin/room/stats?days=2', { headers: { authorization: `Bearer ${TOKEN}` } });
  assert.equal(response.status, 200);
  const [row] = (await response.json()).stats;
  assert.deepEqual([row.keyLabel, row.roomsCreated, row.membersJoined, row.songsSwitched], ['K-001', 1, 2, 4]);
});

test('an upload refused as too big counts for its key; a damaged one does not', async () => {
  await server.sqlOf('Lobby', LOBBY_NAME, 'DELETE FROM rooms; DELETE FROM daily_stats');
  const post = async (body) => server.fetch('/api/room/create', {
    method: 'POST',
    headers: { [PROTOCOL_HEADER]: String(PROTOCOL), [BAND_KEY_HEADER]: KEY, 'content-type': 'application/gzip' },
    body,
  });
  assert.equal((await post(await uploadBody({ name: 'Too long', file: setlistFile(LIMITS.songsPerSetlist + 1) }))).status, 413);
  assert.equal((await post(await uploadBody({ name: 'Damaged', file: { nonsense: true } }))).status, 400);
  const [row] = await server.sqlOf('Lobby', LOBBY_NAME, 'SELECT key_label, rooms_created, refused_too_big FROM daily_stats');
  assert.deepEqual({ ...row }, { key_label: 'K-001', rooms_created: 0, refused_too_big: 1 });
});

test('a Lobby made before the counts existed gets their columns and keeps its rows', async () => {
  await freshLobby();
  await sql('DROP TABLE daily_stats');
  await sql(`CREATE TABLE daily_stats (day TEXT NOT NULL, key_label TEXT NOT NULL, rooms_created INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, key_label))`);
  await sql('INSERT INTO daily_stats (day, key_label, rooms_created) VALUES (?, ?, ?)', TODAY, 'K-001', 2);
  await server.restart(); // every object is rebuilt: its constructor runs again
  lobbies = await server.miniflare.getDurableObjectNamespace('LOBBY');
  const lobby = lobbies.getByName(`stats-test-${count}`);
  assert.equal((await lobby.openRoom(KEY_A, roomId(), NOW)).refused, undefined);
  const columns = (await sql("SELECT name FROM pragma_table_info('daily_stats')")).map(({ name }) => name);
  assert.deepEqual(columns.toSorted(), ['day', 'key_label', ...COUNTS].toSorted());
  assert.deepEqual(await statsOf(), [{ day: TODAY, key_label: 'K-001', rooms_created: 3 }]);
});
