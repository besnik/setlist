// The check of the songs and setlists inside a Setlist file (product spec
// import-export.md, "Checking the file"; ADR P-0010). Each record is checked exactly as
// a record read from storage (validateSong, validateSetlist), after its one-line
// fields are cleaned as the song form cleans them, and its times must leave room for
// later changes (hasUsableTimes); a record that fails, or whose id
// came earlier in the file, is damaged and counted. Pure logic, no browser APIs.
// The file's envelope (marker, version, limits) is checked in library-file.js.

import { cleanLine, cleanNote, validateSong } from './song-fields.js';
import { cleanSetlistName, validateSetlist } from './setlists.js';

/**
 * The records of one list of the file that can be used, in the order of the file,
 * and how many were damaged.
 * @template T
 * @typedef {object} CheckedRecords
 * @property {T[]} records
 * @property {number} damaged
 */

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const cleaned = (value) => (typeof value === 'string' ? cleanLine(value) : value);

// The times of a file's record end with the year 2999: a change is always saved with a
// later time (change-time.js), which must stay a date-time the app can read (isDateTime).
// ISO date-times compare as texts.
const TIMES_END = '3000';
const hasUsableTimes = ({ createdAt, updatedAt }) => createdAt < TIMES_END && updatedAt < TIMES_END;

/**
 * Checks one song of a file: the one-line fields (title, artist, key, source, video)
 * and the private note are cleaned, then the record is checked as a stored one. A title that is empty after
 * cleaning makes it damaged; an empty source means no source, an empty video no video, an empty note no note
 * (a video that is not a YouTube link is kept, as in storage). Unknown fields are
 * dropped; the text is kept exactly as in the file.
 * @param {unknown} record
 * @returns {import('./songs.js').Song | null} null when damaged
 */
export function checkFileSong(record) {
  if (!isObject(record)) return null;
  const { title, artist, key, source, video, privateNote } = /** @type {Record<string, unknown>} */ (record);
  const song = validateSong({
    ...record,
    title: cleaned(title),
    artist: cleaned(artist),
    key: cleaned(key),
    source: source === undefined ? undefined : cleaned(source),
    video: video === undefined ? undefined : cleaned(video),
    privateNote: typeof privateNote === 'string' ? cleanNote(privateNote) : privateNote,
  });
  if (song === null || song.title === '' || !hasUsableTimes(song)) return null;
  if (song.source === '') delete song.source;
  if (song.video === '') delete song.video;
  if (song.privateNote === '') delete song.privateNote;
  return song;
}

/**
 * Checks one setlist of a file: the name is cleaned, then the record is checked as a
 * stored one, on its song ids as they are in the file (more than the maximum, or an
 * id twice, make it damaged). Ids of songs that are not in the file stay: whether
 * such a song exists on the device is the import's question, not the file's.
 * @param {unknown} record
 * @returns {import('./setlists.js').Setlist | null} null when damaged
 */
export function checkFileSetlist(record) {
  if (!isObject(record)) return null;
  const { name } = /** @type {Record<string, unknown>} */ (record);
  const setlist = validateSetlist({ ...record, name: typeof name === 'string' ? cleanSetlistName(name) : name });
  return setlist !== null && hasUsableTimes(setlist) ? setlist : null;
}

/**
 * Checks every record of one list with `check`. A record whose id is the id of an
 * earlier usable record is damaged (the first one counts); a damaged record does not
 * claim its id, so a later good record with that id is used.
 * @template T
 * @param {unknown[]} list
 * @param {(record: unknown) => (T & { id: string }) | null} check
 * @returns {CheckedRecords<T>}
 */
function checkAll(list, check) {
  const seen = new Set();
  /** @type {T[]} */
  const records = [];
  let damaged = 0;
  for (const item of list) {
    const record = check(item);
    if (record === null || seen.has(record.id)) {
      damaged += 1;
      continue;
    }
    seen.add(record.id);
    records.push(record);
  }
  return { records, damaged };
}

/**
 * Checks the songs of a file (see checkFileSong and checkAll).
 * @param {unknown[]} list
 * @returns {CheckedRecords<import('./songs.js').Song>}
 */
export function checkFileSongs(list) {
  return checkAll(list, checkFileSong);
}

/**
 * Checks the setlists of a file (see checkFileSetlist and checkAll).
 * @param {unknown[]} list
 * @returns {CheckedRecords<import('./setlists.js').Setlist>}
 */
export function checkFileSetlists(list) {
  return checkAll(list, checkFileSetlist);
}
