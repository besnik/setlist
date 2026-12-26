// The song search (product spec songs.md, "Search" and "Song tags"; setlists.md,
// "Choose songs"): one rule for every place that searches songs (the Songs screen, the
// song picker, Export songs). A query is the search text and the tag that is on (M203):
// a song shows when it has the tag and matches the text. Pure logic, no browser APIs.

/**
 * What the user searches for. `text` is the search field as typed; `tag` is the key of
 * the tag that is on (`tagKey` of domain/song-tags.js, the same as `foldText`), '' for none.
 * @typedef {object} SongQuery
 * @property {string} text
 * @property {string} tag
 */

/** The query of an empty search field without a tag: every song matches. */
export const EMPTY_QUERY = Object.freeze({ text: '', tag: '' });

/**
 * The query after a tap on a tag's chip (songs.md, Filter by a tag): the tag that was
 * off is on (in place of any other), the tag that was on is off.
 * @param {SongQuery} query
 * @param {string} key the key of the tapped tag
 * @returns {SongQuery}
 */
export function toggleTag(query, key) {
  return { ...query, tag: query.tag === key ? '' : key };
}

/**
 * Lowercases the text, removes accents ('Pieseň' → 'piesen') and writes the German `ß`
 * as `ss` ('Straße' → 'strasse'), for matching.
 * @param {string} text
 * @returns {string}
 */
export function foldText(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('ß', 'ss');
}

/**
 * Turns a query into a test of one song, so the query is prepared once per search.
 * A song matches when it has the tag that is on (any spelling of the same tag) and
 * its title, its artist or one of its tags contains the text, ignoring letter case,
 * accents and spaces around the text; an empty text and no tag match every song.
 * The key is not searched: a key is one or two letters, so it matches by accident.
 * @param {SongQuery} query
 * @returns {(song: import('./songs.js').Song) => boolean}
 */
function songMatcher(query) {
  const needle = foldText(query.text.trim());
  const { tag } = query;
  return (song) => {
    const tags = (song.tags ?? []).map(foldText);
    if (tag !== '' && !tags.includes(tag)) return false;
    return needle === '' || [foldText(song.title), foldText(song.artist), ...tags].some((field) => field.includes(needle));
  };
}

/**
 * Whether the text or the tag of the query narrows the list (the count then reads
 * "5 of 42"; songs.md, Song list, Song tags).
 * @param {SongQuery} query
 */
export function isFiltered(query) {
  return query.text.trim() !== '' || query.tag !== '';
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
 * a view can mark that part (songs.md, Search, T-150). The text is folded one
 * character at a time, so the indexes stay those of the original text; a match that
 * ends or starts in the middle of a `ß` (`ss`) takes the whole letter.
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
