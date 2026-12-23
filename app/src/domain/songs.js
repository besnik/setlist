// Songs in the domain (product spec songs.md): the song type and its header fields
// ("Song format (M4)", ADR P-0008), the order of the song list and the count label.
// The search is in song-search.js. Pure logic, no browser APIs.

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
 * @property {string} [video] a YouTube link to a recording, as the user wrote it
 *   (songs.md, "Video"); may be a text that is not one (from a file): then no video
 * @property {string[]} [tags] short labels the user groups songs by (songs.md, "Song tags",
 *   M203): 1–10 cleaned tags, never the same tag twice, sorted (song-tags.js); left out when none
 * @property {string} [privateNote] the musician's own note (songs.md, "Private note", T-232), cleaned plain
 *   text with line breaks; left out when none; never sent to a live room
 * @property {string} [importedAt] the date of import, 'YYYY-MM-DD'
 * @property {number} [transpose] the transposition, whole semitones −11…+11 other than 0
 *   (songs.md, Transpose); left out when the song is not transposed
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
 * `unknown`: nobody knows; chords are shown as written (ADR P-0008, amended in M5).
 * @typedef {'international' | 'german' | 'unknown'} Notation
 */

/** @type {readonly SongFormat[]} */
export const SONG_FORMATS = Object.freeze(['plain', 'chordpro']);

/** @type {readonly Notation[]} */
export const NOTATIONS = Object.freeze(['international', 'german', 'unknown']);

/**
 * The notation a new song starts with (`german`: most of the app's users are Slovak and
 * Czech musicians); the app never guesses another (songs.md).
 * @type {Notation}
 */
export const DEFAULT_NOTATION = 'german';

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

/** The largest transposition either way, in semitones (songs.md, Transpose). */
export const TRANSPOSE_LIMIT = 11;

/**
 * The song's transposition: a whole number of semitones from −11 to +11; a missing or
 * bad value counts as 0 (not as a damaged song).
 * @param {unknown} value
 * @returns {number}
 */
export function songTranspose(value) {
  return Number.isInteger(value) && Math.abs(/** @type {number} */ (value)) <= TRANSPOSE_LIMIT ? /** @type {number} */ (value) || 0 : 0;
}

/**
 * The song with this transposition (0 leaves the field out); every other field stays.
 * Throws on a bad value: a bug in the caller, never saved.
 * @param {Song} song
 * @param {number} shift semitones, −11…+11 (0: as written)
 * @returns {Song}
 */
export function withTranspose(song, shift) {
  if (songTranspose(shift) !== shift) throw new TypeError('Transposition not saved: not a whole number from −11 to +11');
  const { transpose: _old, ...rest } = song;
  return shift === 0 ? rest : { ...rest, transpose: shift };
}

/**
 * The transposition after one step down (−1) or up (+1); past ±11 it is 0 again
 * (twelve semitones are the same key).
 * @param {number} shift −11…+11
 * @param {-1 | 1} step
 * @returns {number}
 */
export function stepTranspose(shift, step) {
  const next = shift + step;
  return Math.abs(next) > TRANSPOSE_LIMIT ? 0 : next;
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
 * Compares two texts in the order of the song list (letters, ignoring letter case;
 * accented letters with their base letter), the same on every device. Also the order
 * of tags (song-tags.js).
 * @type {(a: string, b: string) => number}
 */
export const compareText = collator.compare;

/**
 * Returns the songs sorted by title, ignoring letter case and accents; songs with
 * the same title keep a stable order by artist, then id. The input is not changed.
 * @param {Song[]} songs
 * @returns {Song[]}
 */
export function sortSongs(songs) {
  return [...songs].sort(
    (a, b) => compareText(a.title, b.title) || compareText(a.artist, b.artist) || compareText(a.id, b.id),
  );
}

/**
 * The song count line: '1 song', '4 songs'.
 * @param {number} count
 * @returns {string}
 */
export function songCountLabel(count) {
  return count === 1 ? '1 song' : `${count} songs`;
}
