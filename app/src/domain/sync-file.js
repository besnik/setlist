// The sync file (product spec sync.md, "Notes for Design / Engineering"; ADRs P-0010
// and P-0014): the one file in the user's cloud that holds the library for sync. It is
// a Setlist file of version 1 (library-file.js) with two more fields: `syncVersion`
// and `deleted`, the deletion marks. So the import reads it as any Setlist file and
// ignores the marks (sync.md, "Other features with sync").
//
// Unlike an import, sync writes the file back. A record field this app does not know
// would be dropped and lost for the device that wrote it, so the shape of the records
// is pinned to `syncVersion` (a unit test guards it): a new field of a song or a
// setlist raises SYNC_VERSION, and an older app refuses the file ("Update the app")
// instead of rewriting it. For the same reason the reader is strict: a file with any
// record it cannot use is damaged as a whole and is never overwritten.
//
// Pure logic, no browser APIs: the cloud, the merge and the storage are other modules'
// work.

import { FILE_MARKER, FILE_VERSION, parseJson, setlistEntry, songEntry } from './library-file.js';
import { validateSetlist } from './setlists.js';
import { isDateTime, validateSong } from './song-fields.js';

/**
 * The version of the sync file this app writes and the newest it reads. Raise it
 * when a field of a song, a setlist or a deletion mark is added, renamed or changes
 * its meaning, or a field gets a new allowed value (a new `format` or `notation`, a
 * wider `transpose`): the checks of storage would turn an unknown value into the
 * default and sync would write that back (and update the pinned lists of the unit test).
 */
export const SYNC_VERSION = 1;

/**
 * A deletion mark (sync.md, "Merge"): a song or setlist with this id was deleted at
 * `deletedAt`. Song and setlist ids are separate: a mark names its kind.
 * @typedef {object} DeletionMark
 * @property {'song' | 'setlist'} kind
 * @property {string} id
 * @property {string} deletedAt an ISO date-time
 */

/**
 * The library as it is in a sync file.
 * @typedef {object} SyncLibrary
 * @property {import('./songs.js').Song[]} songs
 * @property {import('./setlists.js').Setlist[]} setlists
 * @property {DeletionMark[]} deleted
 */

/**
 * Why a sync file cannot be used; sync turns it into its message.
 * - `newer-version`: written by a newer version of the app (a higher `syncVersion` or
 *   `fileVersion`): nothing is written.
 * - `damaged`: not JSON, not a sync file, or any record or mark in it cannot be used:
 *   the file is not overwritten.
 * @typedef {{ code: 'newer-version' } | { code: 'damaged' }} SyncFileError
 */

/** @typedef {{ ok: true, library: SyncLibrary } | { ok: false, error: SyncFileError }} SyncReadResult */

const KINDS = Object.freeze(['song', 'setlist']);
const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const isVersion = (value) => Number.isSafeInteger(value) && value >= 1;

const markEntry = ({ kind, id, deletedAt }) => ({ kind, id, deletedAt });

/**
 * Writes the sync file's text: a Setlist file of version 1 with `syncVersion` and the
 * deletion marks, the songs, setlists and marks in the order given. Only the fields of
 * the `Song`, `Setlist` and `DeletionMark` types are written. Not indented: the file
 * is read by the app, not by a person, and its size counts for the upload.
 * @param {SyncLibrary} library
 * @param {string} writtenAt the time of the write, an ISO date-time (the `exportedAt`
 *   of the Setlist file)
 * @returns {string}
 */
export function writeSyncFile({ songs, setlists, deleted }, writtenAt) {
  return JSON.stringify({
    app: FILE_MARKER,
    fileVersion: FILE_VERSION,
    syncVersion: SYNC_VERSION,
    exportedAt: writtenAt,
    songs: songs.map(songEntry),
    setlists: setlists.map(setlistEntry),
    deleted: deleted.map(markEntry),
  });
}

/**
 * Checks one deletion mark, of the file or of storage; null when it cannot be used.
 * @param {unknown} record
 * @returns {DeletionMark | null}
 */
export function validateDeletionMark(record) {
  if (!isObject(record)) return null;
  const { kind, id, deletedAt } = /** @type {Record<string, unknown>} */ (record);
  if (!KINDS.includes(/** @type {string} */ (kind)) || typeof id !== 'string' || id === '' || !isDateTime(deletedAt)) return null;
  return { kind: /** @type {'song' | 'setlist'} */ (kind), id, deletedAt: /** @type {string} */ (deletedAt) };
}

/**
 * Checks every record of one list; null when any cannot be used or an id comes twice.
 * @template T
 * @param {unknown[]} list
 * @param {(record: unknown) => T | null} check
 * @param {(record: T) => string} keyOf
 * @param {Set<string>} keys the keys seen so far, shared between the lists
 * @returns {T[] | null}
 */
function checkAll(list, check, keyOf, keys) {
  const records = [];
  for (const item of list) {
    const record = check(item);
    if (record === null) return null;
    const key = keyOf(record);
    if (keys.has(key)) return null;
    keys.add(key);
    records.push(record);
  }
  return records;
}

/**
 * Reads and checks a sync file's text: JSON, the marker, the versions (a newer one is
 * refused before the lists are looked at), the lists, then every record: a song and a
 * setlist exactly as a record read from storage (validateSong, validateSetlist), a
 * deletion mark by its kind, id and time. An id that comes twice in its kind, or as a
 * record and a mark of the same kind, makes the file damaged (an id is a record or a
 * mark, never both). Setlists may name songs that are not in the file; the merge takes
 * care of them. An empty library is a valid file. Fields the app does not know are
 * ignored.
 * @param {string} text the file's content
 * @returns {SyncReadResult}
 */
export function readSyncFile(text) {
  const damaged = /** @type {SyncReadResult} */ ({ ok: false, error: { code: 'damaged' } });
  const data = parseJson(text);
  if (!isObject(data) || data.app !== FILE_MARKER) return damaged;
  const { fileVersion, syncVersion, songs, setlists, deleted } = data;
  if (!isVersion(fileVersion) || !isVersion(syncVersion)) return damaged;
  if (fileVersion > FILE_VERSION || syncVersion > SYNC_VERSION) return { ok: false, error: { code: 'newer-version' } };
  if (!Array.isArray(songs) || !Array.isArray(setlists) || !Array.isArray(deleted)) return damaged;
  const keys = new Set();
  const checkedSongs = checkAll(songs, validateSong, (song) => `song:${song.id}`, keys);
  const checkedSetlists = checkAll(setlists, validateSetlist, (setlist) => `setlist:${setlist.id}`, keys);
  const checkedMarks = checkAll(deleted, validateDeletionMark, (mark) => `${mark.kind}:${mark.id}`, keys);
  if (checkedSongs === null || checkedSetlists === null || checkedMarks === null) return damaged;
  return { ok: true, library: { songs: checkedSongs, setlists: checkedSetlists, deleted: checkedMarks } };
}
