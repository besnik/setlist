// The setlist of a live room on its way (live-room.md, *Start a room*, *Switching
// songs*): packed with gzip for *Create room*, unpacked and checked when a room sends
// it. Both are a Setlist file (domain/library-file.js), the one format of the app.

import { readLibraryFile, writeLibraryFile } from '../../domain/library-file.js';

/**
 * The setlist a room plays: one setlist and its songs in its order.
 * @typedef {{ setlist: import('../../domain/setlists.js').Setlist, songs: import('../../domain/songs.js').Song[] }} RoomSetlist
 */

/**
 * The body of *Create room*: gzip of `{ "name", "file" }`. The setlist goes with exactly
 * the songs given, as the server refuses a setlist that names a song not in the file
 * (e.g. one deleted from the library). The private notes stay on this device (songs.md,
 * "Private note"): this is the one way of a song to the server.
 * @param {string} name the room name
 * @param {RoomSetlist} roomSetlist
 * @param {string} now the time of the export, an ISO date-time
 * @returns {Promise<ArrayBuffer>}
 */
export function packUpload(name, { setlist, songs }, now) {
  const sent = songs.map((song) => ({ ...song, privateNote: undefined }));
  const file = writeLibraryFile({ songs: sent, setlists: [{ ...setlist, songIds: songs.map((song) => song.id) }] }, now);
  // Parsed and written again without the file's indentation, which counts to the server's limit.
  const upload = JSON.stringify({ name, file: JSON.parse(file) });
  return new Response(new Blob([upload]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
}

/**
 * The setlist a room sent as gzip bytes, checked as any imported file. Its size has no
 * limit here: the server refused anything larger than its own when the room was created.
 * @param {ArrayBuffer} bytes
 * @returns {Promise<RoomSetlist | null>} null when it cannot be read or is not one whole setlist
 */
export async function unpackSetlist(bytes) {
  let text;
  try {
    text = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    return null; // no gzip, or cut off
  }
  const read = readLibraryFile(text);
  if (!read.ok) return null;
  const { songs, setlists: [setlist, ...others], damaged } = read.file;
  if (setlist === undefined || others.length > 0 || damaged.songs > 0 || damaged.setlists > 0) return null;
  const byId = new Map(songs.map((song) => [song.id, song]));
  const inOrder = setlist.songIds.map((id) => byId.get(id));
  // A missing song would shift the positions by which the room names its current song.
  return inOrder.includes(undefined) ? null : { setlist, songs: /** @type {typeof songs} */ (inOrder) };
}
