// Setlists in the domain (product spec setlists.md): the setlist type, the rules of
// its name, the check of a record read from storage, the order of the Setlists
// screen, the count labels, and the pure operations on a setlist's songs (move,
// remove, apply the picker's selection, a song's membership, what an export of the
// setlist holds, the song play mode shows after a delete). Pure logic, no browser
// APIs. A setlist holds only song ids; its songs are looked up in the library when
// shown, and an id with no song is left out (setlistSongs).

import { cleanLine, isDateTime, validateSong } from './song-fields.js';

/**
 * A setlist: the songs of one gig or rehearsal, in the order they are played.
 * @typedef {object} Setlist
 * @property {string} id made at random when created; never changes
 * @property {string} name
 * @property {string[]} songIds in the order of the setlist; each song at most once
 * @property {string} createdAt when the setlist was created, an ISO date-time
 * @property {string} updatedAt when it was last changed (created, renamed, songs added, removed or moved)
 */

/**
 * The maximum length of the name (in UTF-16 code units, as the song form counts) and
 * the maximum number of songs in one setlist.
 */
export const SETLIST_LIMITS = Object.freeze({ name: 100, songs: 500 });

/**
 * Cleans a typed name like a one-line field of a song (cleanLine).
 * @param {string} name
 * @returns {string}
 */
export function cleanSetlistName(name) {
  return cleanLine(name);
}

/**
 * The messages that stop saving a name: it is required and at most
 * SETLIST_LIMITS.name long. Expects the name already cleaned (cleanSetlistName).
 * @param {string} name
 * @returns {string[]} empty when the name can be saved
 */
export function setlistNameErrors(name) {
  if (name.trim() === '') return ['Enter a name.'];
  if (name.length > SETLIST_LIMITS.name) return [`Too long: ${name.length} characters, at most ${SETLIST_LIMITS.name}.`];
  return [];
}

/**
 * The message that stops saving a setlist's songs: at most SETLIST_LIMITS.songs.
 * @param {number} count
 * @returns {string | null}
 */
export function setlistSongsError(count) {
  return count > SETLIST_LIMITS.songs ? `Too many songs: ${count}, at most ${SETLIST_LIMITS.songs}.` : null;
}

/**
 * True when a setlist with this many songs takes no more (Add to setlist: the
 * setlist's checkbox is disabled when it does not have the song yet).
 * @param {number} songCount the songs of the setlist that exist
 * @returns {boolean}
 */
export function setlistIsFull(songCount) {
  return songCount >= SETLIST_LIMITS.songs;
}

/**
 * Checks a record read from storage and returns it as a `Setlist`, or null when it
 * is damaged: not an object, a missing id, a name that is not text, empty or longer
 * than its maximum, a list of songs that is not a list of ids, holds more than the
 * maximum or a song twice, or a time that is not one. The result has only the fields
 * of the `Setlist` type (a copy); the record is not changed.
 * @param {unknown} record
 * @returns {Setlist | null}
 */
export function validateSetlist(record) {
  if (typeof record !== 'object' || record === null) return null;
  const { id, name, songIds, createdAt, updatedAt } = /** @type {Record<string, unknown>} */ (record);
  const valid =
    typeof id === 'string' && id !== '' &&
    typeof name === 'string' && name.trim() !== '' && name.length <= SETLIST_LIMITS.name &&
    Array.isArray(songIds) && songIds.length <= SETLIST_LIMITS.songs &&
    songIds.every((songId) => typeof songId === 'string' && songId !== '') &&
    new Set(songIds).size === songIds.length &&
    isDateTime(createdAt) && isDateTime(updatedAt);
  if (!valid) return null;
  return { id, name, songIds: [...songIds], createdAt, updatedAt };
}

/**
 * Checks a setlist kept together with its songs (live-room.md: the guest setlist, a room
 * this device leads) and returns copies of both, or null when either is damaged, there is
 * no song, or the songs are not exactly the setlist's in its order: a missing song would
 * shift the positions a room switches by.
 * @param {unknown} setlistRecord
 * @param {unknown} songRecords
 * @returns {{ setlist: Setlist, songs: import('./songs.js').Song[] } | null}
 */
export function validateSetlistWithSongs(setlistRecord, songRecords) {
  const setlist = validateSetlist(setlistRecord);
  if (setlist === null || !Array.isArray(songRecords) || songRecords.length === 0 || songRecords.length !== setlist.songIds.length) return null;
  const songs = songRecords.map(validateSong);
  if (!songs.every((song, index) => song !== null && song.id === setlist.songIds[index])) return null;
  return { setlist, songs };
}

// The same fixed collation as the song list (domain/songs.js), so the order is the
// same on every device.
const collator = new Intl.Collator('en', { usage: 'sort' });

/**
 * Returns the setlists in the order of the Setlists screen: the last changed first;
 * those changed at the same moment by name (ignoring letter case and accents), then
 * by id. The input is not changed.
 * @param {Setlist[]} setlists
 * @returns {Setlist[]}
 */
export function sortSetlists(setlists) {
  return [...setlists].sort(
    (a, b) => (a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : 0) || collator.compare(a.name, b.name) || collator.compare(a.id, b.id),
  );
}

/**
 * The setlist count line: '1 setlist', '2 setlists'.
 * @param {number} count
 * @returns {string}
 */
export function setlistCountLabel(count) {
  return count === 1 ? '1 setlist' : `${count} setlists`;
}

/**
 * The setlist's songs in its order, looked up among the known songs; an id with no
 * song (deleted, damaged) is left out.
 * @param {Setlist} setlist
 * @param {import('./songs.js').Song[]} songs
 * @returns {import('./songs.js').Song[]}
 */
export function setlistSongs(setlist, songs) {
  const byId = new Map(songs.map((song) => [song.id, song]));
  return setlist.songIds.flatMap((id) => (byId.has(id) ? [byId.get(id)] : []));
}

/**
 * The song play mode shows in place of the one at `index` of its queue when that one
 * was deleted (play-mode.md, Edit the current song): the song after it, else the one
 * before it; null when it was the only song (play mode ends at the Setlist screen).
 * @param {string[]} ids the queue's song ids, still with the deleted one
 * @param {number} index the deleted song's place in `ids`
 * @returns {string | null}
 */
export function songAfterDelete(ids, index) {
  return ids[index + 1] ?? ids[index - 1] ?? null;
}

/**
 * What Export setlist writes into the file: the setlist's songs that exist, in its
 * order, and the setlist with only their ids (a song that no longer exists is left
 * out of both). The setlist keeps its times: an export changes nothing.
 * @param {Setlist} setlist
 * @param {import('./songs.js').Song[]} songs the known songs
 * @returns {{ songs: import('./songs.js').Song[], setlists: Setlist[] }}
 */
export function setlistExport(setlist, songs) {
  const found = setlistSongs(setlist, songs);
  return { songs: found, setlists: [{ ...setlist, songIds: found.map((song) => song.id) }] };
}

/**
 * What Export setlists writes into the file: the chosen setlists, each with only the
 * ids of its songs that exist (as setlistExport), and their songs, each song once, in
 * the order of `songs`. The setlists keep their order and their times.
 * @param {Setlist[]} setlists the chosen setlists, in the order of the file
 * @param {import('./songs.js').Song[]} songs the known songs, in the order of the file
 * @returns {{ songs: import('./songs.js').Song[], setlists: Setlist[] }}
 */
export function setlistsExport(setlists, songs) {
  const exported = setlists.map((setlist) => setlistExport(setlist, songs).setlists[0]);
  const used = new Set(exported.flatMap((setlist) => setlist.songIds));
  return { songs: songs.filter((song) => used.has(song.id)), setlists: exported };
}

/**
 * Moves the song at `index` one place up (-1) or down (+1). A move past either end
 * changes nothing. Returns a new list.
 * @param {string[]} songIds
 * @param {number} index
 * @param {-1 | 1} step
 * @returns {string[]}
 */
export function moveSong(songIds, index, step) {
  const moved = [...songIds];
  const target = index + step;
  if (index < 0 || index >= moved.length || target < 0 || target >= moved.length) return moved;
  [moved[index], moved[target]] = [moved[target], moved[index]];
  return moved;
}

/**
 * Takes the song out of the list (the others keep their order). Returns a new list.
 * @param {string[]} songIds
 * @param {string} songId
 * @returns {string[]}
 */
export function removeSong(songIds, songId) {
  return songIds.filter((id) => id !== songId);
}

/**
 * Applies the song picker's selection: the songs that stay checked keep their order,
 * the unchecked ones are removed, the newly checked ones are added at the end in the
 * order they were checked. Returns a new list.
 * @param {string[]} songIds the setlist's songs
 * @param {string[]} checked the checked songs, in the order they were checked
 * @returns {string[]}
 */
export function applySelection(songIds, checked) {
  const isChecked = new Set(checked);
  const kept = songIds.filter((id) => isChecked.has(id));
  const known = new Set(songIds);
  return [...new Set([...kept, ...checked.filter((id) => !known.has(id))])];
}

/**
 * Puts the song in the list (at the end, when it is not there yet) or takes it out.
 * Returns a new list.
 * @param {string[]} songIds
 * @param {string} songId
 * @param {boolean} member
 * @returns {string[]}
 */
export function withSongMembership(songIds, songId, member) {
  if (!member) return removeSong(songIds, songId);
  return songIds.includes(songId) ? [...songIds] : [...songIds, songId];
}

/**
 * True when both lists hold the same songs in the same order (nothing to save).
 * @param {string[]} a
 * @param {string[]} b
 * @returns {boolean}
 */
export function sameSongs(a, b) {
  return a.length === b.length && a.every((id, index) => id === b[index]);
}
