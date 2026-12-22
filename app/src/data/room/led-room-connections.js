// The live connections to the rooms this device leads (live-room.md, *Letting people in*):
// one per room, shared by the screens that show it (the Band screen, the room screen).
// A connection opens when a screen first follows its room and then stays while the app is
// open, so going from screen to screen never shows the leader as offline to the band. It
// ends when the room ends — the room is then forgotten — or with leaveLedRooms (Reset data).

import { connectRoom } from './room-connection.js';
import { forgetLedRoom, forgetRoomsInMemory } from '../led-rooms-repository.js';

/** @typedef {import('../../domain/led-room.js').LedRoom} LedRoom */

/**
 * What is known of a room now.
 * @typedef {object} LedRoomState
 * @property {'connecting' | 'online' | 'offline' | 'ended'} status offline: the connection
 *   was lost and the app tries again by itself
 * @property {string | null} code why it ended: `room-ended`, or a code of ROOM_ERROR_CODES
 *   (e.g. `update`: the room lives on, but this app cannot lead it)
 * @property {{ id: string, nickname: string }[]} waiting who asks to join, in the order of
 *   asking; none while not online
 * @property {{ id: string, nickname: string, online: boolean, canSwitch: boolean }[]} members
 */

/**
 * @callback LedRoomListener
 * @param {LedRoomState} state
 * @param {string} [refusal] the code of an answer that refused what the leader did
 *   (`room-full`: nobody more fits)
 */

/**
 * @typedef {{ room: LedRoom, state: LedRoomState, connection: import('./room-connection.js').RoomConnection, listeners: Set<LedRoomListener> }} Entry
 */

/** The ends after which the room is no more, so the device forgets it. */
const GONE = new Set(['room-ended', 'room-not-found']);

/** @type {Map<string, Entry>} by leader token: a PIN may be given again to a newer room */
const entries = new Map();

/**
 * Follows a room, connecting to it when nothing does yet.
 * @param {LedRoom} room
 * @param {LedRoomListener} listener called on every change
 * @param {Parameters<typeof connectRoom>[1]} [parts] the browser's parts, for tests
 * @returns {{ state: LedRoomState, stop: () => void }} the state now; `stop` ends the
 *   calls, the connection stays
 */
export function followLedRoom(room, listener, parts) {
  const entry = entries.get(room.leaderToken) ?? connect(room, parts);
  entry.listeners.add(listener);
  return { state: entry.state, stop: () => entry.listeners.delete(listener) };
}

/**
 * Sends a leader's message to a room.
 * @param {LedRoom} room
 * @param {{ type: string, [field: string]: unknown }} message
 * @returns {boolean} false when the device is not connected: nothing is sent later
 */
export function sendToLedRoom(room, message) {
  return entries.get(room.leaderToken)?.connection.send(message) ?? false;
}

/** Leaves every room this device leads: the connections close and the tokens are forgotten. */
export function leaveLedRooms() {
  for (const { connection } of entries.values()) connection.close();
  entries.clear();
  forgetRoomsInMemory();
}

/** @param {LedRoom} room @param {Parameters<typeof connectRoom>[1]} [parts] @returns {Entry} */
function connect(room, parts) {
  /** @type {Entry} */
  const entry = {
    room,
    state: { status: 'connecting', code: null, waiting: [], members: [] },
    listeners: new Set(),
    connection: connectRoom({
      pin: room.pin,
      who: { type: 'lead', token: room.leaderToken },
      onMessage(message) {
        // The first list of people makes it online: until then nobody is known.
        if (message.type === 'people') update({ status: 'online', waiting: message.waiting ?? [], members: message.members });
        else if (message.type === 'error') update({}, message.code);
      },
      onSetlist() {}, // the leader plays its own snapshot and never asks for it
      onOnline(online) {
        if (!online) update({ status: 'offline', waiting: [] });
      },
      onEnd(code) {
        entries.delete(room.leaderToken);
        if (GONE.has(code)) forgetLedRoom(room);
        update({ status: 'ended', code, waiting: [], members: [] });
      },
    }, parts),
  };
  /** @param {Partial<LedRoomState>} changes @param {string} [refusal] */
  function update(changes, refusal) {
    entry.state = { ...entry.state, ...changes };
    for (const listener of [...entry.listeners]) listener(entry.state, refusal);
  }
  entries.set(room.leaderToken, entry);
  return entry;
}
