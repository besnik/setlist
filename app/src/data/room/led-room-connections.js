// The live connections to the rooms this device leads (live-room.md, *Letting people in*):
// one per room, shared by the screens that show it (the Band screen, the room screen).
// A connection opens when a screen first follows its room and then stays while the app is
// open, so going from screen to screen never shows the leader as offline to the band. It
// ends when the room ends — the room is then forgotten — or with leaveLedRooms (Reset data).
// A request to join that was answered is hidden at once; when the connection is lost before
// the room confirms the answer, the request comes back with the connection. A room the
// leader ends (endLedRoom) is forgotten before its end is told, with the code `left`: the
// one who ended it needs no line about it.

import { connectRoom } from './room-connection.js';
import { forgetLedRoom, forgetRoomsInMemory } from '../led-rooms-repository.js';
import { NO_SONG, currentSong, songHeard, songOnEntry, songSent, songsDropped } from '../../domain/room-song.js';

/** @typedef {import('../../domain/led-room.js').LedRoom} LedRoom */

/**
 * What is known of a room now.
 * @typedef {object} LedRoomState
 * @property {'connecting' | 'online' | 'offline' | 'ended'} status offline: the connection
 *   was lost and the app tries again by itself
 * @property {string | null} code why it ended: `left` (this device ended it), `room-ended`, or a code of ROOM_ERROR_CODES
 *   (e.g. `update`: the room lives on, but this app cannot lead it)
 * @property {{ id: string, nickname: string }[]} waiting who asks to join, in the order of
 *   asking, without those already answered; none while not online
 * @property {{ id: string, nickname: string, online: boolean, canSwitch: boolean }[]} members
 * @property {number | null} song the room's current song, a position in its setlist from 0;
 *   null before the room said it
 * @property {boolean} locked nobody else can ask to join
 */

/**
 * @callback LedRoomListener
 * @param {LedRoomState} state
 * @param {string} [refusal] the code of an answer that refused what the leader did
 *   (`room-full`: nobody more fits)
 */

/**
 * @typedef {object} Entry
 * @property {LedRoom} room
 * @property {LedRoomState} state
 * @property {import('./room-connection.js').RoomConnection} connection
 * @property {Set<LedRoomListener>} listeners
 * @property {import('../../domain/room-song.js').RoomSong} song
 * @property {boolean} ending the leader ended it and the room has not confirmed it yet
 * @property {Set<string>} answered the ids of requests whose answer is on its way
 * @property {(changes: Partial<LedRoomState>, refusal?: string) => void} update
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

/**
 * Moves the room to a song for everybody.
 * @param {LedRoom} room
 * @param {number} song a position in its setlist from 0
 * @returns {boolean} false when the device is not connected
 */
export function switchLedRoom(room, song) {
  const entry = entries.get(room.leaderToken);
  if (!entry?.connection.send({ type: 'switch', song })) return false;
  entry.song = songSent(entry.song, song);
  entry.update({ song });
  return true;
}

/**
 * Answers a request to join; it no longer counts as waiting.
 * @param {LedRoom} room
 * @param {{ type: 'approve', requestId: string, canSwitch: boolean } | { type: 'reject', requestId: string }} answer
 * @returns {boolean} false when the device is not connected: the request keeps waiting
 */
export function answerRequest(room, answer) {
  const entry = entries.get(room.leaderToken);
  if (!entry?.connection.send(answer)) return false;
  entry.answered.add(answer.requestId);
  entry.update({ waiting: entry.state.waiting.filter(({ id }) => id !== answer.requestId) });
  return true;
}

/**
 * Ends a room for everybody. It is over once the room confirms it (status `ended`).
 * @param {LedRoom} room
 * @returns {boolean} false when the device is not connected: the room lives on
 */
export function endLedRoom(room) {
  const entry = entries.get(room.leaderToken);
  if (!entry?.connection.send({ type: 'end' })) return false;
  entry.ending = true;
  return true;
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
    state: { status: 'connecting', code: null, waiting: [], members: [], song: null, locked: false },
    listeners: new Set(),
    song: NO_SONG,
    ending: false,
    answered: new Set(),
    update,
    connection: connectRoom({
      pin: room.pin,
      who: { type: 'lead', token: room.leaderToken },
      onMessage(message) {
        // The first list of people makes it online: until then nobody is known.
        if (message.type === 'people') people(message);
        else if (message.type === 'room') {
          entry.ending = false; // back in the room: its end got lost with the connection
          setSong(songOnEntry(message.song), { locked: message.locked });
        }
        else if (message.type === 'song') setSong(songHeard(entry.song, message.song));
        else if (message.type === 'locked') update({ locked: message.locked });
        else if (message.type === 'error') update({}, message.code);
      },
      onSetlist() {}, // the leader plays its own snapshot and never asks for it
      onOnline(online) {
        if (online) return;
        entry.answered.clear();
        entry.song = songsDropped(entry.song);
        update({ status: 'offline', waiting: [], song: entry.song.room });
      },
      onEnd(code) {
        entries.delete(room.leaderToken);
        const end = (/** @type {string} */ why) => update({ status: 'ended', code: why, waiting: [], members: [] });
        if (!GONE.has(code)) return end(code);
        const forgotten = forgetLedRoom(room);
        // The Band screen shows next and must not find it any more.
        if (entry.ending) forgotten.finally(() => end('left'));
        else end(code);
      },
    }, parts),
  };
  function people({ waiting = [], members }) {
    for (const id of entry.answered) if (!waiting.some((request) => request.id === id)) entry.answered.delete(id);
    update({ status: 'online', waiting: waiting.filter(({ id }) => !entry.answered.has(id)), members });
  }
  /** @param {import('../../domain/room-song.js').RoomSong} song @param {Partial<LedRoomState>} [changes] */
  function setSong(song, changes) {
    entry.song = song;
    update({ ...changes, song: currentSong(song) });
  }
  /** @param {Partial<LedRoomState>} changes @param {string} [refusal] */
  function update(changes, refusal) {
    entry.state = { ...entry.state, ...changes };
    for (const listener of [...entry.listeners]) listener(entry.state, refusal);
  }
  entries.set(room.leaderToken, entry);
  return entry;
}
