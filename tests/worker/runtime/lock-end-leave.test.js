// Locking, ending and leaving a live room in Cloudflare's runtime (worker/src/room.js;
// T-209): the leader locks the room (new requests and waiting ones are refused, members
// come back), ends it for everybody, removes a member; a member leaves on its own. Real
// WebSockets, as the app will use them, and the tables read as Data Studio does.

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { LOBBY_NAME } from '../../../worker/src/create-room.js';
import { startRoomServer } from '../room-sockets.js';

let server, createRoom, connect, ask, lead, refused, waitingOf, letIn;
before(async () => {
  ({ server, createRoom, connect, ask, lead, refused, waitingOf, letIn } = await startRoomServer());
});
after(() => server?.dispose());

const membersOf = (room) => server.sqlOf('Room', { id: room.id }, 'SELECT nickname FROM members ORDER BY nickname');

/** A member coming back with its id and secret. */
async function rejoin(room, welcome) {
  const device = await connect({ pin: room.pin });
  device.send({ type: 'rejoin', memberId: welcome.memberId, secret: welcome.secret });
  return device;
}

test('a locked room refuses new requests and sends the waiting away; members and the leader come back', async () => {
  const room = await createRoom();
  const leader = await lead(room);
  assert.equal((await leader.next('room')).locked, false);
  const { device: anna, welcome } = await letIn(room, leader, 'Anna');
  const ben = await ask(room.pin, 'Ben');
  await ben.next('waiting');
  await waitingOf(leader, 1);

  leader.send({ type: 'lock', locked: true });
  assert.deepEqual(await leader.next('locked'), { type: 'locked', locked: true });
  await refused(ben, 'room-locked');
  await waitingOf(leader, 0);
  const [stored] = await server.sqlOf('Room', { id: room.id }, 'SELECT locked FROM room');
  assert.equal(stored.locked, 1);
  // Locked first: a taken nickname is refused as locked too, so the room tells nothing of who is in.
  for (const nickname of ['Cyril', 'Anna']) await refused(await ask(room.pin, nickname), 'room-locked');

  anna.close();
  const back = await rejoin(room, welcome);
  assert.equal((await back.next('welcome')).memberId, welcome.memberId);
  leader.close();
  const leaderBack = await lead(room);
  assert.equal((await leaderBack.next('room')).locked, true);

  leaderBack.send({ type: 'lock', locked: false });
  assert.deepEqual(await leaderBack.next('locked'), { type: 'locked', locked: false });
  const dana = await ask(room.pin, 'Dana');
  await dana.next('waiting');
  for (const device of [leaderBack, back, dana]) device.close();
});

test('only the leader locks, removes and ends; a wrong lock or remove is bad-request', async () => {
  const room = await createRoom();
  const leader = await lead(room);
  const { device: eva, welcome } = await letIn(room, leader, 'Eva', true);
  for (const message of [{ type: 'lock', locked: true }, { type: 'end' }, { type: 'remove', memberId: welcome.memberId }]) {
    eva.send(message);
    assert.deepEqual(await eva.next('error'), { type: 'error', code: 'bad-request' }, message.type);
  }
  const fero = await ask(room.pin, 'Fero');
  await fero.next('waiting');
  for (const message of [{ type: 'leave' }, { type: 'end' }, { type: 'lock', locked: true }]) {
    fero.send(message);
    assert.deepEqual(await fero.next('error'), { type: 'error', code: 'bad-request' }, message.type);
  }
  for (const message of [{ type: 'lock' }, { type: 'lock', locked: 'yes' }, { type: 'remove' }, { type: 'remove', memberId: 7 }]) {
    leader.send(message);
    assert.deepEqual(await leader.next('error'), { type: 'error', code: 'bad-request' }, JSON.stringify(message));
  }
  // The leader is no member: it cannot leave its own room (it ends it).
  leader.send({ type: 'leave' });
  assert.deepEqual(await leader.next('error'), { type: 'error', code: 'bad-request' });
  // A member the room does not know is ignored; the leader's list says who is in.
  leader.send({ type: 'remove', memberId: crypto.randomUUID() });
  assert.equal((await leader.latest('people', () => true)).members.length, 1);
  const [stored] = await server.sqlOf('Room', { id: room.id }, 'SELECT locked FROM room');
  assert.equal(stored.locked, 0);
  assert.deepEqual(await membersOf(room), [{ nickname: 'Eva' }]);
  for (const device of [leader, eva, fero]) device.close();
});

test('the leader ends the room for everybody: every socket closes, the room is deleted, the PIN is free', async () => {
  const room = await createRoom();
  const leader = await lead(room);
  await leader.next('room');
  const { device: gabi } = await letIn(room, leader, 'Gabi');
  const hana = await ask(room.pin, 'Hana');
  await hana.next('waiting');
  leader.send({ type: 'end' });
  for (const device of [leader, gabi, hana]) assert.equal((await device.closed).reason, 'room-ended');
  assert.deepEqual(await server.sqlOf('Lobby', LOBBY_NAME, 'SELECT pin FROM rooms WHERE pin = ?', room.pin), []);
  const tables = await server.sqlOf('Room', { id: room.id }, "SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('room', 'members')");
  assert.deepEqual(tables, []);
  await refused(await connect({ pin: room.pin }), 'room-not-found');
});

test('a member leaves: its socket closes, the leader sees it gone, its secret no longer lets it back', async () => {
  const room = await createRoom();
  const leader = await lead(room);
  const { device: ida, welcome } = await letIn(room, leader, 'Ida');
  const { device: jan } = await letIn(room, leader, 'Jan');
  ida.send({ type: 'leave' });
  assert.deepEqual(await ida.closed, { code: 1000, reason: 'left' });
  const people = await leader.latest('people', (list) => list.members.length === 1);
  assert.deepEqual(people.members.map((member) => member.nickname), ['Jan']);
  await jan.latest('people', (list) => list.members.length === 1);
  assert.deepEqual(await membersOf(room), [{ nickname: 'Jan' }]);
  await refused(await rejoin(room, welcome), 'room-not-found');
  // The nickname is free again: the same person may ask anew.
  const again = await ask(room.pin, 'Ida');
  await again.next('waiting');
  for (const device of [leader, jan, again]) device.close();
});

test('the leader removes a member: its sockets are told and closed, its secret no longer lets it back', async () => {
  const room = await createRoom();
  const leader = await lead(room);
  const { device: karol, welcome } = await letIn(room, leader, 'Karol', true);
  // A second socket of the same member (e.g. a reconnect before the old one closed) goes too.
  const second = await rejoin(room, welcome);
  await second.next('welcome');
  const { device: lea } = await letIn(room, leader, 'Lea');
  leader.send({ type: 'remove', memberId: welcome.memberId });
  await refused(karol, 'removed');
  await refused(second, 'removed');
  const people = await leader.latest('people', (list) => list.members.length === 1);
  assert.deepEqual(people.members.map((member) => member.nickname), ['Lea']);
  assert.deepEqual(await membersOf(room), [{ nickname: 'Lea' }]);
  await refused(await rejoin(room, welcome), 'room-not-found');
  for (const device of [leader, lea]) device.close();
});
