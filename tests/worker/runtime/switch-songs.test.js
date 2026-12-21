// Switching songs in a live room in Cloudflare's runtime (worker/src/room.js; T-208): an
// approved member gets the room's setlist, the leader and members with the right move the
// current song and everyone in follows, the leader gives and takes the right. Real
// WebSockets, as the app will use them, and the tables read as Data Studio does.

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import { songId } from '../room-upload.js';
import { startRoomServer } from '../room-sockets.js';

let server, createRoom, connect, ask, lead, waitingOf;
before(async () => {
  ({ server, createRoom, connect, ask, lead, waitingOf } = await startRoomServer());
});
after(() => server?.dispose());

/** Lets a device in: it asks with a nickname, the leader approves it (with the right or not). */
async function letIn(room, leader, nickname, canSwitch) {
  const device = await ask(room.pin, nickname);
  await device.next('waiting');
  const people = await leader.latest('people', (list) => list.waiting.some((request) => request.nickname === nickname));
  const { id } = people.waiting.find((request) => request.nickname === nickname);
  leader.send({ type: 'approve', requestId: id, ...(canSwitch === undefined ? {} : { canSwitch }) });
  const welcome = await device.next('welcome');
  return { device, welcome };
}

/** The Setlist file of a binary message. */
const fileOf = (message) => JSON.parse(gunzipSync(message.bytes).toString('utf8'));

const currentSong = async (room) => (await server.sqlOf('Room', { id: room.id }, 'SELECT current_song FROM room'))[0].current_song;

test('a member let in gets the room\'s setlist, at the room\'s current song, without the right to switch', async () => {
  const room = await createRoom('Friday gig', { songs: 3 });
  const leader = await lead(room);
  await leader.next('room');
  const { device: anna, welcome } = await letIn(room, leader, 'Anna');
  assert.equal(welcome.canSwitch, false);
  assert.equal(welcome.song, 0);
  // The setlist comes right after the welcome, as the room keeps it.
  const setlist = await anna.next('binary');
  const file = fileOf(setlist);
  assert.equal(file.app, 'setlist');
  assert.deepEqual(file.setlists[0].songIds, [songId(1), songId(2), songId(3)]);
  assert.deepEqual(file.songs.map((song) => song.id), [songId(1), songId(2), songId(3)]);
  const [stored] = await server.sqlOf('Room', { id: room.id }, 'SELECT setlist_gz, song_count, current_song FROM room');
  assert.deepEqual(setlist.bytes, new Uint8Array(stored.setlist_gz));
  assert.equal(stored.song_count, 3);
  assert.equal(stored.current_song, 0);
  const people = await leader.latest('people', (list) => list.members.length === 1);
  assert.deepEqual(people.members, [{ id: welcome.memberId, nickname: 'Anna', online: true, canSwitch: false }]);
  leader.close();
  anna.close();
});

test('the leader can let a member in with the right to switch', async () => {
  const room = await createRoom();
  const leader = await lead(room);
  const { device: ben, welcome } = await letIn(room, leader, 'Ben', true);
  assert.equal(welcome.canSwitch, true);
  const people = await leader.latest('people', (list) => list.members.length === 1);
  assert.equal(people.members[0].canSwitch, true);
  const [member] = await server.sqlOf('Room', { id: room.id }, 'SELECT can_switch FROM members');
  assert.equal(member.can_switch, 1);
  leader.close();
  ben.close();
});

test('the leader switches songs: the room keeps it and everyone in follows, the waiting do not', async () => {
  const room = await createRoom('Friday gig', { songs: 5 });
  const leader = await lead(room);
  await leader.next('room');
  const { device: cyril } = await letIn(room, leader, 'Cyril');
  const { device: dana } = await letIn(room, leader, 'Dana', true);
  const eva = await ask(room.pin, 'Eva');
  await eva.next('waiting');

  leader.send({ type: 'switch', song: 3 });
  for (const device of [leader, cyril, dana]) assert.deepEqual(await device.next('song'), { type: 'song', song: 3 });
  assert.equal(await currentSong(room), 3);
  // The waiting device learns nothing of the room: its next message is its own answer.
  eva.send({ type: 'switch', song: 1 });
  assert.deepEqual(await eva.next('error'), { type: 'error', code: 'bad-request' });
  assert.ok(!eva.pending().includes('song'));

  // Whoever comes in or back starts at the room's current song.
  const people = await waitingOf(leader, 1);
  leader.send({ type: 'approve', requestId: people.waiting[0].id });
  assert.equal((await eva.next('welcome')).song, 3);
  leader.close();
  const back = await lead(room);
  assert.equal((await back.next('room')).song, 3);
  for (const device of [back, cyril, dana, eva]) device.close();
});

test('a member without the right cannot move the room; the leader gives and takes the right', async () => {
  const room = await createRoom('Friday gig', { songs: 4 });
  const leader = await lead(room);
  const { device: fero, welcome } = await letIn(room, leader, 'Fero');
  fero.send({ type: 'switch', song: 2 });
  assert.deepEqual(await fero.next('error'), { type: 'error', code: 'not-allowed' });
  assert.equal(await currentSong(room), 0);

  leader.send({ type: 'can-switch', memberId: welcome.memberId, canSwitch: true });
  assert.deepEqual(await fero.next('right'), { type: 'right', canSwitch: true });
  await leader.latest('people', (list) => list.members[0]?.canSwitch === true);
  fero.send({ type: 'switch', song: 2 });
  assert.deepEqual(await leader.next('song'), { type: 'song', song: 2 });
  assert.deepEqual(await fero.next('song'), { type: 'song', song: 2 });

  leader.send({ type: 'can-switch', memberId: welcome.memberId, canSwitch: false });
  assert.deepEqual(await fero.next('right'), { type: 'right', canSwitch: false });
  await leader.latest('people', (list) => list.members[0]?.canSwitch === false);
  fero.send({ type: 'switch', song: 1 });
  assert.deepEqual(await fero.next('error'), { type: 'error', code: 'not-allowed' });
  assert.equal(await currentSong(room), 2);

  // A member coming back gets its right as it is now.
  leader.send({ type: 'can-switch', memberId: welcome.memberId, canSwitch: true });
  await fero.next('right');
  fero.close();
  const back = await connect({ pin: room.pin });
  back.send({ type: 'rejoin', memberId: welcome.memberId, secret: welcome.secret });
  assert.equal((await back.next('welcome')).canSwitch, true);
  leader.close();
  back.close();
});

test('the room never waits for the leader: a member with the right switches while the leader is offline', async () => {
  const room = await createRoom('Friday gig', { songs: 3 });
  const leader = await lead(room);
  const { device: gabi } = await letIn(room, leader, 'Gabi', true);
  const { device: hana } = await letIn(room, leader, 'Hana');
  leader.close();
  await hana.latest('people', (list) => !list.leaderOnline);
  gabi.send({ type: 'switch', song: 2 });
  assert.deepEqual(await hana.next('song'), { type: 'song', song: 2 });
  const back = await lead(room);
  assert.equal((await back.next('room')).song, 2);
  for (const device of [back, gabi, hana]) device.close();
});

test('a member coming back gets no setlist unless it asks; anyone in may ask for it', async () => {
  const room = await createRoom();
  const leader = await lead(room);
  const { device: ida, welcome } = await letIn(room, leader, 'Ida');
  const first = await ida.next('binary');
  ida.close();
  const back = await connect({ pin: room.pin });
  back.send({ type: 'rejoin', memberId: welcome.memberId, secret: welcome.secret });
  await back.next('welcome');
  // The room sends `people` after the welcome: whatever came before it has come.
  await back.next('people');
  assert.ok(!back.pending().includes('binary'));
  back.send({ type: 'setlist' });
  assert.deepEqual((await back.next('binary')).bytes, first.bytes);
  leader.send({ type: 'setlist' });
  assert.deepEqual((await leader.next('binary')).bytes, first.bytes);
  // A device that is not in gets no setlist.
  const jan = await ask(room.pin, 'Jan');
  await jan.next('waiting');
  jan.send({ type: 'setlist' });
  assert.deepEqual(await jan.next('error'), { type: 'error', code: 'bad-request' });
  for (const device of [leader, back, jan]) device.close();
});

test('wrong switching messages are answered bad-request and change nothing', async () => {
  const room = await createRoom('Friday gig', { songs: 2 });
  const leader = await lead(room);
  const { device: karol, welcome } = await letIn(room, leader, 'Karol', true);
  for (const song of [2, -1, 1.5, '1', null, undefined]) {
    leader.send({ type: 'switch', song });
    assert.deepEqual(await leader.next('error'), { type: 'error', code: 'bad-request' }, String(song));
  }
  for (const message of [
    { type: 'can-switch', memberId: welcome.memberId, canSwitch: 'yes' },
    { type: 'can-switch', memberId: welcome.memberId },
    { type: 'can-switch', canSwitch: true },
  ]) {
    leader.send(message);
    assert.deepEqual(await leader.next('error'), { type: 'error', code: 'bad-request' }, JSON.stringify(message));
  }
  // Only the leader gives the right; a member's can-switch or approve is a wrong message.
  karol.send({ type: 'can-switch', memberId: welcome.memberId, canSwitch: false });
  assert.deepEqual(await karol.next('error'), { type: 'error', code: 'bad-request' });
  // A right for a member the room does not know changes nothing; the leader's list says who is in.
  leader.send({ type: 'can-switch', memberId: crypto.randomUUID(), canSwitch: true });
  assert.equal((await leader.latest('people', () => true)).members.length, 1);
  // An approve with a wrong right lets nobody in.
  const lea = await ask(room.pin, 'Lea');
  const people = await waitingOf(leader, 1);
  leader.send({ type: 'approve', requestId: people.waiting[0].id, canSwitch: 'yes' });
  assert.deepEqual(await leader.next('error'), { type: 'error', code: 'bad-request' });
  assert.equal(lea.pending().includes('welcome'), false);
  assert.equal(await currentSong(room), 0);
  const [member] = await server.sqlOf('Room', { id: room.id }, 'SELECT can_switch FROM members');
  assert.equal(member.can_switch, 1);
  for (const device of [leader, karol, lea]) device.close();
});
