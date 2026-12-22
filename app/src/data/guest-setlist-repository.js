// Guest setlist repository (product spec live-room.md, Guest setlist): the only way the
// app reads and writes the setlist received from a live room. It lives in a store of its
// own (data/database.js), one record with its songs inside, so the Songs list, the
// Setlists screen, backup, export and sync, which read the library's stores, never see it.
//
// The record comes from other people: it is checked before it is written and again when
// it is read (validateGuestSetlist). Its writes are `quiet`: they are no change of the
// library, so the backup reminder does not count them. Reset data clears the store with
// the library (resetLibrary in library-repository.js). Refused storage: reads find no guest
// setlist, writes reject with the failure's name (STORAGE_FAILURES in data/database.js).

import { GUEST, askToKeepData, change, get, readOrSamples } from './database.js';
import { forgetResumesOf } from './settings-repository.js';
import { GUEST_SETLIST_ID, validateGuestSetlist } from '../domain/guest-setlist.js';
import { withTranspose } from '../domain/songs.js';

/** @typedef {import('../domain/guest-setlist.js').GuestSetlist} GuestSetlist */

/**
 * The guest setlist kept on the device, or null when there is none or its record is
 * damaged (a new one then replaces it). The caller gets a copy.
 * @returns {Promise<GuestSetlist | null>}
 */
export async function getGuestSetlist() {
  return validateGuestSetlist(await readOrSamples(() => get(GUEST, GUEST_SETLIST_ID), () => null));
}

/**
 * Keeps the setlist a room sent, received now, in place of the guest setlist before it,
 * and forgets the place play mode remembered in that one.
 * @param {string} roomName
 * @param {import('./room/room-packing.js').RoomSetlist} roomSetlist unpacked and checked (unpackSetlist)
 * @returns {Promise<GuestSetlist>}
 */
export async function saveGuestSetlist(roomName, { setlist, songs }) {
  const guest = validateGuestSetlist({ id: GUEST_SETLIST_ID, roomName, receivedAt: new Date().toISOString(), setlist, songs });
  if (guest === null) throw new TypeError('Guest setlist not saved: invalid room name, setlist or songs');
  await change([GUEST], async (requests) => requests.put(GUEST, guest), { quiet: true });
  await forgetResumesOf([GUEST_SETLIST_ID]);
  askToKeepData();
  return guest;
}

/**
 * Forgets the guest setlist and its place in play mode (nothing happens when there is none).
 * @returns {Promise<void>}
 */
export async function removeGuestSetlist() {
  await change([GUEST], async (requests) => requests.remove(GUEST, GUEST_SETLIST_ID), { quiet: true });
  await forgetResumesOf([GUEST_SETLIST_ID]);
}

/**
 * Saves the transposition of a guest song on this device. The song itself is read-only,
 * so its edited time stays (unlike setSongTranspose of the library).
 * @param {string} songId
 * @param {number} shift semitones, −11…+11 (0: as written)
 * @returns {Promise<import('../domain/songs.js').Song | null>} the song as stored now;
 *   null when it is gone (removed or replaced meanwhile: nothing is saved)
 */
export async function setGuestSongTranspose(songId, shift) {
  return change([GUEST], async (requests) => {
    const guest = validateGuestSetlist(await requests.get(GUEST, GUEST_SETLIST_ID));
    const song = guest?.songs.find(({ id }) => id === songId);
    if (!guest || !song) return null;
    const saved = withTranspose(song, shift);
    requests.put(GUEST, { ...guest, songs: guest.songs.map((item) => (item === song ? saved : item)) });
    return saved;
  }, { quiet: true });
}
