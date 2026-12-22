// The rooms this device leads (live-room.md, *Start a room*): the only way the app reads
// and writes them. They live in a store of their own (data/database.js), one record per
// room with its setlist inside, so the library, backup, export and sync never see them and
// a leader token never leaves in a file. Their writes are `quiet`: no change of the library.
//
// A room is forgotten when it ended, at the latest when its time has passed; Reset data
// clears the store with the library (resetLibrary) and calls forgetRoomsInMemory.
// Where storage refuses a new room (e.g. it is full), the room is kept in memory while the
// app is open: it already lives on the server, and only its token can lead it.

import { ROOMS, STORAGE_FAILURES, askToKeepData, change, get, getAll, readOrSamples } from './database.js';
import { forgetResumesOf } from './settings-repository.js';
import { isOver, ledRoomPlaceId, validateLedRoom } from '../domain/led-room.js';
import { withTranspose } from '../domain/songs.js';

/** @typedef {import('../domain/led-room.js').LedRoom} LedRoom */

/** @type {Map<string, LedRoom>} by PIN: the rooms storage refused */
const inMemory = new Map();

/**
 * The live rooms this device leads, the oldest first; those past their time are forgotten.
 * @returns {Promise<LedRoom[]>}
 */
export async function listLedRooms() {
  const records = await readOrSamples(() => getAll(ROOMS), () => []);
  const stored = records.map(validateLedRoom).filter((room) => room !== null && !inMemory.has(room.pin));
  const rooms = [...stored, ...inMemory.values()];
  const now = Date.now();
  for (const room of rooms.filter((each) => isOver(each, now))) await forgetLedRoom(room);
  return rooms.filter((room) => !isOver(room, now)).sort((a, b) => Date.parse(a.endsAt) - Date.parse(b.endsAt));
}

/**
 * The live room with this PIN that this device leads, or null.
 * @param {string} pin
 * @returns {Promise<LedRoom | null>}
 */
export async function getLedRoom(pin) {
  const room = inMemory.get(pin) ?? validateLedRoom(await readOrSamples(() => get(ROOMS, pin), () => null));
  return room === null || isOver(room, Date.now()) ? null : room;
}

/**
 * Keeps a new room; a room of the past that had the same PIN is replaced, and the place
 * play mode remembered in it is forgotten.
 * @param {LedRoom} room
 * @returns {Promise<void>}
 */
export async function saveLedRoom(room) {
  const checked = validateLedRoom(room);
  if (checked === null) throw new TypeError('Room not saved: invalid PIN, name, end, token, setlist or songs');
  if (await tryChange((requests) => requests.put(ROOMS, checked))) {
    inMemory.delete(checked.pin);
    askToKeepData();
  } else {
    inMemory.set(checked.pin, checked);
  }
  await forgetResumesOf([ledRoomPlaceId(checked.pin)]);
}

/**
 * Saves the transposition of a song in a room's snapshot, on this device only (as
 * setGuestSongTranspose does for the guest setlist).
 * @param {LedRoom} room
 * @param {string} songId
 * @param {number} shift semitones, −11…+11 (0: as written)
 * @returns {Promise<import('../domain/songs.js').Song | null>} the song with it; null when
 *   the snapshot has no such song. A room that ended meanwhile is not stored any more:
 *   the song is returned all the same, so the leader can play on.
 */
export async function setLedSongTranspose({ pin, leaderToken, songs }, songId, shift) {
  const song = songs.find(({ id }) => id === songId);
  if (!song) return null;
  const saved = withTranspose(song, shift);
  const changed = (/** @type {LedRoom} */ room) => ({ ...room, songs: room.songs.map((each) => (each.id === songId ? saved : each)) });
  const kept = inMemory.get(pin);
  if (kept?.leaderToken === leaderToken) {
    inMemory.set(pin, changed(kept));
    return saved;
  }
  await change([ROOMS], async (requests) => {
    const stored = validateLedRoom(await requests.get(ROOMS, pin));
    if (stored?.leaderToken === leaderToken) requests.put(ROOMS, changed(stored));
  }, { quiet: true });
  return saved;
}

/**
 * Forgets a room that ended, with its token and its setlist. A newer room that got the
 * same PIN stays.
 * @param {LedRoom} room
 * @returns {Promise<void>}
 */
export async function forgetLedRoom({ pin, leaderToken }) {
  if (inMemory.get(pin)?.leaderToken === leaderToken) inMemory.delete(pin);
  await tryChange(async (requests) => {
    const stored = /** @type {LedRoom | undefined} */ (await requests.get(ROOMS, pin));
    if (stored?.leaderToken === leaderToken) requests.remove(ROOMS, pin);
  });
}

/** Forgets the rooms kept only in memory (Reset data; the store is cleared with the library). */
export function forgetRoomsInMemory() {
  inMemory.clear();
}

/**
 * Writes to the store; false when storage refused.
 * @param {(requests: import('./database.js').TransactionRequests) => unknown} work
 * @returns {Promise<boolean>}
 */
async function tryChange(work) {
  try {
    await change([ROOMS], async (requests) => work(requests), { quiet: true });
    return true;
  } catch (error) {
    if (!STORAGE_FAILURES.has(error?.name)) throw error;
    return false;
  }
}
