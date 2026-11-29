// Setlist repository: the only way the app reads and writes setlists (ARCHITECTURE.md,
// data layer; product spec setlists.md, Saved on the device). Setlists live in the
// database on the device (data/database.js), one record per setlist in the shape of
// the `Setlist` type. Every record read is checked once (validateSetlist), so the
// views can trust the type; a damaged record is left out and stays in storage
// untouched — the callers learn how many were skipped and log it (the data layer has
// no log). Every record written gets the same check first; one that fails it is a bug
// in the caller and is never written.
//
// A setlist that was deleted meanwhile (e.g. in another tab) is never saved again by
// a change: the change resolves with null and the screen shows the Setlists screen.
// A change that changes nothing is not saved, so the changed time stays.
//
// Storage refused and a closed database behave as for songs (data/song-repository.js):
// reads fall back to the sample setlist in memory when storage is refused, writes
// reject with the failure's name (STORAGE_FAILURES in data/database.js).

import { SETLISTS, SONGS, askToKeepData, change, get, getAll, put, readOrSamples, remove } from './database.js';
import { SAMPLE_SETLISTS } from './sample-setlists.js';
import { sameSongs, setlistIsFull, validateSetlist, withSongMembership } from '../domain/setlists.js';

/** @typedef {import('../domain/setlists.js').Setlist} Setlist */

/**
 * Returns all setlists, in no particular order, and the number of stored records
 * left out because they are damaged. Callers get copies they may change.
 * @returns {Promise<{ setlists: Setlist[], skipped: number }>}
 */
export async function listSetlists() {
  const records = await readOrSamples(() => getAll(SETLISTS), () => samplesInMemory());
  const setlists = records.map(validateSetlist).filter((setlist) => setlist !== null);
  return { setlists, skipped: records.length - setlists.length };
}

/**
 * Returns the setlist with this id, or null when there is none or its record is
 * damaged. The caller gets a copy.
 * @param {string} id
 * @returns {Promise<Setlist | null>}
 */
export async function getSetlist(id) {
  const record = await readOrSamples(() => get(SETLISTS, id), () => samplesInMemory().find((setlist) => setlist.id === id));
  return record === undefined ? null : validateSetlist(record);
}

/**
 * Saves a new, empty setlist with a random id; its created and changed times are now.
 * @param {string} name cleaned and without errors (cleanSetlistName, setlistNameErrors)
 * @returns {Promise<Setlist>}
 */
export async function addSetlist(name) {
  const now = new Date().toISOString();
  const setlist = checked({ id: crypto.randomUUID(), name, songIds: [], createdAt: now, updatedAt: now });
  await put(SETLISTS, setlist);
  askToKeepData();
  return setlist;
}

/**
 * Renames the setlist. The same name as stored saves nothing.
 * @param {string} id
 * @param {string} name cleaned and without errors (cleanSetlistName, setlistNameErrors)
 * @returns {Promise<Setlist | null>} the setlist as stored now; null when it no longer exists
 */
export async function renameSetlist(id, name) {
  return changeSetlist(id, false, (setlist) => (setlist.name === name ? setlist : { ...setlist, name }));
}

/**
 * Replaces the setlist's songs with these, in this order (the Edit setlist screen's
 * moves and removes, the song picker's Done). Ids of songs that no longer exist
 * (e.g. deleted in another tab) are left out. The same songs in the same order save
 * nothing.
 * @param {string} id
 * @param {string[]} songIds each at most once, at most SETLIST_LIMITS.songs (setlistSongsError)
 * @returns {Promise<Setlist | null>} the setlist as stored now; null when it no longer exists
 */
export async function setSetlistSongs(id, songIds) {
  return changeSetlist(id, true, (setlist, songExists) => {
    const kept = songIds.filter(songExists);
    return sameSongs(kept, setlist.songIds) ? setlist : { ...setlist, songIds: kept };
  });
}

/**
 * Removes the setlist from the device (nothing happens when there is none); its
 * songs stay in the library.
 * @param {string} id
 * @returns {Promise<void>}
 */
export async function deleteSetlist(id) {
  await remove(SETLISTS, id);
}

/**
 * Puts the song in exactly these setlists (Add to setlist from the Song view): it is
 * added at the end of each setlist that did not have it and taken out of each other
 * one; only those setlists change, all in one transaction. A setlist that changes
 * also drops the ids of songs that no longer exist. A setlist that is full
 * (setlistIsFull, e.g. filled in another tab meanwhile) does not get the song. Ids of
 * setlists that no longer exist are left out; damaged setlists stay untouched.
 * @param {string} songId
 * @param {string[]} setlistIds
 * @returns {Promise<boolean>} false when the song no longer exists (nothing is changed)
 */
export async function setSongSetlists(songId, setlistIds) {
  const wanted = new Set(setlistIds);
  const saved = await change([SONGS, SETLISTS], async (requests) => {
    if ((await requests.get(SONGS, songId)) === undefined) return false;
    const songKeys = new Set(await requests.getAllKeys(SONGS));
    const now = new Date().toISOString();
    for (const record of await requests.getAll(SETLISTS)) {
      const setlist = validateSetlist(record);
      if (setlist === null) continue;
      const member = wanted.has(setlist.id);
      if (member === setlist.songIds.includes(songId)) continue; // its checkbox did not change
      const kept = setlist.songIds.filter((id) => songKeys.has(id));
      if (member && setlistIsFull(kept.length)) continue;
      const songIds = withSongMembership(kept, songId, member);
      requests.put(SETLISTS, checked({ ...setlist, songIds, updatedAt: now }));
    }
    return true;
  });
  if (saved) askToKeepData();
  return saved;
}

// Reads the setlist and writes what `edit` makes of it, in one transaction, with the
// changed time now; when `edit` returns the setlist itself, nothing is written. With
// `withSongs`, `edit` can also ask whether a song exists. A setlist that is gone
// resolves with null and is not saved again; a damaged one is never overwritten
// (a bug in the caller: a damaged setlist is not shown and cannot be changed).
async function changeSetlist(id, withSongs, edit) {
  const stores = withSongs ? [SONGS, SETLISTS] : [SETLISTS];
  const result = await change(stores, async (requests) => {
    const record = await requests.get(SETLISTS, id);
    if (record === undefined) return { setlist: null, saved: false };
    const stored = validateSetlist(record);
    if (stored === null) throw new TypeError('Setlist not saved: its stored record is damaged');
    const songKeys = withSongs ? new Set(await requests.getAllKeys(SONGS)) : new Set();
    const edited = edit(stored, (songId) => songKeys.has(songId));
    if (edited === stored) return { setlist: stored, saved: false };
    const setlist = checked({ ...edited, updatedAt: new Date().toISOString() });
    requests.put(SETLISTS, setlist);
    return { setlist, saved: true };
  });
  if (result.saved) askToKeepData();
  return result.setlist;
}

// The check before every write, the same as when reading (Security: checked when
// saved and when read). Returns the record to write.
function checked(setlist) {
  if (validateSetlist(setlist) === null) throw new TypeError('Setlist not saved: invalid name, songs or times');
  return setlist;
}

// The sample setlist as on the very first start, made fresh for each read (callers
// get copies); its created and changed times are the time of the read.
function samplesInMemory() {
  const now = new Date().toISOString();
  return SAMPLE_SETLISTS.map((setlist) => ({ ...structuredClone(setlist), createdAt: now, updatedAt: now }));
}
