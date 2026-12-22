// This device as a member of a live room (live-room.md, *Join a room*): at most one room,
// one connection, shared by the screens that show it (the Band screen, the Join screen).
//
//   asking ──the PIN is right──▶ waiting ──let in──▶ in ──▶ ended
//      └──────── refused ───────────┴── rejected ──────────▶ ended
//
// - The connection stays while the app is open, on every screen, so a request keeps
//   waiting and the band sees the member online.
// - Let in, the device keeps the member's id and secret at once, so after a restart it
//   comes back by itself when a screen first follows the room.
// - The setlist is kept as the guest setlist, once per room. A device that lost it on the
//   way (restarted too soon) asks for it again.
// - The room's current song, the right to switch and who is in stay as last known while the
//   connection is lost; each connection starts with how they are then.
// - An end stays until a screen has shown it: the member may be elsewhere in the app.

import { STORAGE_FAILURES } from '../database.js';
import { getGuestSetlist, saveGuestSetlist } from '../guest-setlist-repository.js';
import { forgetMemberRoom, getMemberRoom, saveMemberRoom } from '../member-room-repository.js';
import { roomNameOf } from '../../domain/room-name.js';
import { NO_SONG, currentSong, songHeard, songOnEntry, songSent, songsDropped } from '../../domain/room-song.js';
import { connectRoom } from './room-connection.js';

/**
 * What is known of the room now.
 * @typedef {object} MemberRoomState
 * @property {'asking' | 'waiting' | 'in' | 'ended'} status asking: the room has not answered yet
 * @property {boolean | null} online null until the first answer; false: the connection was
 *   lost and the app tries again by itself
 * @property {string} name the room name; '' while asking
 * @property {string} nickname as asked with; '' after a restart, until the room answers
 * @property {'coming' | 'kept' | 'failed'} setlist kept: it is the guest setlist now;
 *   failed: it could not be read or stored
 * @property {string | null} code why it ended: `room-ended`, `left`, or a code of ROOM_ERROR_CODES
 * @property {number | null} song the room's current song, a position in its setlist from 0;
 *   null before the room said it
 * @property {boolean} canSwitch whether this member may switch the song for everybody
 * @property {boolean} leaderOnline
 * @property {{ nickname: string, online: boolean }[]} members everybody let in, this device too
 */

/**
 * @callback MemberRoomListener
 * @param {MemberRoomState | null} state null: in no room
 * @param {string} [refusal] the code of an answer that refused what the member did
 *   (`not-allowed`: the right to switch was taken meanwhile)
 */

/**
 * @typedef {object} Entry
 * @property {MemberRoomState} state
 * @property {import('./room-connection.js').RoomConnection} connection
 * @property {import('../../domain/room-song.js').RoomSong} song
 * @property {string | null} memberId null until the leader lets the device in
 * @property {Promise<void> | null} checked after a restart: whether the setlist is on the device
 */

/** The ends after which this device is no member any more, so it forgets the room. */
const GONE = new Set(['room-ended', 'room-not-found', 'removed', 'left']);

/** @type {Entry | null} */
let current = null;
/** @type {Set<MemberRoomListener>} */
const listeners = new Set();

const tell = (/** @type {string} */ refusal = undefined) => { for (const listener of [...listeners]) listener(current?.state ?? null, refusal); };

/**
 * Follows the room this device is in or asks to join, coming back to it after a restart.
 * @param {MemberRoomListener} listener called on every change
 * @param {Parameters<typeof connectRoom>[1]} [parts] the browser's parts, for tests
 * @returns {{ state: MemberRoomState | null, stop: (showsEnds?: boolean) => void }} the state now;
 *   `stop` ends the calls, the connection stays; showsEnds false: this screen would not have
 *   shown that the room ended, so it is kept for the next one
 */
export function followMemberRoom(listener, parts) {
  const room = current === null ? getMemberRoom() : null;
  if (room !== null) comeBack(room, parts);
  listeners.add(listener);
  return {
    state: current?.state ?? null,
    stop(showsEnds = true) {
      listeners.delete(listener);
      if (showsEnds && listeners.size === 0 && current?.state.status === 'ended') current = null; // it was shown
    },
  };
}

/**
 * Asks to join a room; a room this device was in is left.
 * @param {{ pin: string, nickname: string }} request
 * @param {Parameters<typeof connectRoom>[1]} [parts]
 */
export function askToJoin({ pin, nickname }, parts) {
  leave();
  connect({ pin, who: { type: 'join', nickname }, name: '', nickname }, parts);
  tell();
}

/**
 * Leaves the room or takes back the request to join, and forgets the room; the guest
 * setlist stays. Without a connection the room cannot be told: it shows the member offline.
 */
export function leaveMemberRoom() {
  leave();
  tell();
}

/**
 * Moves the room to a song for everybody; only for a member with the right to switch.
 * @param {number} song a position in its setlist from 0
 * @returns {boolean} false when the device is not connected
 */
export function switchMemberRoom(song) {
  if (current === null || !current.connection.send({ type: 'switch', song })) return false;
  setSong(current, songSent(current.song, song));
  return true;
}

/**
 * The name of the room this device is in or asks to join: '' while the room has not
 * answered yet, null when there is none.
 * @returns {string | null}
 */
export function memberRoomName() {
  if (current !== null && current.state.status !== 'ended') return current.state.name;
  return getMemberRoom()?.name ?? null;
}

function leave() {
  current?.connection.send({ type: 'leave' }); // only a member in the room can send
  current?.connection.close();
  forget(current);
  current = null;
}

/** Forgets the stored room, unless another tab has joined a different one since. */
function forget(/** @type {Entry | null} */ entry) {
  if (entry === null || getMemberRoom()?.memberId === entry.memberId) forgetMemberRoom();
}

/** @param {import('../../domain/member-room.js').MemberRoom} room */
function comeBack(room, parts) {
  const entry = connect({ pin: room.pin, who: { type: 'rejoin', memberId: room.memberId, secret: room.secret }, name: room.name, nickname: '' }, parts);
  // The setlist of this room arrived after this device was let in.
  entry.checked = getGuestSetlist().then((guest) => {
    if (guest?.roomName === room.name && guest.receivedAt >= room.joinedAt) update(entry, { setlist: 'kept' });
  });
}

/** @param {{ pin: string, who: import('./room-connection.js').Who, name: string, nickname: string }} room */
function connect({ pin, who, name, nickname }, parts) {
  /** @type {Entry} */
  const entry = {
    state: { status: who.type === 'join' ? 'asking' : 'in', online: null, name, nickname, setlist: 'coming', code: null, song: null, canSwitch: false, leaderOnline: false, members: [] },
    song: NO_SONG,
    memberId: who.type === 'rejoin' ? who.memberId : null,
    checked: null,
    connection: connectRoom({
      pin,
      who,
      onMessage(message) {
        if (message.type === 'waiting') update(entry, { status: 'waiting', name: roomNameOf(message.name) });
        if (message.type === 'welcome') welcome(message);
        if (message.type === 'song') setSong(entry, songHeard(entry.song, message.song));
        if (message.type === 'right') update(entry, { canSwitch: message.canSwitch });
        if (message.type === 'people') update(entry, { leaderOnline: message.leaderOnline, members: message.members });
        if (message.type === 'error') refused(message.code);
      },
      async onSetlist(roomSetlist) {
        update(entry, { setlist: await keep(entry.state.name, roomSetlist) ? 'kept' : 'failed' });
      },
      onOnline(online) {
        if (!online) entry.song = songsDropped(entry.song);
        update(entry, { online, song: entry.song.room });
      },
      onEnd(code) {
        if (entry.state.status === 'in' && GONE.has(code)) forget(entry);
        update(entry, { status: 'ended', online: false, code });
      },
    }, parts),
  };
  current = entry;
  return entry;

  /** A refused switch: the room stays where it was. */
  function refused(code) {
    if (code === 'not-allowed') entry.song = songsDropped(entry.song);
    update(entry, { song: currentSong(entry.song) }, code);
  }

  async function welcome({ memberId, secret, nickname: known, name: roomName, canSwitch, song }) {
    const kept = roomNameOf(roomName);
    entry.memberId = memberId;
    if (secret !== undefined) saveMemberRoom({ pin, name: kept, memberId, secret, joinedAt: new Date().toISOString() });
    entry.song = songOnEntry(song);
    update(entry, { status: 'in', name: kept, nickname: known, canSwitch, song });
    if (entry.checked === null) return; // the connection sees to a setlist lost on its way
    await entry.checked;
    if (entry.state.setlist !== 'kept') entry.connection.send({ type: 'setlist' });
  }
}

/** Changes the state of a room, unless the device left it meanwhile. */
function update(entry, changes, refusal) {
  if (current !== entry) return;
  entry.state = { ...entry.state, ...changes };
  tell(refusal);
}

/** @param {Entry} entry @param {import('../../domain/room-song.js').RoomSong} song */
function setSong(entry, song) {
  entry.song = song;
  update(entry, { song: currentSong(song) });
}

/** Keeps the setlist as the guest setlist; false when it could not be read or stored. */
async function keep(roomName, roomSetlist) {
  if (roomSetlist === null) return false;
  try {
    await saveGuestSetlist(roomName, roomSetlist);
    return true;
  } catch (error) {
    if (!STORAGE_FAILURES.has(error?.name)) throw error;
    return false;
  }
}
