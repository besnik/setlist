// The upload of *Create room* (live-room.md, *Start a room* and *Limits*; ADR P-0016,
// P-0010): the room's name and its one setlist. Pure rules, without the runtime's modules,
// so the router and unit tests in Node use them too.
//
// The upload is gzip of the JSON `{ "name": <room name>, "file": <Setlist file> }`.
// The file is checked by the app's own code of the import (readLibraryData of
// app/src/domain/library-file.js), the one check of the format, plus the room's rules:
// exactly one setlist, 1–LIMITS.songsPerSetlist songs, every song of the setlist in the
// file and no other song, no damaged record. Anything else is refused, so a room cannot
// store other data; and what the room keeps is written again from the checked records
// only (roomFileText), so a field the app does not know never reaches it. The private notes
// are left out here too (T-250): the app never sends them, a changed client could.

import { parseJson, readLibraryData, writeLibraryFile } from '../../app/src/domain/library-file.js';
import { cleanLine } from '../../app/src/domain/song-fields.js';
import { LIMITS } from './limits.js';

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * The checked upload: the room name (cleaned) and the setlist with its songs in the
 * setlist's order; or why it is refused (`too-big`: more songs than the limit).
 * @typedef {{ ok: true, name: string, setlist: import('../../app/src/domain/setlists.js').Setlist, songs: import('../../app/src/domain/songs.js').Song[] }
 *   | { ok: false, code: 'bad-request' | 'too-big' }} RoomUpload
 */

/**
 * The room name as kept: one line, trimmed (as the app's form cleans a line);
 * null when it is not well-formed Unicode (a lone surrogate would be stored changed) or
 * not 1–LIMITS.roomNameLength characters (UTF-16 code units, as a
 * text field of a browser counts them).
 * @param {unknown} name
 * @returns {string | null}
 */
export function roomName(name) {
  if (typeof name !== 'string' || !name.isWellFormed()) return null;
  const cleaned = cleanLine(name);
  return cleaned.length >= 1 && cleaned.length <= LIMITS.roomNameLength ? cleaned : null;
}

/**
 * Reads and checks the unpacked text of the upload.
 * @param {string} text
 * @returns {RoomUpload}
 */
export function readRoomUpload(text) {
  const badRequest = { ok: false, code: 'bad-request' };
  const data = parseJson(text);
  if (!isObject(data) || !isObject(data.file)) return badRequest;
  const name = roomName(data.name);
  if (name === null) return badRequest;
  // The cheap count first: more songs than a room takes is never checked one by one.
  if (Array.isArray(data.file.songs) && data.file.songs.length > LIMITS.songsPerSetlist) return { ok: false, code: 'too-big' };
  const read = readLibraryData(data.file);
  if (!read.ok) return badRequest;
  const { songs, setlists, damaged } = read.file;
  if (damaged.songs > 0 || damaged.setlists > 0 || setlists.length !== 1) return badRequest;
  const [setlist] = setlists;
  const byId = new Map(songs.map((song) => [song.id, song]));
  // A checked setlist holds each id once; with as many songs, all found, the two lists match.
  if (setlist.songIds.length === 0 || setlist.songIds.length !== songs.length) return badRequest;
  if (!setlist.songIds.every((id) => byId.has(id))) return badRequest;
  return { ok: true, name, setlist, songs: setlist.songIds.map((id) => ({ ...byId.get(id), privateNote: undefined })) };
}

/**
 * The text of the Setlist file the room keeps and later gives to its members: written
 * again from the checked records, the songs in the setlist's order.
 * @param {{ setlist: import('../../app/src/domain/setlists.js').Setlist, songs: import('../../app/src/domain/songs.js').Song[] }} upload
 * @param {number} createdAt when the room was created, milliseconds (the file's `exportedAt`)
 * @returns {string}
 */
export function roomFileText({ setlist, songs }, createdAt) {
  return writeLibraryFile({ songs, setlists: [setlist] }, new Date(createdAt).toISOString());
}
