// Joining a live room in Cloudflare's runtime (worker/src/join-room.js, room.js,
// messages.js; T-207): a device connects to `/api/room/socket` with the room's PIN, asks
// to join with a nickname and waits; the leader, proved by the leader token, lets it in
// or rejects it; a member comes back with its id and secret. Real WebSockets, as the app
// will use them, and the tables read as Data Studio does.

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { BAND_KEY_HEADER, hashKey } from '../../../worker/src/band-key.js';
import { LOBBY_NAME } from '../../../worker/src/create-room.js';
import { PING, PONG, REFUSED } from '../../../worker/src/messages.js';
import { PROTOCOL, PROTOCOL_HEADER } from '../../../worker/src/router.js';
import { SECRET_PATTERN, sha256Hex } from '../../../worker/src/token.js';
import { setlistFile, uploadBody } from '../room-upload.js';
import { startServer } from '../server.js';

const KEY = 'K7QF-2MZD-9XPA';

let server;
before(async () => {
  server = await startServer();
  const lobby = (await server.miniflare.getDurableObjectNamespace('LOBBY')).getByName(LOBBY_NAME);
  await lobby.addKey(await hashKey(KEY), 'K-001');
});
after(() => server?.dispose());

/**
 * Creates a room over HTTP, as the leader's app. Unless `keep`, it first forgets the key's
 * earlier rooms and counts of today, so each test stays below the key's limits.
 */
async function createRoom(name = 'Friday gig', { keep = false } = {}) {
  if (!keep) await server.sqlOf('Lobby', LOBBY_NAME, 'DELETE FROM rooms; DELETE FROM daily_stats');
  const response = await server.fetch('/api/room/create', {
    method: 'POST',
    headers: { [PROTOCOL_HEADER]: String(PROTOCOL), [BAND_KEY_HEADER]: KEY, 'content-type': 'application/gzip' },
    body: await uploadBody({ name, file: setlistFile(2) }),
  });
  assert.equal(response.status, 201);
  const room = await response.json();
  const [entry] = await server.sqlOf('Lobby', LOBBY_NAME, 'SELECT room_id FROM rooms WHERE pin = ?', room.pin);
  return { ...room, id: entry.room_id };
}

/**
 * Opens a socket and keeps what it receives: `next(type)` waits for the next message of
 * a type (others are skipped), `closed` resolves with the close's code and reason.
 */
async function connect({ pin, v = String(PROTOCOL) }) {
  const query = new URLSearchParams({ v, ...(pin === undefined ? {} : { pin }) });
  const response = await server.fetch(`/api/room/socket?${query}`, { headers: { upgrade: 'websocket' } });
  assert.equal(response.status, 101);
  const socket = response.webSocket;
  const inbox = [];
  const waiters = [];
  const deliver = () => {
    for (let index = 0; index < waiters.length; index += 1) {
      const at = inbox.findIndex((message) => message.type === waiters[index].type);
      if (at === -1) continue;
      const [message] = inbox.splice(at, 1);
      waiters.splice(index, 1)[0].resolve(message);
      index -= 1;
    }
  };
  let closedWith;
  const closed = new Promise((resolve) => { closedWith = resolve; });
  socket.addEventListener('message', (event) => { inbox.push(JSON.parse(event.data)); deliver(); });
  socket.addEventListener('close', (event) => closedWith({ code: event.code, reason: event.reason }));
  socket.accept();
  return {
    socket,
    closed,
    send: (message) => socket.send(typeof message === 'string' ? message : JSON.stringify(message)),
    raw: () => new Promise((resolve) => socket.addEventListener('message', (event) => resolve(event.data), { once: true })),
    /** The latest message of a type that has come, else the next one; skips older ones. */
    next: (type) => new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`No message ${type}; got ${JSON.stringify(inbox)}`)), 3000);
      waiters.push({ type, resolve: (message) => { clearTimeout(timer); resolve(message); } });
      deliver();
    }),
    /** The newest message of a type after the others of that type are skipped. */
    latest: async (type, until) => {
      for (;;) {
        const message = await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error(`No ${type} matching; got ${JSON.stringify(inbox)}`)), 3000);
          waiters.push({ type, resolve: (found) => { clearTimeout(timer); resolve(found); } });
          deliver();
        });
        if (until(message)) return message;
      }
    },
    close: () => socket.close(1000),
  };
}

/** A socket that asked to join, with its first answer. */
async function ask(pin, nickname) {
  const device = await connect({ pin });
  device.send({ type: 'join', nickname });
  return device;
}

/** The leader's socket, proved by the token. */
async function lead(room) {
  const leader = await connect({ pin: room.pin });
  leader.send({ type: 'lead', token: room.leaderToken });
  return leader;
}

/** A refused socket: its one error, then the close with REFUSED and the code. */
async function refused(device, code) {
  assert.deepEqual(await device.next('error'), { type: 'error', code });
  assert.deepEqual(await device.closed, { code: REFUSED, reason: code });
}

const waitingOf = (leader, count) => leader.latest('people', (people) => people.waiting.length === count);

test('a device asks to join, sees the room name and waits; the leader sees the request and lets it in', async () => {
  const room = await createRoom('Friday gig');
  const leader = await lead(room);
  const answer = await leader.next('room');
  assert.deepEqual(answer, { type: 'room', pin: room.pin, name: 'Friday gig', endsAt: room.endsAt });
  assert.deepEqual(await leader.next('people'), { type: 'people', leaderOnline: true, waiting: [], members: [] });

  const anna = await ask(room.pin, '  Anna ');
  assert.deepEqual(await anna.next('waiting'), { type: 'waiting', name: 'Friday gig' });
  const people = await waitingOf(leader, 1);
  assert.equal(people.waiting[0].nickname, 'Anna');
  assert.deepEqual(people.members, []);

  leader.send({ type: 'approve', requestId: people.waiting[0].id });
  const welcome = await anna.next('welcome');
  assert.deepEqual(Object.keys(welcome).sort(), ['memberId', 'name', 'nickname', 'secret', 'type']);
  assert.equal(welcome.nickname, 'Anna');
  assert.equal(welcome.name, 'Friday gig');
  assert.match(welcome.secret, SECRET_PATTERN);

  const after = await leader.latest('people', (list) => list.members.length === 1);
  assert.deepEqual(after.waiting, []);
  assert.deepEqual(after.members, [{ id: welcome.memberId, nickname: 'Anna', online: true }]);
  assert.deepEqual(await anna.latest('people', () => true), { type: 'people', leaderOnline: true, members: [{ nickname: 'Anna', online: true }] });

  // Kept as a hash only: the secret itself is nowhere in the room's storage.
  const [member] = await server.sqlOf('Room', { id: room.id }, 'SELECT * FROM members');
  assert.equal(member.id, welcome.memberId);
  assert.equal(member.nickname_key, 'anna');
  assert.equal(member.secret_hash, await sha256Hex(welcome.secret));
  assert.ok(!Object.values(member).includes(welcome.secret));
  leader.close();
  anna.close();
});

test('the leader rejects a request: the device is told and its request is gone', async () => {
  const room = await createRoom();
  const leader = await lead(room);
  const ben = await ask(room.pin, 'Ben');
  await ben.next('waiting');
  const people = await waitingOf(leader, 1);
  leader.send({ type: 'reject', requestId: people.waiting[0].id });
  await refused(ben, 'rejected');
  await waitingOf(leader, 0);
  // A rejected device may ask again: a new request.
  const again = await ask(room.pin, 'Ben');
  await again.next('waiting');
  await waitingOf(leader, 1);
  leader.close();
  again.close();
});

test('requests are listed in the order they came, and one disappears when its device disconnects', async () => {
  const room = await createRoom();
  const leader = await lead(room);
  const first = await ask(room.pin, 'Cyril');
  await first.next('waiting');
  const second = await ask(room.pin, 'Dana');
  await second.next('waiting');
  const people = await waitingOf(leader, 2);
  assert.deepEqual(people.waiting.map((request) => request.nickname), ['Cyril', 'Dana']);
  first.close();
  // The runtime answers the close, so the device's close finishes.
  assert.equal((await first.closed).code, 1000);
  const left = await waitingOf(leader, 1);
  assert.deepEqual(left.waiting.map((request) => request.nickname), ['Dana']);
  // Approving a request that is gone changes nothing.
  leader.send({ type: 'approve', requestId: people.waiting[0].id });
  assert.equal((await leader.next('people')).members.length, 0);
  leader.close();
  second.close();
});

test('a nickname used by a member or a request, letter case ignored, or "Leader" is refused', async () => {
  const room = await createRoom();
  const leader = await lead(room);
  const eva = await ask(room.pin, 'Eva');
  await eva.next('waiting');
  await refused(await ask(room.pin, 'EVA'), 'nickname-taken');
  await refused(await ask(room.pin, 'leader'), 'nickname-taken');
  const people = await waitingOf(leader, 1);
  leader.send({ type: 'approve', requestId: people.waiting[0].id });
  await eva.next('welcome');
  await refused(await ask(room.pin, 'eva'), 'nickname-taken');
  // No nickname, a too long one or a lone surrogate is no request at all.
  for (const nickname of ['   ', 'x'.repeat(25), '\uD800', 7]) await refused(await ask(room.pin, nickname), 'bad-request');
  const longest = await ask(room.pin, 'x'.repeat(24));
  await longest.next('waiting');
  leader.close();
  eva.close();
  longest.close();
});

test('a member comes back with its id and secret, without a new approval; online and offline are shown', async () => {
  const room = await createRoom();
  const leader = await lead(room);
  const fero = await ask(room.pin, 'Fero');
  const people = await waitingOf(leader, 1);
  leader.send({ type: 'approve', requestId: people.waiting[0].id });
  const { memberId, secret } = await fero.next('welcome');
  fero.close();
  await leader.latest('people', (list) => list.members.length === 1 && !list.members[0].online);

  const back = await connect({ pin: room.pin });
  back.send({ type: 'rejoin', memberId, secret });
  assert.deepEqual(await back.next('welcome'), { type: 'welcome', memberId, nickname: 'Fero', name: 'Friday gig' });
  await leader.latest('people', (list) => list.members[0].online);

  leader.close();
  assert.deepEqual(await back.latest('people', (list) => !list.leaderOnline), { type: 'people', leaderOnline: false, members: [{ nickname: 'Fero', online: true }] });

  // A wrong secret or an unknown member is no member of this room.
  const wrong = await connect({ pin: room.pin });
  wrong.send({ type: 'rejoin', memberId, secret: 'A'.repeat(43) });
  await refused(wrong, 'room-not-found');
  const unknown = await connect({ pin: room.pin });
  unknown.send({ type: 'rejoin', memberId: crypto.randomUUID(), secret });
  await refused(unknown, 'room-not-found');
  back.close();
});

test('the leader is proved only by the leader token of this room', async () => {
  const room = await createRoom();
  const other = await createRoom('Saturday', { keep: true });
  const stranger = await connect({ pin: room.pin });
  stranger.send({ type: 'lead', token: other.leaderToken });
  await refused(stranger, 'room-not-found');
  const nothing = await connect({ pin: room.pin });
  nothing.send({ type: 'lead' });
  await refused(nothing, 'room-not-found');
  // Only the leader approves: a waiting device's approve is a wrong message.
  const gabi = await ask(room.pin, 'Gabi');
  await gabi.next('waiting');
  gabi.send({ type: 'approve', requestId: 'x' });
  assert.deepEqual(await gabi.next('error'), { type: 'error', code: 'bad-request' });
  gabi.close();
});

test('a first message that says nobody is refused; a wrong later message is answered and the socket stays', async () => {
  const room = await createRoom();
  for (const message of ['not json', '[]', '{"nickname":"Hana"}', '{"type":"approve"}']) {
    const device = await connect({ pin: room.pin });
    device.send(message);
    await refused(device, 'bad-request');
  }
  const leader = await lead(room);
  await leader.next('room');
  leader.send('{"type":"dance"}');
  assert.deepEqual(await leader.next('error'), { type: 'error', code: 'bad-request' });
  leader.send({ type: 'reject', requestId: 'gone' });
  await leader.next('people');
  leader.close();
});

test('the heartbeat is answered, also before the first message', async () => {
  const room = await createRoom();
  const device = await connect({ pin: room.pin });
  const pong = device.raw();
  device.send(PING);
  assert.equal(await pong, PONG);
  const spelled = device.raw();
  device.send('{ "type": "ping" }');
  assert.equal(await spelled, PONG);
  device.close();
});

test('a socket for no live room, a wrong PIN or an old app is refused with its code', async () => {
  const room = await createRoom();
  await refused(await connect({ pin: '1000' === room.pin ? '1001' : '1000' }), 'room-not-found');
  await refused(await connect({ pin: '0123' }), 'room-not-found');
  await refused(await connect({}), 'room-not-found');
  await refused(await connect({ pin: room.pin, v: '0' }), 'update');
  await refused(await connect({ pin: room.pin, v: '' }), 'update');
  await refused(await connect({ pin: room.pin, v: String(PROTOCOL + 1) }), 'unavailable');
  // Without the upgrade it is no socket.
  const plain = await server.fetch(`/api/room/socket?v=${PROTOCOL}&pin=${room.pin}`);
  assert.equal(plain.status, 400);
  assert.deepEqual(await plain.json(), { error: { code: 'bad-request' } });
  const posted = await server.fetch(`/api/room/socket?v=${PROTOCOL}&pin=${room.pin}`, { method: 'POST' });
  assert.equal(posted.status, 405);
});

test('a room that ends closes its sockets, and its PIN finds no room any more', async () => {
  const room = await createRoom();
  const leader = await lead(room);
  await leader.next('room');
  const ida = await ask(room.pin, 'Ida');
  await ida.next('waiting');
  const rooms = await server.miniflare.getDurableObjectNamespace('ROOM');
  await rooms.get(rooms.idFromString(room.id)).end();
  assert.equal((await leader.closed).reason, 'room-ended');
  assert.equal((await ida.closed).reason, 'room-ended');
  await refused(await connect({ pin: room.pin }), 'room-not-found');
});
