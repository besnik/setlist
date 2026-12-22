// The app's client of the live room (app/src/data/room/; T-219) against the real server in
// Cloudflare's runtime: the two sides speak the same protocol. The client's own rules
// (waits, heartbeat, refusals) are unit tests in tests/app/unit.

import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoom } from '../../../app/src/data/room/room-client.js';
import { connectRoom } from '../../../app/src/data/room/room-connection.js';
import { KEY, startRoomServer } from '../room-sockets.js';
import { setlistFile, songId } from '../room-upload.js';

let server, origin;
before(async () => {
  ({ server } = await startRoomServer());
  origin = (await server.miniflare.ready).origin;
});
after(() => server?.dispose());

const { songs, setlists: [setlist] } = setlistFile(3);

/** Connects as the app; `next(type)` resolves with the next event of a type, in order. */
function connect(pin, who) {
  const events = [];
  const sockets = [];
  const add = (type) => (value) => events.push({ type, value });
  const connection = connectRoom({
    pin, who, onMessage: (message) => events.push({ type: message.type, value: message }), onSetlist: add('setlist'), onOnline: add('online'), onEnd: add('end'),
  }, {
    origin: () => origin,
    open: (url) => { sockets.push(new WebSocket(url)); return sockets.at(-1); },
    onWake: () => () => {},
  });
  async function next(type, matches = () => true) {
    for (const start = Date.now(); Date.now() - start < 5000;) {
      const at = events.findIndex((event) => event.type === type && matches(event.value));
      if (at !== -1) return events.splice(0, at + 1).at(-1).value;
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    throw new Error(`No ${type}; got ${JSON.stringify(events)}`);
  }
  return { connection, next, sockets };
}

test('create, join, receive the setlist, come back, switch and end, all through the app\'s client', async (t) => {
  const room = await createRoom(
    { bandKey: KEY, name: 'Friday gig', roomSetlist: { setlist, songs } },
    { fetch: (path, init) => fetch(origin + path, init) },
  );
  assert.match(room.pin, /^\d{4}$/);

  const leader = connect(room.pin, { type: 'lead', token: room.leaderToken });
  const anna = connect(room.pin, { type: 'join', nickname: 'Anna' });
  t.after(() => { leader.connection.close(); anna.connection.close(); });
  assert.equal((await leader.next('room')).name, 'Friday gig');
  assert.equal((await anna.next('waiting')).name, 'Friday gig');

  const { waiting: [request] } = await leader.next('people', (people) => people.waiting.length === 1);
  leader.connection.send({ type: 'approve', requestId: request.id, canSwitch: true });
  const { memberId, secret } = await anna.next('welcome');
  assert.ok(secret);
  assert.deepEqual((await anna.next('setlist')).songs.map((song) => song.id), [songId(1), songId(2), songId(3)]);

  // The connection is lost, the room moves on, and the member comes back to its song.
  anna.sockets[0].close();
  assert.equal(await anna.next('online'), false);
  leader.connection.send({ type: 'switch', song: 2 });
  assert.equal(await anna.next('online'), true);
  const back = await anna.next('welcome');
  assert.equal(back.memberId, memberId);
  assert.equal(back.song, 2);

  anna.connection.send({ type: 'switch', song: 1 });
  assert.equal((await leader.next('song', ({ song }) => song === 1)).song, 1);

  leader.connection.send({ type: 'end' });
  assert.equal(await anna.next('end'), 'room-ended');
  assert.equal(await leader.next('end'), 'room-ended');
});

test('a PIN of no room and a wrong key are refused with their codes', async () => {
  const lost = connect('1000', { type: 'join', nickname: 'Anna' });
  assert.equal(await lost.next('end'), 'room-not-found');
  await assert.rejects(
    createRoom({ bandKey: 'AAAA-AAAA-AAAA', name: 'x', roomSetlist: { setlist, songs } }, { fetch: (path, init) => fetch(origin + path, init) }),
    { name: 'RoomError', code: 'key-invalid' },
  );
});

// live-room.md, *Join a room*: a waiting device whose connection is lost asks again with
// the same nickname. A connection that dies silently is still open for the room.
test('a waiting request comes back after its connection died without the room noticing', async (t) => {
  const room = await createRoom(
    { bandKey: KEY, name: 'Friday gig', roomSetlist: { setlist, songs } },
    { fetch: (path, init) => fetch(origin + path, init) },
  );
  const sockets = [];
  const events = [];
  let wake;
  const connection = connectRoom({
    pin: room.pin, who: { type: 'join', nickname: 'Anna' },
    onMessage: ({ type }) => events.push(type), onSetlist: () => {}, onOnline: () => {}, onEnd: (code) => events.push(`end ${code}`),
  }, {
    origin: () => origin,
    open: (url) => { sockets.push(new WebSocket(url)); return sockets.at(-1); },
    onWake: (callback) => { wake = callback; return () => {}; },
  });
  const until = async (done) => {
    for (const start = Date.now(); !done() && Date.now() - start < 10_000;) await new Promise((resolve) => setTimeout(resolve, 20));
  };
  t.after(() => { connection.close(); for (const socket of sockets) WebSocket.prototype.close.call(socket); });
  await until(() => events.includes('waiting'));
  // The network is gone under the first socket: nothing of it reaches the room any more.
  Object.assign(sockets[0], { send: () => {}, close: () => {} });
  wake(); // no pong: lost after WAKE_ANSWER_MS, then a new socket
  await until(() => sockets.length === 2 && events.length > 1);
  assert.deepEqual(events, ['waiting', 'waiting']);
});
