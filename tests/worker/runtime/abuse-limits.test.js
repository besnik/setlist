// Protection against abuse in Cloudflare's runtime (worker/src/room.js, lobby.js; T-210):
// a full room refuses new requests and the leader's approve, silent sockets and the
// sockets of one person have limits of their own, and a message too long or too many messages close their socket. Real
// WebSockets, as the app will use them; members are put into the table directly where
// their number, not their joining, is what a test is about.

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { LOBBY_NAME } from '../../../worker/src/create-room.js';
import { LIMITS } from '../../../worker/src/limits.js';
import { startRoomServer } from '../room-sockets.js';

let server, createRoom, connect, ask, lead, refused, waitingOf, letIn;
before(async () => {
  ({ server, createRoom, connect, ask, lead, refused, waitingOf, letIn } = await startRoomServer());
});
after(() => server?.dispose());

/** Fills the room's table of members up to `count`, as Data Studio could. */
async function fillMembers(room, count) {
  for (let i = 0; i < count; i += 1) {
    await server.sqlOf('Room', { id: room.id }, 'INSERT INTO members (id, nickname, nickname_key, secret_hash, joined_at) VALUES (?, ?, ?, ?, ?)',
      crypto.randomUUID(), `Filler ${i}`, `filler ${i}`, '0'.repeat(64), i);
  }
}

test('a room with all its members refuses a new request as full', async () => {
  const room = await createRoom();
  await fillMembers(room, LIMITS.membersPerRoom);
  await refused(await ask(room.pin, 'Late'), 'room-full');
});

test('a room with all its waiting requests refuses one more as full; a gone request frees a place', async () => {
  const room = await createRoom();
  const leader = await lead(room);
  await leader.next('room');
  const waiting = [];
  for (let i = 0; i < LIMITS.waitingRequestsPerRoom; i += 1) {
    const device = await ask(room.pin, `Wait ${i}`);
    await device.next('waiting');
    waiting.push(device);
  }
  await refused(await ask(room.pin, 'One more'), 'room-full');
  waiting.pop().close();
  await waitingOf(leader, LIMITS.waitingRequestsPerRoom - 1);
  const next = await ask(room.pin, 'Next');
  await next.next('waiting');
  for (const device of [...waiting, next, leader]) device.close();
});

test('the leader\'s approve in a full room sends the request away as full and tells the leader', async () => {
  const room = await createRoom();
  const leader = await lead(room);
  await leader.next('room');
  const device = await ask(room.pin, 'Eva');
  await device.next('waiting');
  const { waiting: [request] } = await waitingOf(leader, 1);
  await fillMembers(room, LIMITS.membersPerRoom);
  leader.send({ type: 'approve', requestId: request.id });
  await refused(device, 'room-full');
  assert.deepEqual(await leader.next('error'), { type: 'error', code: 'room-full' });
  const members = await server.sqlOf('Room', { id: room.id }, "SELECT 1 FROM members WHERE nickname = 'Eva'");
  assert.equal(members.length, 0);
  leader.close();
});

test('sockets that have not said who they are keep nobody out: past their limit the oldest one closes', async () => {
  const room = await createRoom();
  const leader = await lead(room);
  await leader.next('room');
  const { device: anna, welcome } = await letIn(room, leader, 'Anna');
  const waiting = await ask(room.pin, 'Ben');
  await waiting.next('waiting');
  const silent = [];
  for (let i = 0; i < LIMITS.silentSocketsPerRoom; i += 1) silent.push(await connect({ pin: room.pin }));
  // The leader and a member still come back, on a new socket each.
  const back = await lead(room);
  await back.next('room');
  await refused(silent[0], 'room-full');
  const annaBack = await connect({ pin: room.pin });
  annaBack.send({ type: 'rejoin', memberId: welcome.memberId, secret: welcome.secret });
  await annaBack.next('welcome');
  // Whoever said who they are keeps the place, a waiting request too.
  for (let i = 0; i < LIMITS.silentSocketsPerRoom; i += 1) silent.push(await connect({ pin: room.pin }));
  await refused(silent[LIMITS.silentSocketsPerRoom - 1], 'room-full');
  back.send({ type: 'switch', song: 1 });
  for (const device of [leader, anna, back, annaBack]) await device.next('song');
  const { waiting: [request] } = await waitingOf(back, 1);
  back.send({ type: 'reject', requestId: request.id });
  await refused(waiting, 'rejected');
  for (const device of [...silent, leader, anna, back, annaBack]) device.close();
});

test('the leader and a member hold a few sockets each; one more closes their oldest', async () => {
  const room = await createRoom();
  const leader = await lead(room);
  await leader.next('room');
  const { device: first, welcome } = await letIn(room, leader, 'Anna');
  const { device: ben } = await letIn(room, leader, 'Ben');
  const leaders = [leader];
  const annas = [first];
  for (let i = 0; i < LIMITS.socketsPerPerson; i += 1) {
    const again = await lead(room);
    await again.next('room');
    leaders.push(again);
    const anna = await connect({ pin: room.pin });
    anna.send({ type: 'rejoin', memberId: welcome.memberId, secret: welcome.secret });
    await anna.next('welcome');
    annas.push(anna);
  }
  // Not a refusal: the app of a live connection comes back by itself, after a wait.
  assert.deepEqual(await leaders.shift().closed, { code: 1000, reason: 'replaced' });
  assert.deepEqual(await annas.shift().closed, { code: 1000, reason: 'replaced' });
  leaders[0].send({ type: 'switch', song: 1 });
  for (const device of [...leaders, ...annas, ben]) await device.next('song');
  for (const device of [...leaders, ...annas, ben]) device.close();
});

test('messages after a refusal are dropped, and refusals are written at most once a minute', async () => {
  const room = await createRoom();
  const counted = async () => (await server.sqlOf('Room', { id: room.id }, 'SELECT refused_messages, current_song FROM room'))[0];
  const leader = await lead(room);
  await leader.next('room');
  // All sent before the close can reach the device.
  leader.send('x'.repeat(LIMITS.messageBytes + 1));
  for (let i = 0; i < 3 * LIMITS.messagesPerMember; i += 1) leader.send({ type: 'switch', song: 1 });
  await refused(leader, 'too-big');
  assert.deepEqual({ ...await counted() }, { refused_messages: 1, current_song: 0 });
  // More refused sockets within the minute wait in memory and are reported at the end.
  for (let i = 0; i < 3; i += 1) {
    const device = await connect({ pin: room.pin });
    device.send('x'.repeat(LIMITS.messageBytes + 1));
    await refused(device, 'too-big');
  }
  assert.equal((await counted()).refused_messages, 1);
  const back = await lead(room);
  await back.next('room');
  back.send({ type: 'end' });
  await back.closed;
  let stats;
  for (let wait = 0; wait < 50; wait += 1) {
    [stats] = await server.sqlOf('Lobby', LOBBY_NAME, 'SELECT rooms_ended, refused_messages FROM daily_stats WHERE rooms_ended > 0');
    if (stats) break;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  assert.deepEqual({ ...stats }, { rooms_ended: 1, refused_messages: 4 });
});

test('a message past its bytes closes its socket as too big, a first message or a later one', async () => {
  const room = await createRoom();
  const long = 'x'.repeat(LIMITS.messageBytes);
  const device = await connect({ pin: room.pin });
  device.send({ type: 'join', nickname: long });
  await refused(device, 'too-big');
  const leader = await lead(room);
  await leader.next('room');
  leader.send({ type: 'switch', song: 1, padding: long });
  await refused(leader, 'too-big');
});

test('more messages of a socket than its limit in the window close it; the room keeps what came before', async () => {
  const room = await createRoom();
  const leader = await lead(room);
  await leader.next('room');
  // The first message (`lead`) counted too.
  for (let i = 1; i < LIMITS.messagesPerMember; i += 1) leader.send({ type: 'switch', song: i % 2 });
  for (let i = 1; i < LIMITS.messagesPerMember; i += 1) await leader.next('song');
  leader.send({ type: 'switch', song: 0 });
  await refused(leader, 'too-many-tries');
  const [{ current_song: song }] = await server.sqlOf('Room', { id: room.id }, 'SELECT current_song FROM room');
  assert.equal(song, (LIMITS.messagesPerMember - 1) % 2);
  // The leader comes back at once: the limit is the socket's, not the leader's.
  const back = await lead(room);
  assert.equal((await back.next('room')).song, song);
  back.close();
});
