// Live rooms over real WebSockets for the server's runtime tests (worker/src/join-room.js,
// room.js; T-207–T-209): a server with one band access key, rooms created over HTTP as
// the leader's app creates them, and sockets that keep what they receive. A binary
// message (the room's setlist) is kept as `{ type: 'binary', bytes }`.

import assert from 'node:assert/strict';
import { BAND_KEY_HEADER, hashKey } from '../../worker/src/band-key.js';
import { LOBBY_NAME } from '../../worker/src/create-room.js';
import { REFUSED } from '../../worker/src/messages.js';
import { PROTOCOL, PROTOCOL_HEADER } from '../../worker/src/router.js';
import { setlistFile, uploadBody } from './room-upload.js';
import { startServer } from './server.js';

/** The band access key of the tests' server. */
export const KEY = 'K7QF-2MZD-9XPA';

/**
 * Starts a server whose Lobby knows KEY, with the helpers of a test on its rooms.
 * The caller disposes `server` when done.
 * @param {Parameters<typeof startServer>[0]} [options] options of `startServer`, e.g. secrets
 */
export async function startRoomServer(options) {
  const server = await startServer(options);
  const lobby = (await server.miniflare.getDurableObjectNamespace('LOBBY')).getByName(LOBBY_NAME);
  await lobby.addKey(await hashKey(KEY), 'K-001');

  /**
   * Creates a room of `songs` songs over HTTP, as the leader's app. Unless `keep`, it
   * first forgets the key's earlier rooms and counts of today, so each test stays below
   * the key's limits.
   */
  async function createRoom(name = 'Friday gig', { keep = false, songs = 2, key = KEY } = {}) {
    if (!keep) await server.sqlOf('Lobby', LOBBY_NAME, 'DELETE FROM rooms; DELETE FROM daily_stats');
    const response = await server.fetch('/api/room/create', {
      method: 'POST',
      headers: { [PROTOCOL_HEADER]: String(PROTOCOL), [BAND_KEY_HEADER]: key, 'content-type': 'application/gzip' },
      body: await uploadBody({ name, file: setlistFile(songs) }),
    });
    assert.equal(response.status, 201);
    const room = await response.json();
    const [entry] = await server.sqlOf('Lobby', LOBBY_NAME, 'SELECT room_id FROM rooms WHERE pin = ?', room.pin);
    return { ...room, id: entry.room_id };
  }

  /**
   * Opens a socket and keeps what it receives: `next(type)` waits for the next message of
   * a type (others are skipped), `closed` resolves with the close's code and reason.
   * The socket comes from an address of its own unless `address` is given.
   */
  async function connect({ pin, v = String(PROTOCOL), address }) {
    const query = new URLSearchParams({ v, ...(pin === undefined ? {} : { pin }) });
    const headers = { upgrade: 'websocket', ...(address === undefined ? {} : { 'cf-connecting-ip': address }) };
    const response = await server.fetch(`/api/room/socket?${query}`, { headers });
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
    socket.addEventListener('message', (event) => {
      inbox.push(typeof event.data === 'string' ? JSON.parse(event.data) : { type: 'binary', bytes: new Uint8Array(event.data) });
      deliver();
    });
    socket.addEventListener('close', (event) => closedWith({ code: event.code, reason: event.reason }));
    socket.accept();
    const waitFor = (type) => new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`No message ${type}; got ${JSON.stringify(inbox)}`)), 3000);
      waiters.push({ type, resolve: (message) => { clearTimeout(timer); resolve(message); } });
      deliver();
    });
    return {
      socket,
      closed,
      send: (message) => socket.send(typeof message === 'string' ? message : JSON.stringify(message)),
      raw: () => new Promise((resolve) => socket.addEventListener('message', (event) => resolve(event.data), { once: true })),
      /** The oldest message of a type that has come and is not taken yet, else the next one. */
      next: waitFor,
      /** The first message of a type that matches `until`; the ones before it are skipped. */
      latest: async (type, until) => {
        for (;;) {
          const message = await waitFor(type);
          if (until(message)) return message;
        }
      },
      /** The types of the messages that came and are not taken yet. */
      pending: () => inbox.map((message) => message.type),
      close: () => socket.close(1000),
    };
  }

  /** A socket that asked to join with a nickname. */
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

  /** The leader's list of people once it has `count` waiting requests. */
  const waitingOf = (leader, count) => leader.latest('people', (people) => people.waiting.length === count);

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

  return { server, createRoom, connect, ask, lead, refused, waitingOf, letIn };
}
