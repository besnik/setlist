// Song repository: the only way the app reads and writes songs (ARCHITECTURE.md, data
// layer; ADR 0009). Songs live in the database on the device (data/database.js), one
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

import { SONGS, get, getAll, put, remove } from './database.js';
import { SAMPLE_SONGS } from './sample-songs.js';
import { songFieldErrors, validateSong } from '../domain/song-fields.js';

// The failures of a browser that refuses storage or has none (data/database.js).
const STORAGE_REFUSED = new Set(['StorageUnavailableError', 'SecurityError']);

/**
 * Returns all songs, in no particular order, and the number of stored records left
 * out because they are damaged. Callers get copies they may change.
 * @returns {Promise<{ songs: import('../domain/songs.js').Song[], skipped: number }>}
 */
export async function listSongs() {
  const records = await readOrSamples(() => getAll(SONGS), () => samplesInMemory());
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
  const record = await readOrSamples(() => get(SONGS, id), () => samplesInMemory().find((song) => song.id === id));
  return record === undefined ? null : validateSong(record);
}

/**
 * Saves a new song with a random id; its added and edited times are now.
 * @param {import('../domain/song-fields.js').SongFields} fields cleaned and without errors (songFieldErrors)
 * @returns {Promise<import('../domain/songs.js').Song>}
 */
export async function addSong(fields) {
  const now = new Date().toISOString();
  return save({ id: crypto.randomUUID(), createdAt: now, updatedAt: now }, fields);
}

/**
 * Saves the changed fields of a song and sets its edited time to now; the added time
 * and the date of import stay. A song deleted in another tab meanwhile is saved again
 * (with its added time now), so nothing typed is lost. A damaged stored record is
 * never overwritten (it stays in storage untouched): that is a bug in the caller,
 * since a damaged song is not shown and cannot be edited.
 * @param {string} id
 * @param {import('../domain/song-fields.js').SongFields} fields cleaned and without errors (songFieldErrors)
 * @returns {Promise<import('../domain/songs.js').Song>}
 */
export async function updateSong(id, fields) {
  const now = new Date().toISOString();
  const record = await get(SONGS, id);
  const stored = record === undefined ? null : validateSong(record);
  if (record !== undefined && stored === null) throw new TypeError('Song not saved: its stored record is damaged');
  const kept = stored ? { createdAt: stored.createdAt, importedAt: stored.importedAt } : { createdAt: now };
  return save({ id, ...kept, updatedAt: now }, fields);
}

/**
 * Removes the song from the device (nothing happens when there is none).
 * @param {string} id
 * @returns {Promise<void>}
 */
export async function deleteSong(id) {
  await remove(SONGS, id);
}

// Writes the song made of its stored part (id, times) and the fields, after the same
// checks as when reading it (Security: checked when saved and when read). A record
// that fails them is a bug in the caller, never written.
async function save(stored, { title, artist, key, format, notation, text, source }) {
  const fields = { title, artist, key, format, notation, text, source };
  const record = { ...stored, title, artist, key, format, notation, text };
  if (source !== '') record.source = source;
  if (record.importedAt === undefined) delete record.importedAt;
  const invalid = songFieldErrors(fields).map((error) => error.field);
  if (invalid.length > 0 || validateSong(record) === null) throw new TypeError(`Song not saved: invalid fields ${invalid.join(', ') || '(types)'}`);
  await put(SONGS, record);
  askToKeepData();
  return record;
}

// Asks the browser to keep the app's data under storage pressure (persistent
// storage). The answer changes nothing visible, so it is not awaited; a failure is
// unexpected and reaches the app's log of uncaught errors. Missing outside a secure
// context and in old browsers.
function askToKeepData() {
  const storage = globalThis.navigator?.storage;
  if (!storage?.persisted || !storage.persist) return;
  storage.persisted().then((persisted) => persisted || storage.persist());
}

// Reads from storage; when storage is refused or not there, the fallback (the sample
// songs in memory). Any other failure (also a closed database) is rethrown.
async function readOrSamples(read, fallback) {
  try {
    return await read();
  } catch (error) {
    if (!STORAGE_REFUSED.has(error?.name)) throw error;
    return fallback();
  }
}

// The sample songs as on the very first start, made fresh for each read (callers get
// copies); their added and edited times are the time of the read.
function samplesInMemory() {
  const now = new Date().toISOString();
  return SAMPLE_SONGS.map((song) => ({ ...structuredClone(song), createdAt: now, updatedAt: now }));
}
