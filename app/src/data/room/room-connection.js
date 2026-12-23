// The connection of this device to a live room (live-room.md, *Join a room*, *Following
// in play mode*; the server reference, "WebSocket messages"): one WebSocket at a time,
// and a new one whenever it is lost, without asking the user.
//
//   connecting ──first answer──▶ online ──lost──▶ waits 1, 2, 4, 8, 15, 15… s ──▶ connecting
//        └───────────── refused, removed, left, the room ended ─────────────▶ ended
//
// - The first message of every socket says who connects (`who`). Once the leader let the
//   device in, that is the member's id and secret, so a member comes back by itself.
// - A connection can die silently (a phone with its screen off, a change of Wi-Fi). So
//   every message the app waits for has a deadline: the first answer, and the answer to
//   the heartbeat sent every 20 s. Past it the socket counts as lost.
// - When the page is visible again or the network comes or goes, a lost connection is
//   tried at once, and an open socket is checked with a ping.
// - Whoever comes back is told where the room is now (`welcome`, `room`: the current song).
//
// The secrets go only into the first message, never into the address, an error or a log.
// The browser's parts can be passed in, so tests run without a browser.

import { PING, PROTOCOL, REFUSED, REPLACED, readRoomMessage } from '../../domain/room-protocol.js';
import { knownCode } from './room-error.js';
import { unpackSetlist } from './room-packing.js';

/** The waits before the next tries to connect; the last one repeats. */
export const RETRY_MS = Object.freeze([1000, 2000, 4000, 8000, 15_000]);
/** The time between two heartbeats. */
export const HEARTBEAT_MS = 20_000;
/** The longest wait for the first answer of a socket and for the answer to a heartbeat. */
export const ANSWER_MS = 10_000;
/** The same after a wake (onWake): the shown song may be old, or the network just went. */
export const WAKE_ANSWER_MS = 5000;

/** The reasons of a normal close (1000) that end the connection for good. */
const ENDINGS = new Set(['left', 'room-ended']);

/**
 * Refusals that pass: whoever is already in the room (a member, the leader) tries again.
 * E.g. `too-many-tries` also hits them when somebody on the same Wi-Fi mistyped PINs.
 */
const PASSING = new Set(['room-full', 'too-many-tries', 'busy', 'unavailable']);

/** Errors that answer a message of this device and leave the socket open. */
const ANSWERS = new Set(['bad-request', 'not-allowed', 'room-full']);

/** The messages that answer the first one: the device reached the room. */
const FIRST_ANSWERS = new Set(['waiting', 'welcome', 'room']);

const BROWSER_PARTS = {
  /** @type {(url: string) => WebSocket} */
  open: (url) => new WebSocket(url),
  origin: () => location.origin,
  online: () => globalThis.navigator?.onLine !== false,
  /**
   * Calls back when the page is visible again, or the network returns or goes.
   * @param {() => void} callback
   * @returns {() => void} stops it
   */
  onWake(callback) {
    const visible = () => { if (document.visibilityState === 'visible') callback(); };
    document.addEventListener('visibilitychange', visible);
    window.addEventListener('online', callback);
    window.addEventListener('offline', callback);
    return () => {
      document.removeEventListener('visibilitychange', visible);
      window.removeEventListener('online', callback);
      window.removeEventListener('offline', callback);
    };
  },
};

/**
 * Who connects, the first message of the socket: a device that asks to join, a member
 * that comes back, or the leader.
 * @typedef {{ type: 'join', nickname: string } | { type: 'rejoin', memberId: string, secret: string } | { type: 'lead', token: string }} Who
 */

/**
 * What the caller learns; none is called after `onEnd` or `close()`.
 * @typedef {object} RoomListener
 * @property {(message: import('../../domain/room-protocol.js').RoomMessage) => void} onMessage
 *   every message of the room. The first `welcome` holds the member's id and secret: the
 *   caller keeps them to come back after a restart (`rejoin`). An `error` answers a message
 *   of this device (`not-allowed`, `bad-request`, `room-full` after `approve`)
 * @property {(roomSetlist: import('./room-packing.js').RoomSetlist | null) => void} onSetlist
 *   the room's setlist, checked; null when it could not be read. Unpacking takes a moment:
 *   later messages (e.g. `song`) may come before it
 * @property {(online: boolean) => void} onOnline true when the room answered (also a
 *   waiting request), false when the connection was lost,
 *   or could not be made at first, and the app tries again
 * @property {(code: string) => void} onEnd the connection ended for good: `left`,
 *   `room-ended` or a code of ROOM_ERROR_CODES (room-error.js)
 */

/**
 * @typedef {object} RoomConnection
 * @property {(message: { type: string, [field: string]: unknown }) => boolean} send sends a
 *   message to the room; false when this device is not in the room now, and nothing is
 *   sent later
 * @property {() => void} close disconnects without leaving the room: a member stays a
 *   member, a request to join is gone
 */

/**
 * Connects to a room and stays connected until the end.
 * @param {{ pin: string, who: Who } & RoomListener} room
 * @param {Partial<typeof BROWSER_PARTS>} [parts]
 * @returns {RoomConnection}
 */
export function connectRoom({ pin, who, onMessage, onSetlist, onOnline, onEnd }, parts = {}) {
  const browser = { ...BROWSER_PARTS, ...parts };
  const address = `${browser.origin().replace(/^http/, 'ws')}/api/room/socket?${new URLSearchParams({ v: String(PROTOCOL), pin })}`;
  // A request that asks again names its device by a random id, so the room lets go of the
  // older request of a socket it may still take for open (its nickname would be taken).
  /** @type {Who & { device?: string }} */
  let me = who.type === 'join' ? { ...who, device: crypto.randomUUID() } : who;
  /** @type {WebSocket | null} the socket in use; events of an older one are ignored */
  let socket = null;
  let online = false; // the room answered this socket
  let toldLost = false; // the caller knows that the app is trying again
  let inside = false; // and this device is in: the leader or a member, not a waiting one
  let reached = false; // the room answered at least once
  let setlistDue = false; // let in, but the setlist has not come yet
  let ended = false;
  let tries = 0;
  let retry, heartbeat, deadline; // timers

  const stopWaking = browser.onWake(wake);
  open();
  return { send, close };

  function open() {
    retry = undefined;
    const opened = browser.open(address);
    socket = opened;
    opened.binaryType = 'arraybuffer';
    const on = (type, handler) => opened.addEventListener(type, (event) => { if (socket === opened) handler(event); });
    on('open', () => opened.send(JSON.stringify(me)));
    on('message', ({ data }) => (typeof data === 'string' ? receive(data) : receiveSetlist(data)));
    // A failed socket has an `error` event without a reason, then always this one.
    on('close', closed);
    expectAnswer(ANSWER_MS);
  }

  /** The socket counts as lost unless a message comes in time. */
  function expectAnswer(time) {
    clearTimeout(deadline);
    deadline = setTimeout(lose, time);
  }

  function ping(time) {
    if (socket?.readyState === 1) socket.send(PING); // 1: open; a closing one runs into the deadline
    expectAnswer(time);
  }

  function wake() {
    if (online) return ping(WAKE_ANSWER_MS);
    // Waiting for the next try, or a socket that started to connect on the old network.
    release();
    tries = 0;
    open();
  }

  function receive(data) {
    const message = readRoomMessage(data);
    if (message === null) return; // not a message this app knows: the deadline still runs
    clearTimeout(deadline);
    if (message.type === 'pong') return;
    if (message.type === 'error') {
      // Before the first answer it is a refusal; later one that ends the socket comes
      // again as the reason of its close.
      if (!online) refused(message.code);
      else if (inside && ANSWERS.has(message.code)) onMessage(message);
      return;
    }
    if (FIRST_ANSWERS.has(message.type)) enter(message);
    if (!ended) onMessage(message); // onOnline may have closed the connection
  }

  /** The room answered who this device is: it waits, or it is in. */
  function enter(message) {
    reached = true;
    tries = 0;
    inside = message.type !== 'waiting';
    if (message.type === 'welcome') {
      if (message.secret !== undefined) {
        me = { type: 'rejoin', memberId: message.memberId, secret: message.secret };
        setlistDue = true; // it follows by itself
      } else if (setlistDue) {
        send({ type: 'setlist' }); // lost with the last connection
      }
    }
    if (online) return;
    online = true;
    toldLost = false;
    heartbeat = setInterval(() => ping(ANSWER_MS), HEARTBEAT_MS);
    onOnline(true);
  }

  async function receiveSetlist(bytes) {
    clearTimeout(deadline);
    setlistDue = false;
    const roomSetlist = await unpackSetlist(bytes);
    if (!ended) onSetlist(roomSetlist);
  }

  function closed({ code, reason }) {
    if (code === 1000 && ENDINGS.has(reason)) finish(reason);
    else if (code === REFUSED) refused(reason);
    else {
      // Too many tabs of one person: they must not push each other out every second.
      if (reason === REPLACED) tries = RETRY_MS.length - 1;
      lose();
    }
  }

  function refused(reason) {
    const code = knownCode(reason);
    if (me.type !== 'join' && PASSING.has(code)) lose();
    else finish(code);
  }

  /** The connection is lost: try again later, except a request that never reached the room. */
  function lose() {
    if (me.type === 'join' && !reached) return finish(browser.online() ? 'unavailable' : 'offline');
    release();
    retry = setTimeout(open, RETRY_MS[Math.min(tries, RETRY_MS.length - 1)]);
    tries += 1;
    if (toldLost) return;
    toldLost = true;
    onOnline(false);
  }

  /** Lets the socket and the timers go. */
  function release() {
    clearTimeout(retry);
    clearTimeout(deadline);
    clearInterval(heartbeat);
    retry = undefined;
    online = false;
    inside = false;
    const old = socket;
    socket = null;
    old?.close();
  }

  function finish(code) {
    close();
    onEnd(code);
  }

  function send(message) {
    if (!inside || socket?.readyState !== 1) return false;
    socket.send(JSON.stringify(message));
    return true;
  }

  function close() {
    ended = true;
    stopWaking();
    release();
  }
}
