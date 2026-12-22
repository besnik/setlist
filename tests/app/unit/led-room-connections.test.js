// The live connections to the rooms this device leads (data/room/led-room-connections.js;
// live-room.md, *Letting people in*; T-222): what the screens learn, one connection for all
// of them, and its end — with a fake socket. Storage is missing here, as where a browser
// refuses it: a new room is then kept in memory (data/led-rooms-repository.js).

import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { answerRequest, endLedRoom, followLedRoom, leaveLedRooms, sendToLedRoom, switchLedRoom } from '../../../app/src/data/room/led-room-connections.js';
import { getLedRoom, listLedRooms, saveLedRoom, setLedSongTranspose } from '../../../app/src/data/led-rooms-repository.js';

const TIME = '2026-12-22T18:04:00.000Z';
const times = { createdAt: TIME, updatedAt: TIME };
const roomOf = (pin, hours = 24) => ({
  pin, name: 'Friday gig', endsAt: new Date(Date.now() + hours * 3_600_000).toISOString(), leaderToken: `token-${pin}`,
  setlist: { id: 's', name: 'Gig', songIds: ['a'], ...times },
  songs: [{ id: 'a', title: 'A', artist: '', key: '', format: 'chordpro', notation: 'international', text: '[C]la', ...times }],
});
const ANNA = { id: 'm1', nickname: 'Anna', online: true, canSwitch: false };
const ZUZKA = { id: 'r1', nickname: 'Zuzka' };
const PEOPLE = { type: 'people', leaderOnline: true, waiting: [ZUZKA], members: [ANNA] };

afterEach(leaveLedRooms);

class FakeSocket extends EventTarget {
  readyState = 1;
  sent = [];
  send(text) { this.sent.push(JSON.parse(text)); }
  close() { this.readyState = 3; }
  answer(message) { this.dispatchEvent(Object.assign(new Event('message'), { data: JSON.stringify(message) })); }
  drop(code, reason) { this.readyState = 3; this.dispatchEvent(Object.assign(new Event('close'), { code, reason })); }
}

/** Follows a room with fakes; `answered` has the room answer the leader. */
function follow(room, listener = () => {}) {
  const sockets = [];
  const parts = { open: () => { sockets.push(new FakeSocket()); return sockets.at(-1); }, origin: () => 'https://setlist.test', online: () => true, onWake: () => () => {} };
  const followed = followLedRoom(room, listener, parts);
  const answered = () => {
    sockets[0].dispatchEvent(new Event('open'));
    sockets[0].answer({ type: 'room', pin: room.pin, name: room.name, endsAt: room.endsAt, song: 0, locked: false });
    sockets[0].answer(PEOPLE);
  };
  return { ...followed, sockets, answered };
}

test('the screens learn who waits and who is in, over one connection that stays between them', () => {
  const room = roomOf('4821');
  const states = [];
  const first = follow(room, (state) => states.push(state));
  assert.equal(first.state.status, 'connecting');
  first.answered();
  assert.deepEqual(first.sockets[0].sent, [{ type: 'lead', token: 'token-4821' }]);
  assert.deepEqual(states.at(-1), { status: 'online', code: null, waiting: [ZUZKA], members: [ANNA], song: 0, locked: false });

  first.stop();
  const second = follow(room);
  assert.equal(second.sockets.length, 0, 'no second connection');
  assert.deepEqual(second.state.waiting, [ZUZKA], 'the state is there at once');
  const heard = states.length;
  first.sockets[0].answer({ ...PEOPLE, waiting: [] });
  assert.equal(states.length, heard, 'a stopped listener hears nothing');
});

test('what the leader does is sent only while connected, and a refusal reaches the screen', () => {
  const room = roomOf('4821');
  const refusals = [];
  const { sockets, answered } = follow(room, (_state, refusal) => refusals.push(refusal));
  assert.equal(sendToLedRoom(room, { type: 'reject', requestId: 'r1' }), false);
  answered();
  assert.equal(sendToLedRoom(room, { type: 'reject', requestId: 'r1' }), true);
  assert.deepEqual(sockets[0].sent.at(-1), { type: 'reject', requestId: 'r1' });
  sockets[0].answer({ type: 'error', code: 'room-full' });
  assert.equal(refusals.at(-1), 'room-full');
  assert.equal(sendToLedRoom(roomOf('9999'), { type: 'reject', requestId: 'r1' }), false, 'a room nobody follows');
});

test('a lost connection keeps the members and forgets who waited', () => {
  let state;
  const { sockets, answered } = follow(roomOf('4821'), (now) => { state = now; });
  answered();
  sockets[0].drop(1006, '');
  assert.deepEqual(state, { status: 'offline', code: null, waiting: [], members: [ANNA], song: 0, locked: false });
});

test('the song is the room\'s; a switch shows at once and only while connected', () => {
  const room = roomOf('4821');
  let state;
  const { sockets, answered } = follow(room, (now) => { state = now; });
  assert.equal(switchLedRoom(room, 1), false);
  answered();
  assert.equal(switchLedRoom(room, 1), true);
  assert.equal(state.song, 1);
  assert.deepEqual(sockets[0].sent.at(-1), { type: 'switch', song: 1 });
  switchLedRoom(room, 2);
  sockets[0].answer({ type: 'song', song: 1 });
  assert.equal(state.song, 2, 'the first switch, confirmed late, does not move back');
  sockets[0].answer({ type: 'song', song: 2 });
  sockets[0].answer({ type: 'song', song: 0 });
  assert.equal(state.song, 0, 'a member with the right switched');
});

test('an answered request no longer waits, unless the connection is lost before the room confirms it', () => {
  const room = roomOf('4821');
  let state;
  const { sockets, answered } = follow(room, (now) => { state = now; });
  const answer = /** @type {const} */ ({ type: 'approve', requestId: 'r1', canSwitch: false });
  assert.equal(answerRequest(room, answer), false);
  answered();
  assert.equal(answerRequest(room, answer), true);
  assert.deepEqual(sockets[0].sent.at(-1), answer);
  assert.deepEqual(state.waiting, []);
  sockets[0].answer(PEOPLE); // sent before the room got the answer
  assert.deepEqual(state.waiting, []);
  sockets[0].answer({ ...PEOPLE, waiting: [] });
  sockets[0].answer(PEOPLE);
  assert.deepEqual(state.waiting, [ZUZKA], 'the room let go of the request, so this is a new one');
});

test('a transposition stays with the room, and goes on without storage after its end', async () => {
  const room = roomOf('4821');
  await saveLedRoom(room);
  assert.equal((await setLedSongTranspose(room, 'a', 3)).transpose, 3);
  assert.equal((await getLedRoom('4821')).songs[0].transpose, 3);
  assert.equal(await setLedSongTranspose(room, 'gone', 3), null);
});

test('a room that cannot be reached at first is offline, not connecting for ever', () => {
  let state;
  const { sockets } = follow(roomOf('4821'), (now) => { state = now; });
  sockets[0].drop(1006, '');
  assert.equal(state.status, 'offline');
});

test('a room that ended is forgotten; one this app is too old for is kept', async () => {
  for (const [reason, kept] of [['room-ended', false], ['update', true]]) {
    const room = roomOf('4821');
    await saveLedRoom(room);
    let state;
    const { sockets, answered } = follow(room, (now) => { state = now; });
    answered();
    sockets[0].drop(reason === 'update' ? 4000 : 1000, reason);
    assert.equal(state.status, 'ended', reason);
    assert.equal(state.code, reason);
    assert.equal(await getLedRoom('4821') !== null, kept, reason);
  }
});

test('Lock is what the room says, also after coming back to it', () => {
  let state;
  const { sockets, answered } = follow(roomOf('4821'), (now) => { state = now; });
  answered();
  sockets[0].answer({ type: 'locked', locked: true });
  assert.equal(state.locked, true);
  sockets[0].answer({ type: 'room', pin: '4821', name: 'Friday gig', endsAt: TIME, song: 0, locked: false });
  assert.equal(state.locked, false);
});

test('a room the leader ends is forgotten before the screens hear of it, and needs no line', async () => {
  const room = roomOf('4821');
  assert.equal(endLedRoom(room), false, 'not connected');
  await saveLedRoom(room);
  let kept;
  const ended = new Promise((resolve) => {
    const { sockets, answered } = follow(room, (now) => {
      if (now.status === 'ended') { kept = getLedRoom('4821'); resolve(now); }
    });
    answered();
    assert.equal(endLedRoom(room), true);
    assert.deepEqual(sockets[0].sent.at(-1), { type: 'end' });
    sockets[0].drop(1000, 'room-ended');
  });
  assert.equal((await ended).code, 'left');
  assert.equal(await kept, null);
});

test('an end whose confirmation got lost is still the leader\'s own', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const room = roomOf('4821');
  const ended = new Promise((resolve) => {
    const { sockets, answered } = follow(room, (now) => { if (now.status === 'ended') resolve(now); });
    answered();
    endLedRoom(room);
    sockets[0].drop(1006, '');
    t.mock.timers.tick(1000); // the next try
    sockets[1].drop(4000, 'room-not-found');
  });
  assert.equal((await ended).code, 'left');
});

test('an end that got lost with the connection does not hide a later end', async () => {
  const room = roomOf('4821');
  let state;
  const { sockets, answered } = follow(room, (now) => { state = now; });
  answered();
  endLedRoom(room);
  sockets[0].answer({ type: 'room', pin: '4821', name: 'Friday gig', endsAt: TIME, song: 0, locked: false }); // back in the room
  sockets[0].drop(1000, 'room-ended');
  assert.equal(state.code, 'room-ended');
});

test('storage refused: the room is kept while the app is open, until its end or Reset data', async () => {
  await saveLedRoom(roomOf('4821'));
  await saveLedRoom(roomOf('5000', 12));
  await saveLedRoom(roomOf('6000', -1));
  assert.deepEqual((await listLedRooms()).map(({ pin }) => pin), ['5000', '4821'], 'the oldest first, without the one that is over');
  assert.equal(await getLedRoom('6000'), null);
  await assert.rejects(saveLedRoom({ ...roomOf('7000'), songs: [] }), TypeError);

  const { sockets } = follow(roomOf('4821'));
  leaveLedRooms();
  assert.equal(sockets[0].readyState, 3, 'disconnected');
  assert.deepEqual(await listLedRooms(), []);
});
