// Song repository: the only way the app reads and writes songs (ARCHITECTURE.md, data
// layer; ADR P-0009). Songs live in the database on the device (data/database.js), one
// record per song in the shape of the `Song` type. Every record read is checked once
// (validateSong), so the views can trust the type; a damaged record is left out and
// stays in storage untouched — the callers learn how many were skipped and log it
// (the data layer has no log).
//
// When the browser does not allow storage, reading falls back to the sample songs in
// memory, so the app still works for reading; every write then rejects with the
// failure's name (STORAGE_FAILURES in data/database.js) for the screen to show. A
// database closed by a newer app version (InvalidStateError) is not refused storage:
// reads reject then too, rather than show the sample songs in place of the user's.
// Deleting a song also takes it out of every setlist, in the same transaction, and
// leaves its deletion mark (data/database.js). Every change time is later than the
// one stored before it (domain/change-time.js; sync.md, "Merge").

import { DELETED, SETLISTS, SONGS, askToKeepData, change, get, getAll, put, readOrSamples, sampleRecords } from './database.js';
import { changeTime } from '../domain/change-time.js';
import { songFieldErrors, validateSong } from '../domain/song-fields.js';
import { NOTATIONS, songTranspose } from '../domain/songs.js';
import { removeSong, validateSetlist } from '../domain/setlists.js';

/**
 * Returns all songs, in no particular order, and the number of stored records left
 * out because they are damaged. Callers get copies they may change.
 * @returns {Promise<{ songs: import('../domain/songs.js').Song[], skipped: number }>}
 */
export async function listSongs() {
  const records = await readOrSamples(() => getAll(SONGS), () => sampleRecords().songs);
  const songs = records.map(validateSong).filter((song) => song !== null);
  return { songs, skipped: records.length - songs.length };
}

/**
 * Returns the song with this id, or null when there is none or its record is damaged.
 * The caller gets a copy.
 * @param {string} id
 * @returns {Promise<import('../domain/songs.js').Song | null>}
 */
export async function getSong(id) {
  const record = await readOrSamples(() => get(SONGS, id), () => sampleRecords().songs.find((song) => song.id === id));
  return record === undefined ? null : validateSong(record);
}

/**
 * Saves a new song with a random id; its added and edited times are now.
 * @param {import('../domain/song-fields.js').SongFields} fields cleaned and without errors (songFieldErrors)
 * @param {{ importedAt?: string }} [options] the date of import, 'YYYY-MM-DD' (a source
 *   filled from a pasted text, songs.md "Undo paste"); none by default
 * @returns {Promise<import('../domain/songs.js').Song>}
 */
export async function addSong(fields, { importedAt } = {}) {
  const now = new Date().toISOString();
  const record = songRecord({ id: crypto.randomUUID(), createdAt: now, updatedAt: now, importedAt }, fields);
  await put(SONGS, record);
  askToKeepData();
  return record;
}

/**
 * Saves the changed fields of a song and sets its edited time to now (later than the
 * stored one); the added time, the date of import and the transposition stay. A song
 * deleted in another tab meanwhile is saved again (with its added time now, its edited
 * time later than its deletion mark, which it replaces), so nothing typed is lost. A damaged stored record is
 * never overwritten (it stays in storage untouched): that is a bug in the caller,
 * since a damaged song is not shown and cannot be edited.
 * @param {string} id
 * @param {import('../domain/song-fields.js').SongFields} fields cleaned and without errors (songFieldErrors)
 * @returns {Promise<import('../domain/songs.js').Song>}
 */
export async function updateSong(id, fields) {
  const now = new Date().toISOString();
  const saved = await change([SONGS], async (requests) => {
    const [record, mark] = await Promise.all([requests.get(SONGS, id), requests.get(DELETED, ['song', id])]);
    const stored = record === undefined ? null : validateSong(record);
    if (record !== undefined && stored === null) throw new TypeError('Song not saved: its stored record is damaged');
    const kept = stored ? { createdAt: stored.createdAt, importedAt: stored.importedAt, transpose: stored.transpose } : { createdAt: now };
    const updatedAt = changeTime(now, stored?.updatedAt, /** @type {{ deletedAt?: string } | undefined} */ (mark)?.deletedAt);
    const song = songRecord({ id, ...kept, updatedAt }, fields);
    requests.put(SONGS, song);
    return song;
  });
  askToKeepData();
  return saved;
}

/**
 * Saves the song's transposition (songs.md, Transpose) and sets its edited time to now;
 * every other field stays. Resolves with the saved song, or null when the song is gone
 * (deleted in another tab: nothing is saved). A damaged stored record is never
 * overwritten (a bug in the caller, as in updateSong).
 * @param {string} id
 * @param {number} shift semitones, −11…+11 (0: as written)
 * @returns {Promise<import('../domain/songs.js').Song | null>}
 */
export async function setSongTranspose(id, shift) {
  if (songTranspose(shift) !== shift) throw new TypeError('Transposition not saved: not a whole number from −11 to +11');
  /** @type {import('../domain/songs.js').Song | null} */
  let saved = null;
  await change([SONGS], async (requests) => {
    const record = await requests.get(SONGS, id);
    if (record === undefined) return;
    const stored = validateSong(record);
    if (stored === null) throw new TypeError('Transposition not saved: the stored record is damaged');
    const { transpose: _old, ...rest } = stored;
    saved = { ...rest, ...(shift !== 0 && { transpose: shift }), updatedAt: changeTime(new Date().toISOString(), stored.updatedAt) };
    requests.put(SONGS, saved);
  });
  if (saved) askToKeepData();
  return saved;
}

/**
 * Saves the song's notation (songs.md, "Chords the app cannot read": the switch of the
 * unreadable chords panel) and sets its edited time to now; every other field stays,
 * the transposition too. Resolves with the saved song, or null when the song is gone
 * (nothing is saved). A damaged stored record is never overwritten.
 * @param {string} id
 * @param {import('../domain/songs.js').Notation} notation
 * @returns {Promise<import('../domain/songs.js').Song | null>}
 */
export async function setSongNotation(id, notation) {
  if (!NOTATIONS.includes(notation)) throw new TypeError('Notation not saved: not a notation');
  /** @type {import('../domain/songs.js').Song | null} */
  let saved = null;
  await change([SONGS], async (requests) => {
    const record = await requests.get(SONGS, id);
    if (record === undefined) return;
    const stored = validateSong(record);
    if (stored === null) throw new TypeError('Notation not saved: the stored record is damaged');
    saved = { ...stored, notation, updatedAt: changeTime(new Date().toISOString(), stored.updatedAt) };
    requests.put(SONGS, saved);
  });
  if (saved) askToKeepData();
  return saved;
}

/**
 * Removes the song from the device (nothing happens when there is none) and from
 * every setlist that has it, and leaves its deletion mark (data/database.js), in one
 * transaction: all of it is saved or nothing. This
 * is not a change of those setlists, so their changed time stays. A damaged stored
 * setlist stays untouched (it is not shown anyway).
 * @param {string} id
 * @returns {Promise<void>}
 */
export async function deleteSong(id) {
  await change([SONGS, SETLISTS], async (requests) => {
    for (const record of await requests.getAll(SETLISTS)) {
      const setlist = validateSetlist(record);
      if (setlist === null || !setlist.songIds.includes(id)) continue;
      requests.put(SETLISTS, { ...setlist, songIds: removeSong(setlist.songIds, id) });
    }
    requests.remove(SONGS, id);
  });
}

// The song record made of its stored part (id, times) and the fields, after the same
// checks as when reading it (Security: checked when saved and when read). A record
// that fails them is a bug in the caller, never written: it throws.
function songRecord(stored, { title, artist, key, tags, format, notation, text, source, video }) {
  const fields = { title, artist, key, tags, format, notation, text, source, video };
  const record = { ...stored, title, artist, key, format, notation, text };
  delete record.tags;
  if (tags.length > 0) record.tags = [...tags];
  if (source !== '') record.source = source;
  if (video !== '') record.video = video;
  if (record.importedAt === undefined) delete record.importedAt;
  if (record.transpose === undefined) delete record.transpose;
  const invalid = songFieldErrors(fields).map((error) => error.field);
  if (invalid.length > 0 || validateSong(record) === null) throw new TypeError(`Song not saved: invalid fields ${invalid.join(', ') || '(types)'}`);
  return record;
}
