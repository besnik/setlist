// Protection against abuse in Cloudflare's runtime (worker/src/room.js, lobby.js; T-210):
// a full room refuses new requests and the leader's approve, a room holds at most its
// sockets, and a message too long or too many messages close their socket. Real
// WebSockets, as the app will use them; members are put into the table directly where
// their number, not their joining, is what a test is about.

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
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

test('a room holds at most its open sockets; one more is refused as full', async () => {
  const room = await createRoom();
  const sockets = [];
  for (let i = 0; i < LIMITS.socketsPerRoom; i += 1) sockets.push(await connect({ pin: room.pin }));
  await refused(await connect({ pin: room.pin }), 'room-full');
  sockets.pop().close();
  // Its close reaches the room; then a place is free.
  sockets[0].send({ type: 'join', nickname: 'Sync' });
  await sockets[0].next('waiting');
  const another = await connect({ pin: room.pin });
  another.send({ type: 'join', nickname: 'Another' });
  await another.next('waiting');
  for (const socket of [...sockets, another]) socket.close();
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
