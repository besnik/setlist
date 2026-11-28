// Songs in the domain (product spec songs.md): the song type and its header fields
// ("Song format (M4)", ADR 0008), the order of the song list and the search match.
// Pure logic, no browser APIs.

/**
 * A song. `text` is kept exactly as written; `format` says how to read it and
 * `notation` what its chord letters mean. Neither ever changes the text.
 * @typedef {object} Song
 * @property {string} id
 * @property {string} title
 * @property {string} artist empty when unknown
 * @property {string} key empty when the song has no key, e.g. 'Am'; in the song's notation
 * @property {string} text
 * @property {SongFormat} format
 * @property {Notation} notation
 * @property {string} [source] where the song came from, as plain text (e.g. 'akordy.sk'); never a link
 * @property {string} [importedAt] the date of import, 'YYYY-MM-DD'
 * @property {string} createdAt when the song was added, an ISO date-time ('2026-11-28T09:30:00.000Z')
 * @property {string} updatedAt when the song was last edited (the same as createdAt until then)
 */

/**
 * `plain`: "chords over lyrics", a line of chords above each line of lyrics.
 * `chordpro`: chords in square brackets inside the lyrics, e.g. '[G]Amazing [C]grace'.
 * @typedef {'plain' | 'chordpro'} SongFormat
 */

/**
 * `international`: B is B, Bb is B flat. `german` (Central European): H is B, B is B flat.
 * `unknown`: nobody knows; chords are shown as written (ADR 0008, amended in M5).
 * @typedef {'international' | 'german' | 'unknown'} Notation
 */

/** @type {readonly SongFormat[]} */
export const SONG_FORMATS = Object.freeze(['plain', 'chordpro']);

/** @type {readonly Notation[]} */
export const NOTATIONS = Object.freeze(['international', 'german', 'unknown']);

/**
 * The song's format; a missing or unknown one counts as `plain`, which shows every
 * line as written, so nothing is lost.
 * @param {unknown} format
 * @returns {SongFormat}
 */
export function songFormat(format) {
  return SONG_FORMATS.includes(/** @type {SongFormat} */ (format)) ? /** @type {SongFormat} */ (format) : 'plain';
}

/**
 * The song's notation; a missing or unrecognized one counts as `unknown`: the app
 * admits it does not know rather than guess.
 * @param {unknown} notation
 * @returns {Notation}
 */
export function songNotation(notation) {
  return NOTATIONS.includes(/** @type {Notation} */ (notation)) ? /** @type {Notation} */ (notation) : 'unknown';
}

/**
 * Splits a song text into lines; '\r\n' and '\r' (Windows and old Mac line ends)
 * count as one line break, like '\n'. Used by the readers of every format.
 * @param {string} text
 * @returns {string[]}
 */
export function splitLines(text) {
  return text.split(/\r\n|\r|\n/);
}

// A fixed collation instead of the device language, so the order is the same on
// every device. English collation sorts accented letters with their base letter
// (Čaj next to Caj); Slovak collation would put Č after all of C.
const collator = new Intl.Collator('en', { usage: 'sort' });

/**
 * Returns the songs sorted by title, ignoring letter case and accents; songs with
 * the same title keep a stable order by artist, then id. The input is not changed.
 * @param {Song[]} songs
 * @returns {Song[]}
 */
export function sortSongs(songs) {
  return [...songs].sort(
    (a, b) => collator.compare(a.title, b.title) || collator.compare(a.artist, b.artist) || collator.compare(a.id, b.id),
  );
}

/**
 * Lowercases the text and removes accents ('Pieseň' → 'piesen'), for matching.
 * @param {string} text
 * @returns {string}
 */
export function foldText(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/**
 * Returns the songs whose title, artist or key contains the query, ignoring letter
 * case, accents and spaces around the query. An empty query returns all songs.
 * @param {Song[]} songs
 * @param {string} query
 * @returns {Song[]}
 */
export function searchSongs(songs, query) {
  const needle = foldText(query.trim());
  if (needle === '') return songs;
  return songs.filter((song) => [song.title, song.artist, song.key].some((field) => foldText(field).includes(needle)));
}

/**
 * The song count line: '1 song', '4 songs'.
 * @param {number} count
 * @returns {string}
 */
export function songCountLabel(count) {
  return count === 1 ? '1 song' : `${count} songs`;
}
