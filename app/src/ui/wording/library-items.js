// Songs and setlists named and counted in one line, for the questions and results of an
// import (import-export.md) and the conflicts of a sync (sync.md), which speak of both.
// Plain text in the language shown; the caller escapes it.

import { artistName } from '../components/artist-name.js';
import { t } from '../texts.js';

/** "Hallelujah — Leonard Cohen", with "Unknown artist" when it is empty. */
export const songLine = (/** @type {{ title: string, artist: string }} */ { title, artist }) => `${title} — ${artistName(artist)}`;

/** "Friday gig (setlist)", so a setlist is told apart from a song. */
export const setlistLine = (/** @type {string} */ name) => t('common.setlistLine', { name });

/** How songs and how setlists are counted. @typedef {{ songs: (count: number) => string, setlists: (count: number) => string }} CountWords */

/** @type {CountWords} */
const PLAIN = {
  songs: (count) => t('common.songs', { count }),
  setlists: (count) => t('common.setlists', { count }),
};

/**
 * The counts that are not zero, songs first: ["3 songs", "1 setlist"].
 * @param {{ songs: number, setlists: number }} counts
 * @param {CountWords} [words] e.g. for "3 new songs"
 * @returns {string[]}
 */
export const countTexts = ({ songs, setlists }, words = PLAIN) => [songs > 0 && words.songs(songs), setlists > 0 && words.setlists(setlists)].filter((text) => text !== false);

/**
 * The same inside a sentence: "3 songs and 1 setlist", "3 songs" or "1 setlist".
 * @param {{ songs: number, setlists: number }} counts
 * @param {CountWords} [words]
 * @returns {string}
 */
export function itemsText(counts, words) {
  const texts = countTexts(counts, words);
  return texts.length === 2 ? t('common.songsAndSetlists', { songs: texts[0], setlists: texts[1] }) : texts.join('');
}
