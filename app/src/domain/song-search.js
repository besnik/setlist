// The song search (product spec songs.md, "Search"; setlists.md, "Choose songs"):
// one rule for every place that searches songs (the Songs screen, the song picker).
// A query is an object, so a later filter (e.g. tags) is one more field and one more
// condition here, without changes in the callers. Pure logic, no browser APIs.

/**
 * What the user searches for. `text` is the search field as typed.
 * @typedef {object} SongQuery
 * @property {string} text
 */

/** The query of an empty search field: every song matches. */
export const EMPTY_QUERY = Object.freeze({ text: '' });

/**
 * Lowercases the text and removes accents ('Pieseň' → 'piesen'), for matching.
 * @param {string} text
 * @returns {string}
 */
export function foldText(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/**
 * Turns a query into a test of one song, so the query is prepared once per search.
 * A song matches when its title or artist contains the text, ignoring letter
 * case, accents and spaces around the text; an empty text matches every song.
 * The key is not searched: a key is one or two letters, so it matches by accident.
 * @param {SongQuery} query
 * @returns {(song: import('./songs.js').Song) => boolean}
 */
function songMatcher(query) {
  const needle = foldText(query.text.trim());
  if (needle === '') return () => true;
  return (song) => [song.title, song.artist].some((field) => foldText(field).includes(needle));
}

/**
 * Whether the song matches the query. For a list of songs use `searchSongs`, which
 * prepares the query once.
 * @param {import('./songs.js').Song} song
 * @param {SongQuery} query
 * @returns {boolean}
 */
export function matchesSong(song, query) {
  return songMatcher(query)(song);
}

/**
 * Returns the songs that match the query, in their given order. The input is not changed.
 * @param {import('./songs.js').Song[]} songs
 * @param {SongQuery} query
 * @returns {import('./songs.js').Song[]}
 */
export function searchSongs(songs, query) {
  return songs.filter(songMatcher(query));
}

/**
 * Where the query's text first matches in `text`, by the rule of the search (ignoring
 * letter case, accents and spaces around the text), as indexes into `text` itself, so
 * a view can mark that part (songs.md, Search, T-150). Accents are folded one
 * character at a time, so the indexes stay those of the original text.
 * @param {string} text a title or an artist
 * @param {SongQuery} query
 * @returns {{ start: number, end: number } | null} end is exclusive; null when the
 *   text is empty or does not match
 */
export function matchRange(text, query) {
  const needle = foldText(query.text.trim());
  if (needle === '') return null;
  let folded = '';
  /** @type {number[]} for each index of `folded`, the index in `text` it came from */
  const origin = [];
  let index = 0;
  for (const char of text) {
    for (const part of foldText(char)) {
      folded += part;
      for (let i = 0; i < part.length; i += 1) origin.push(index);
    }
    index += char.length;
  }
  const found = folded.indexOf(needle);
  if (found === -1) return null;
  const last = origin[found + needle.length - 1];
  let end = last + String.fromCodePoint(text.codePointAt(last)).length;
  // A separate accent mark after the last letter belongs to it: keep it inside the match.
  while (end < text.length && /\p{M}/u.test(text[end])) end += 1;
  return { start: origin[found], end };
}
