// The Setlist file (product spec import-export.md, "The Setlist file" and "Checking
// the file"; ADR P-0010): the one file format of every export and of the import. Writes
// songs and setlists into the file's JSON text, and reads a file's text back into
// checked songs and setlists or one error. This is a lasting contract: every later
// version of the app reads files of jsonVersion 1 (ADR P-0015). The records inside are checked in
// library-file-records.js, the file names are in export-file-names.js. Pure logic, no
// browser APIs: reading the file from the device and saving the import are other
// layers' work.

import { checkFileSetlists, checkFileSongs } from './library-file-records.js';

/** The marker of a Setlist file (its `app` field). */
export const FILE_MARKER = 'setlist';

/** jsonVersion: the version of the file's JSON that this app writes and the newest it reads (ADR P-0015). */
export const JSON_VERSION = 1;

/**
 * The limits of an imported file: its size in bytes (checked before it is read) and
 * the numbers of songs and setlists in it. A megabyte is 1024 × 1024 bytes, as most
 * devices show file sizes.
 */
export const FILE_LIMITS = Object.freeze({ megabytes: 20, bytes: 20 * 1024 * 1024, songs: 5000, setlists: 1000 });

/**
 * Why a file cannot be imported; the screen turns it into its message.
 * - `too-big`: larger than FILE_LIMITS.bytes; `megabytes` is its size, rounded up.
 * - `not-setlist-file`: not JSON, no marker, no valid `jsonVersion`, or `songs` or
 *   `setlists` missing or not a list.
 * - `newer-version`: made by a newer version of the file format.
 * - `too-many-songs`, `too-many-setlists`: `count` is the number in the file.
 * - `empty`: no song and no setlist in it can be used.
 * @typedef {{ code: 'too-big', megabytes: number }
 *   | { code: 'not-setlist-file' }
 *   | { code: 'newer-version' }
 *   | { code: 'too-many-songs', count: number }
 *   | { code: 'too-many-setlists', count: number }
 *   | { code: 'empty' }} FileError
 */

/**
 * A file that was read and checked: its usable songs and setlists in the order of
 * the file (only the fields of the `Song` and `Setlist` types) and the numbers of
 * damaged records left out. A setlist's song ids are as in the file; ids that name
 * no song are for the import to leave out.
 * @typedef {object} LibraryFile
 * @property {import('./songs.js').Song[]} songs
 * @property {import('./setlists.js').Setlist[]} setlists
 * @property {{ songs: number, setlists: number }} damaged
 */

/** @typedef {{ ok: true, file: LibraryFile } | { ok: false, error: FileError }} ReadResult */

/**
 * The error for a file of this size, or null when it is small enough to be read.
 * @param {number} bytes the file's size
 * @returns {FileError | null}
 */
export function fileSizeError(bytes) {
  if (bytes <= FILE_LIMITS.bytes) return null;
  return { code: 'too-big', megabytes: Math.ceil(bytes / (1024 * 1024)) };
}

/**
 * A song as written into the file: the fields of the stored record in a fixed order;
 * `transpose`, `source`, `video`, `tags`, `privateNote` and `importedAt` only when the song has them. Also
 * the sync file's song (sync-file.js) and the song an import plan stores (import-plan.js).
 * @param {import('./songs.js').Song} song
 * @returns {import('./songs.js').Song}
 */
export const songEntry = (song) => {
  const { id, title, artist, key, tags, privateNote, format, notation, transpose, text, source, video, importedAt, createdAt, updatedAt } = song;
  return {
    id, title, artist, key, format, notation,
    ...(transpose !== undefined && { transpose }),
    text,
    ...(source !== undefined && { source }),
    ...(video !== undefined && { video }),
    ...(tags !== undefined && { tags: [...tags] }),
    ...(privateNote !== undefined && { privateNote }),
    ...(importedAt !== undefined && { importedAt }),
    createdAt, updatedAt,
  };
};
/**
 * A setlist as written into the file (and into the sync file): its fields in a fixed order.
 * @param {import('./setlists.js').Setlist} setlist
 * @returns {object}
 */
export const setlistEntry = ({ id, name, songIds, createdAt, updatedAt }) => ({ id, name, songIds: [...songIds], createdAt, updatedAt });

/**
 * Writes the file's text: the marker, the version, the time of the export, and the
 * songs and setlists as given (in their order; either list may be empty). Only the
 * fields of the `Song` and `Setlist` types are written. Indented, so a person can
 * read it.
 * @param {{ songs: import('./songs.js').Song[], setlists: import('./setlists.js').Setlist[] }} content
 * @param {string} exportedAt the time of the export, an ISO date-time
 * @returns {string}
 */
export function writeLibraryFile({ songs, setlists }, exportedAt) {
  const file = {
    app: FILE_MARKER,
    jsonVersion: JSON_VERSION,
    exportedAt,
    songs: songs.map(songEntry),
    setlists: setlists.map(setlistEntry),
  };
  return `${JSON.stringify(file, null, 2)}\n`;
}

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Parses the text as JSON; undefined when it is not JSON. A byte order mark at the
 * start (some editors write one) is ignored. Also used by sync-file.js.
 * @param {string} text
 * @returns {unknown}
 */
export function parseJson(text) {
  try {
    return JSON.parse(text.startsWith('﻿') ? text.slice(1) : text);
  } catch (error) {
    if (error instanceof SyntaxError) return undefined;
    throw error;
  }
}

/**
 * Reads and checks a file's text, in the order of the spec: JSON, the marker and the
 * version (a newer version is refused before its lists are looked at, as it may name
 * them differently), the lists, the numbers of songs and setlists, then every record
 * (library-file-records.js). Nothing in the text is ever run; fields the app does not
 * know are ignored.
 * @param {string} text the file's content
 * @returns {ReadResult}
 */
export function readLibraryFile(text) {
  return readLibraryData(parseJson(text));
}

/**
 * Checks a file's content that was already parsed from JSON, as readLibraryFile does
 * after parsing. The live room's server (worker/src/room-file.js) reads the Setlist file
 * inside a larger JSON body with it.
 * @param {unknown} data the parsed JSON; undefined when the text was not JSON
 * @returns {ReadResult}
 */
export function readLibraryData(data) {
  const notSetlistFile = { ok: false, error: { code: 'not-setlist-file' } };
  if (!isObject(data) || data.app !== FILE_MARKER) return notSetlistFile;
  const { jsonVersion, songs, setlists } = data;
  if (!Number.isSafeInteger(jsonVersion) || jsonVersion < 1) return notSetlistFile;
  if (jsonVersion > JSON_VERSION) return { ok: false, error: { code: 'newer-version' } };
  if (!Array.isArray(songs) || !Array.isArray(setlists)) return notSetlistFile;
  if (songs.length > FILE_LIMITS.songs) return { ok: false, error: { code: 'too-many-songs', count: songs.length } };
  if (setlists.length > FILE_LIMITS.setlists) return { ok: false, error: { code: 'too-many-setlists', count: setlists.length } };
  const checkedSongs = checkFileSongs(songs);
  const checkedSetlists = checkFileSetlists(setlists);
  if (checkedSongs.records.length === 0 && checkedSetlists.records.length === 0) return { ok: false, error: { code: 'empty' } };
  return {
    ok: true,
    file: {
      songs: checkedSongs.records,
      setlists: checkedSetlists.records,
      damaged: { songs: checkedSongs.damaged, setlists: checkedSetlists.damaged },
    },
  };
}
