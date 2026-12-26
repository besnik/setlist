// Song tags (product spec songs.md, "Song tags", M203): the one home of the tag rules —
// the clean-up of a tag, when two tags are the same tag, the order, the songbook's tags
// with their spelling, and the suggestions of the song form. Pure logic, no browser APIs.
//
// - A tag is cleaned as a one-line field (cleanLine of song-fields.js) and every run of
//   spaces inside it becomes one space. song-fields.js checks the limits (10 tags of 30
//   characters) and uses songTags for a stored or imported list; the two modules import
//   each other's functions only, never a value at load time.
// - Two tags are the same tag when equal ignoring letter case and accents, `ß` being
//   `ss` (foldText of the search). A song keeps its own spelling; where the app lists the songbook's tags,
//   a tag shows once, in the spelling the most songs use.

import { cleanLine, tagsError } from './song-fields.js';
import { foldText } from './song-search.js';
import { compareText } from './songs.js';

/** The most suggestions the song form shows at once. */
export const SUGGESTION_COUNT = 6;

/**
 * One tag of the songbook: its spelling (the one the most songs use), its key (the
 * same tag) and the number of songs that have it.
 * @typedef {object} LibraryTag
 * @property {string} tag
 * @property {string} key
 * @property {number} count
 */

/**
 * Cleans a tag: a one-line field, and every run of spaces inside becomes one space
 * ('  slow   dance ' → 'slow dance'). An empty result is no tag.
 * @param {string} tag
 * @returns {string}
 */
export function cleanTag(tag) {
  return cleanLine(tag).replace(/\s+/gu, ' ');
}

/**
 * The key of a tag: two tags with the same key are the same tag (letter case and
 * accents ignored: 'Folk' and 'folk', 'ľudovky' and 'ludovky', 'Spaß' and 'Spass').
 * @param {string} tag a cleaned tag
 * @returns {string}
 */
export function tagKey(tag) {
  return foldText(tag);
}

/**
 * Sorts tags as the songs are sorted (letters, ignoring letter case; accented letters
 * with their base letter). The input is not changed.
 * @param {readonly string[]} tags
 * @returns {string[]}
 */
export function sortTags(tags) {
  return [...tags].sort(compareText);
}

/**
 * The tags of a song as they are kept: each cleaned, empty ones dropped, of two that
 * are the same tag only the first kept, sorted. Does not check the limits
 * (song-fields.js does).
 * @param {readonly string[]} tags
 * @returns {string[]}
 */
export function songTags(tags) {
  const byKey = new Map();
  for (const tag of tags.map(cleanTag)) {
    if (tag !== '' && !byKey.has(tagKey(tag))) byKey.set(tagKey(tag), tag);
  }
  return sortTags([...byKey.values()]);
}

/**
 * Whether the two lists are the same tags as written (letter case and accents count;
 * the order does not). The "same content" of an import and the unsaved changes of the
 * form compare tags this way.
 * @param {readonly string[]} a
 * @param {readonly string[]} b
 */
export function sameTags(a, b) {
  const sorted = sortTags(b);
  return a.length === b.length && sortTags(a).every((tag, index) => tag === sorted[index]);
}

/**
 * Every tag of the songbook once (one per key), in the spelling the most songs use (a
 * tie: the spelling that sorts first), with the number of songs that have it; sorted.
 * @param {readonly import('./songs.js').Song[]} songs
 * @returns {LibraryTag[]}
 */
export function libraryTags(songs) {
  /** @type {Map<string, Map<string, number>>} key → spelling → number of songs */
  const spellings = new Map();
  for (const song of songs) {
    for (const tag of song.tags ?? []) {
      const key = tagKey(tag);
      const counts = spellings.get(key) ?? new Map();
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
      spellings.set(key, counts);
    }
  }
  const tags = [...spellings].map(([key, counts]) => {
    const [tag] = [...counts].sort(([a, countA], [b, countB]) => countB - countA || compareText(a, b))[0];
    const count = [...counts.values()].reduce((sum, value) => sum + value, 0);
    return { tag, key, count };
  });
  return tags.sort((a, b) => compareText(a.tag, b.tag));
}

/**
 * The spelling a tag gets when it is added in the song form: the songbook's spelling
 * of the same tag, or the tag cleaned when the songbook does not have it.
 * @param {string} tag as typed
 * @param {readonly import('./songs.js').Song[]} songs the songbook
 * @returns {string}
 */
export function spellingOf(tag, songs) {
  const cleaned = cleanTag(tag);
  const key = tagKey(cleaned);
  return libraryTags(songs).find((known) => known.key === key)?.tag ?? cleaned;
}

/**
 * The suggestions of the song form's tag input, at most SUGGESTION_COUNT, without the
 * tags the song already has: for a typed text the songbook's tags that contain it
 * (ignoring letter case, accents and spaces around), sorted; for an empty text the
 * tags the most songs have (a tie: in their sorted order).
 * @param {string} text the input as typed
 * @param {readonly import('./songs.js').Song[]} songs the songbook
 * @param {readonly string[]} tags the song's tags in the form
 * @returns {string[]}
 */
export function suggestTags(text, songs, tags) {
  const has = new Set(tags.map(tagKey));
  const needle = foldText(cleanTag(text));
  const candidates = libraryTags(songs).filter((known) => !has.has(known.key));
  const chosen = needle === ''
    ? [...candidates].sort((a, b) => b.count - a.count)
    : candidates.filter((known) => known.key.includes(needle));
  return chosen.slice(0, SUGGESTION_COUNT).map((known) => known.tag);
}

/**
 * The song form adds a typed tag (songs.md, "Tags in the song form"): cleaned, in the
 * songbook's spelling (spellingOf), in its sorted place. A tag the song already has
 * (the same tag) or an empty one changes nothing; a tag that would break a limit (an
 * 11th tag, more than 30 characters) is not added and the error says why
 * (tagsError of song-fields.js). No error means the input may be emptied.
 * @param {readonly string[]} tags the song's tags in the form
 * @param {string} text as typed
 * @param {readonly import('./songs.js').Song[]} songs the songbook
 * @returns {{ tags: string[], error: import('./song-fields.js').InputError | null }}
 */
export function addTag(tags, text, songs) {
  const cleaned = cleanTag(text);
  const key = tagKey(cleaned);
  if (cleaned === '' || tags.some((tag) => tagKey(tag) === key)) return { tags: [...tags], error: null };
  const added = [...tags, spellingOf(cleaned, songs)];
  const error = tagsError(added);
  return { tags: error === null ? sortTags(added) : [...tags], error };
}

/**
 * The song form takes a typed text with commas (songs.md, "Tags in the song form"): each
 * part before a comma is added as by addTag; the first part that is not taken stays in
 * the input with the rest (without a comma that ends the text), and its error says
 * why. Without a comma nothing is added and the text stays as typed.
 * @param {readonly string[]} tags the song's tags in the form
 * @param {string} value the input as typed
 * @param {readonly import('./songs.js').Song[]} songs the songbook
 * @returns {{ tags: string[], text: string, error: import('./song-fields.js').InputError | null }}
 */
export function addTypedTags(tags, value, songs) {
  const parts = value.split(',');
  let text = /** @type {string} */ (parts.pop());
  let current = [...tags];
  for (let index = 0; index < parts.length; index += 1) {
    const result = addTag(current, parts[index], songs);
    current = result.tags;
    if (result.error !== null) {
      text = [...parts.slice(index), text].join(',').replace(/,$/u, '');
      return { tags: current, text, error: result.error };
    }
  }
  return { tags: current, text, error: null };
}
