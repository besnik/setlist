// The guest setlist (product spec live-room.md, Guest setlist): the setlist a device got
// from a live room, kept outside the library with its songs. Pure rules, no storage (the
// repository is data/guest-setlist-repository.js): its type and the check of its record,
// made of the same checks as the library's songs and setlists, as it comes from other people.

import { isDateTime, validateSong } from './song-fields.js';
import { isRoomName } from './room-name.js';
import { validateSetlist } from './setlists.js';

/**
 * The one id: of the record (a device keeps one guest setlist, a new one replaces it) and
 * of its place in play mode (domain/resume.js), so that place stays apart from the one of
 * a library setlist, which may be the same setlist with the same id (the leader's own).
 */
export const GUEST_SETLIST_ID = 'guest';

/**
 * @typedef {object} GuestSetlist
 * @property {string} id always GUEST_SETLIST_ID
 * @property {string} roomName the name of the room it came from
 * @property {string} receivedAt when the device got it, an ISO date-time
 * @property {import('./setlists.js').Setlist} setlist
 * @property {import('./songs.js').Song[]} songs exactly the songs of the setlist, in its
 *   order; `transpose` is this device's own choice from then on
 */

/**
 * Checks a record and returns it as a `GuestSetlist` (a copy with only its fields), or
 * null when there is none or it is damaged: a damaged setlist or song, no song at all,
 * songs that are not the setlist's in its order, no valid room name or a time that is not one.
 * @param {unknown} record
 * @returns {GuestSetlist | null}
 */
export function validateGuestSetlist(record) {
  if (typeof record !== 'object' || record === null) return null;
  const { id, roomName, receivedAt, setlist: storedSetlist, songs: storedSongs } = /** @type {Record<string, unknown>} */ (record);
  const setlist = validateSetlist(storedSetlist);
  if (id !== GUEST_SETLIST_ID || !isRoomName(roomName) || !isDateTime(receivedAt)) return null;
  if (setlist === null || !Array.isArray(storedSongs) || storedSongs.length === 0 || storedSongs.length !== setlist.songIds.length) return null;
  const songs = storedSongs.map(validateSong);
  if (!songs.every((song, index) => song !== null && song.id === setlist.songIds[index])) return null;
  return { id, roomName, receivedAt, setlist, songs };
}
