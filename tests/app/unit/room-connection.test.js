// The connection to a live room (data/room/room-connection.js; live-room.md, *Join a
// room*, *Following in play mode*, *Security*): who connects, coming back after a lost
// connection, the heartbeat and the ends, with a fake socket and a fake clock. The same
// client against the real server: tests/worker/runtime/app-client.test.js.

import { beforeEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { ANSWER_MS, HEARTBEAT_MS, RETRY_MS, WAKE_ANSWER_MS, connectRoom } from '../../../app/src/data/room/room-connection.js';
import { setlistFile } from '../../worker/room-upload.js';

const JOIN = { type: 'join', nickname: 'Anna' };
const LEAD = { type: 'lead', token: 'the-token' };
const REJOIN = { type: 'rejoin', memberId: 'm1', secret: 'the-secret' };
const WAITING = { type: 'waiting', name: 'Friday gig' };
const WELCOME = { type: 'welcome', memberId: 'm1', nickname: 'Anna', name: 'Friday gig', canSwitch: false, song: 0 };
const ROOM = { type: 'room', pin: '4821', name: 'Friday gig', endsAt: '2026-12-23T18:00:00.000Z', song: 2, locked: false };

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
});

/** A socket of the test: `answer` and `drop` play the server. */
class FakeSocket extends EventTarget {
  readyState = 0;
  sent = [];
  constructor(url) { super(); this.url = url; }
  send(text) { this.sent.push(JSON.parse(text)); }
  close() { this.readyState = 3; }
  accept() { this.readyState = 1; this.dispatchEvent(new Event('open')); }
  answer(message) { this.dispatchEvent(Object.assign(new Event('message'), { data: message instanceof ArrayBuffer ? message : JSON.stringify(message) })); }
  drop(code = 1006, reason = '') { this.readyState = 3; this.dispatchEvent(Object.assign(new Event('close'), { code, reason })); }
}

/** Connects with fakes; `log` holds what the caller learned, `last()` the newest socket. */
function connect(who, { online = true } = {}) {
  const sockets = [];
  const log = [];
  const page = { online, wake: null };
  const connection = connectRoom({
    pin: '4821',
    who,
    onMessage: (message) => log.push(message.type === 'error' ? `error ${message.code}` : message.type),
    onSetlist: (roomSetlist) => log.push(roomSetlist === null ? 'no setlist' : `setlist ${roomSetlist.songs.length}`),
    onOnline: (on) => log.push(on ? 'online' : 'offline'),
    onEnd: (code) => log.push(`end ${code}`),
  }, {
    open: (url) => { sockets.push(new FakeSocket(url)); return sockets.at(-1); },
    origin: () => 'https://setlist.test',
    online: () => page.online,
    onWake: (callback) => { page.wake = callback; return () => { page.wake = null; }; },
  });
  const last = () => sockets.at(-1);
  /** The newest socket opens and the room answers its first message. */
  const answered = (message) => { last().accept(); last().answer(message); };
  return { connection, sockets, log, page, last, answered };
}

test('the address holds the protocol and the PIN, the secret only the first message', () => {
  const { last } = connect(LEAD);
  assert.equal(last().url, 'wss://setlist.test/api/room/socket?v=1&pin=4821');
  assert.deepEqual(last().sent, []);
  last().accept();
  assert.deepEqual(last().sent, [LEAD]);
});

test('a member let in comes back by its id and secret, without asking the leader again', () => {
  const { connection, sockets, log, last, answered } = connect(JOIN);
  answered(WAITING);
  assert.equal(connection.send({ type: 'switch', song: 1 }), false); // only waiting
  last().answer({ ...WELCOME, secret: 'the-secret' });
  last().drop();
  assert.equal(connection.send({ type: 'switch', song: 1 }), false); // offline: a local move
  mock.timers.tick(RETRY_MS[0]);
  assert.equal(sockets.length, 2);
  answered({ ...WELCOME, song: 4 });
  assert.deepEqual(last().sent, [REJOIN, { type: 'setlist' }]); // it was lost with the connection
  assert.equal(connection.send({ type: 'switch', song: 1 }), true);
  assert.deepEqual(log, ['online', 'waiting', 'welcome', 'offline', 'online', 'welcome']);
});

test('the setlist that came is checked and not asked for again', async () => {
  const { log, last, answered } = connect(JOIN);
  answered({ ...WELCOME, secret: 'the-secret' });
  const packed = gzipSync(JSON.stringify(setlistFile(2)));
  last().answer(new Uint8Array(packed).buffer);
  while (!log.includes('setlist 2')) await new Promise((resolve) => setImmediate(resolve));
  last().drop();
  mock.timers.tick(RETRY_MS[0]);
  answered(WELCOME);
  assert.deepEqual(last().sent, [REJOIN]);
});

test('the waits between tries grow to 15 s and start over once the room answered', () => {
  const { sockets, last, answered } = connect(LEAD);
  for (const wait of [...RETRY_MS, RETRY_MS.at(-1)]) {
    const before = sockets.length;
    last().drop();
    mock.timers.tick(wait - 1);
    assert.equal(sockets.length, before, `not before ${wait} ms`);
    mock.timers.tick(1);
    assert.equal(sockets.length, before + 1, `after ${wait} ms`);
  }
  assert.equal(RETRY_MS.at(-1), 15_000);
  answered(ROOM);
  const before = sockets.length;
  last().drop();
  mock.timers.tick(RETRY_MS[0]);
  assert.equal(sockets.length, before + 1);
});

test('a heartbeat keeps the connection; without an answer it is lost', () => {
  const { sockets, log, last, answered } = connect(LEAD);
  answered(ROOM);
  mock.timers.tick(HEARTBEAT_MS);
  assert.deepEqual(last().sent.at(-1), { type: 'ping' });
  last().answer({ type: 'pong' });
  mock.timers.tick(ANSWER_MS);
  assert.deepEqual(log, ['online', 'room']);
  mock.timers.tick(HEARTBEAT_MS - ANSWER_MS); // the second heartbeat, never answered
  mock.timers.tick(ANSWER_MS);
  assert.deepEqual(log, ['online', 'room', 'offline']);
  // What the old socket still says is ignored.
  sockets[0].answer({ type: 'song', song: 1 });
  sockets[0].drop(1000, 'room-ended');
  assert.equal(log.at(-1), 'offline');
});

test('a connection replaced by newer ones of the same person waits long before it tries again, a wake at once', () => {
  for (const who of [LEAD, REJOIN]) {
    const { sockets, log, last, answered, page } = connect(who);
    answered(who === LEAD ? ROOM : WELCOME);
    last().drop(1000, 'replaced');
    assert.equal(log.at(-1), 'offline');
    mock.timers.tick(RETRY_MS.at(-1) - 1);
    assert.equal(sockets.length, 1);
    mock.timers.tick(1);
    assert.equal(sockets.length, 2);
    answered(who === LEAD ? ROOM : WELCOME);
    last().drop(1000, 'replaced');
    page.wake();
    assert.equal(sockets.length, 3);
  }
});

test('a socket that never answers counts as lost', () => {
  const { sockets, last } = connect(REJOIN);
  last().accept();
  mock.timers.tick(ANSWER_MS);
  mock.timers.tick(RETRY_MS[0]);
  assert.equal(sockets.length, 2);
});

test('back on the page or the network: connects at once, and checks an open socket', () => {
  const { sockets, log, page, last, answered } = connect(LEAD);
  last().drop();
  page.wake();
  assert.equal(sockets.length, 2);
  mock.timers.tick(RETRY_MS[0]);
  assert.equal(sockets.length, 2); // the old wait is gone
  page.wake(); // still connecting, on the old network
  assert.equal(sockets.length, 3);
  assert.equal(sockets[1].readyState, 3);
  answered(ROOM);
  page.wake();
  assert.deepEqual(last().sent.at(-1), { type: 'ping' });
  mock.timers.tick(WAKE_ANSWER_MS);
  assert.equal(log.at(-1), 'offline');
});

test('a request to join that never reaches the room ends, it does not try again', () => {
  for (const [online, code] of [[true, 'unavailable'], [false, 'offline']]) {
    const { sockets, log, last } = connect(JOIN, { online });
    last().drop();
    mock.timers.tick(60_000);
    assert.equal(sockets.length, 1);
    assert.deepEqual(log, [`end ${code}`]);
  }
});

test('a waiting request asks again after a lost connection', () => {
  const { sockets, last, answered } = connect(JOIN);
  answered(WAITING);
  last().drop();
  mock.timers.tick(RETRY_MS[0]);
  last().accept();
  // The same device id, so the room replaces the older request.
  const [first] = sockets[0].sent;
  assert.match(first.device, /^[0-9a-f-]{36}$/);
  assert.deepEqual(first, { ...JOIN, device: first.device });
  assert.deepEqual(last().sent, [first]);
});

test('a refusal ends a request to join, whatever its reason', () => {
  for (const code of ['room-full', 'too-many-tries', 'nickname-taken', 'rejected']) {
    const { sockets, log, last } = connect(JOIN);
    last().accept();
    last().answer({ type: 'error', code });
    last().drop(4000, code);
    mock.timers.tick(60_000);
    assert.deepEqual(log, [`end ${code}`]);
    assert.equal(sockets.length, 1);
  }
});

test('whoever comes back tries again after a refusal that passes, and ends after any other', () => {
  for (const code of ['too-many-tries', 'busy', 'room-full', 'unavailable', 'a-newer-code']) {
    const { sockets, last, answered } = connect(REJOIN);
    answered({ type: 'error', code });
    mock.timers.tick(RETRY_MS[0]);
    assert.equal(sockets.length, 2, code);
    last().drop();
  }
  for (const code of ['room-not-found', 'update']) {
    const { log, answered } = connect(REJOIN);
    answered({ type: 'error', code });
    assert.deepEqual(log, [`end ${code}`]);
  }
});

test('leaving, being removed and the end of the room end the connection once', () => {
  for (const [closeCode, reason] of [[1000, 'left'], [1000, 'room-ended'], [4000, 'removed']]) {
    const { connection, sockets, log, page, last, answered } = connect(REJOIN);
    answered(WELCOME);
    if (closeCode === 4000) last().answer({ type: 'error', code: reason });
    last().drop(closeCode, reason);
    mock.timers.tick(60_000);
    assert.deepEqual(log, ['online', 'welcome', `end ${reason}`]);
    assert.equal(sockets.length, 1);
    assert.equal(page.wake, null);
    assert.equal(connection.send({ type: 'leave' }), false);
  }
});

test('an error that answers a message is told and the connection stays', () => {
  const { log, last, answered } = connect(REJOIN);
  answered(WELCOME);
  last().answer({ type: 'error', code: 'not-allowed' });
  assert.deepEqual(log, ['online', 'welcome', 'error not-allowed']);
});

test('close() disconnects silently and for good', () => {
  const { connection, sockets, log, last, answered } = connect(REJOIN);
  answered(WELCOME);
  connection.close();
  assert.equal(last().readyState, 3);
  last().drop();
  mock.timers.tick(60_000);
  assert.equal(sockets.length, 1);
  assert.deepEqual(log, ['online', 'welcome']);
});
