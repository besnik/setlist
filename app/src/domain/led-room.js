// A room this device leads (live-room.md, *Start a room*): what the device keeps of it
// until it ends — the leader token, which proves the device created the room, and the
// snapshot of the setlist it was created with. Pure rules, no storage (the repository is
// data/led-rooms-repository.js): its type, the check of its record, its end.

import { validateSetlist } from './setlists.js';
import { isDateTime, validateSong } from './song-fields.js';

/** The PIN of a room: 4 digits without a leading zero (1000–9999), so a phone or a spreadsheet that reads it as a number keeps it whole. The server uses it too. */
export const PIN_PATTERN = /^[1-9]\d{3}$/;

/**
 * @typedef {object} LedRoom
 * @property {string} pin the key of its record: unique among the live rooms
 * @property {string} name the room name
 * @property {string} endsAt when the room ends at the latest, an ISO date-time
 * @property {string} leaderToken a secret: never shown, logged or put into an address
 * @property {import('./setlists.js').Setlist} setlist the snapshot: it never changes
 * @property {import('./songs.js').Song[]} songs exactly the songs of the setlist, in its order
 */

/**
 * Checks a record and returns it as a `LedRoom` (a copy with only its fields), or null
 * when it is damaged.
 * @param {unknown} record
 * @returns {LedRoom | null}
 */
export function validateLedRoom(record) {
  if (typeof record !== 'object' || record === null) return null;
  const { pin, name, endsAt, leaderToken, setlist: storedSetlist, songs: storedSongs } = /** @type {Record<string, unknown>} */ (record);
  if (typeof pin !== 'string' || !PIN_PATTERN.test(pin) || typeof name !== 'string' || name.trim() === '') return null;
  if (!isDateTime(endsAt) || typeof leaderToken !== 'string' || leaderToken === '') return null;
  const setlist = validateSetlist(storedSetlist);
  if (setlist === null || !Array.isArray(storedSongs) || storedSongs.length === 0 || storedSongs.length !== setlist.songIds.length) return null;
  const songs = storedSongs.map(validateSong);
  if (!songs.every((song, index) => song !== null && song.id === setlist.songIds[index])) return null;
  return { pin, name, endsAt, leaderToken, setlist, songs };
}

/** The id under which play mode remembers its place in the room with this PIN (domain/resume.js). */
export const ledRoomPlaceId = (/** @type {string} */ pin) => `room ${pin}`;

/**
 * Whether the room's time has passed.
 * @param {LedRoom} room
 * @param {number} now milliseconds
 */
export const isOver = (room, now) => Date.parse(room.endsAt) <= now;
