// Uploads of *Create room* for the server's tests (worker/src/room-file.js, T-205): a
// Setlist file with one setlist of `count` songs, the body `{ name, file }` and its gzip.

import { gzip } from '../../worker/src/upload.js';

const TIME = '2026-12-21T18:00:00.000Z';

/** The id of the n-th song of the tests. */
export const songId = (n) => `5e0f6a1c-0000-4000-8000-${String(n).padStart(12, '0')}`;

/**
 * A song as the app writes it into a Setlist file.
 * @param {number} n
 * @param {object} [fields] fields to change
 */
export const song = (n, fields = {}) => ({
  id: songId(n),
  title: `Song ${n}`,
  artist: 'Band',
  key: 'G',
  format: 'chordpro',
  notation: 'german',
  text: `{start_of_verse}\n[G]Line of song [D]${n}\n{end_of_verse}`,
  createdAt: TIME,
  updatedAt: TIME,
  ...fields,
});

/**
 * A Setlist file with one setlist of the songs 1…count, in that order.
 * @param {number} count
 * @returns {object}
 */
export function setlistFile(count) {
  const songs = Array.from({ length: count }, (_, index) => song(index + 1));
  return {
    app: 'setlist',
    jsonVersion: 1,
    exportedAt: TIME,
    songs,
    setlists: [{ id: '7a1b2c3d-0000-4000-8000-000000000001', name: 'Friday gig', songIds: songs.map((item) => item.id), createdAt: TIME, updatedAt: TIME }],
  };
}

/**
 * The gzip body of *Create room*.
 * @param {unknown} upload usually `{ name, file }`; a string is packed as it is
 * @returns {Promise<Uint8Array>}
 */
export const uploadBody = (upload) => gzip(typeof upload === 'string' ? upload : JSON.stringify(upload));
