// Chords the app cannot read (product spec songs.md, "Song view (M3)", "Chords the app
// cannot read" (T-101)): which chords of a song transposing leaves as written, so the
// sheets mark them and the Song view lists them in its warning panel — ambiguous chords
// (`H` in an `international` song; `B#`, `Bb`, `Hb` in a `german` song) and, in a
// `chordpro` song, brackets that are neither a chord of the pattern nor a bar mark.
// One rule of what is ambiguous: domain/transpose.js (readableChord). Pure logic, no
// browser APIs.

import { isChord } from './chord-name.js';
import { isBarMark } from './chords.js';
import { canTranspose, readableChord, songChords } from './transpose.js';

/**
 * What the warning panel of a song shows.
 * @typedef {object} UnreadableReport
 * @property {string[]} chords each unreadable chord as written, once, in the order of its first appearance
 * @property {string | null} key the key as written (trimmed) when it is ambiguous, else null
 * @property {number} count the items of the list: the chords, and the key when ambiguous
 * @property {boolean} ambiguous at least one item is a chord of the pattern that is ambiguous in the notation
 * @property {'international' | 'german' | null} fix the notation that would leave nothing unreadable, else null
 */

/**
 * A test of one chord of the song as shown (in a `plain` song a word of a chord line,
 * in a `chordpro` song the content of a bracket): true when the sheet marks it. Moved
 * chords are never unreadable, so the test works on the transposed text as well.
 * Nothing is unreadable in a song with the notation `unknown`.
 * @param {{ format: string, notation: string }} song
 * @returns {(word: string) => boolean}
 */
export function unreadableTest({ format, notation }) {
  if (!canTranspose({ notation })) return () => false;
  const known = /** @type {'international' | 'german'} */ (notation);
  if (format === 'chordpro') return (word) => word.trim() !== '' && !isBarMark(word) && readableChord(word, known) === null;
  // In a chord line every word is a chord of the pattern or a bar mark.
  return (word) => isChord(word) && readableChord(word, known) === null;
}

/**
 * The unreadable chords of a song and its ambiguous key, with the notation that would
 * fix them (the switch of the panel). `count` 0: nothing to warn about.
 * @param {{ key: string, text: string, format: string, notation: string }} song
 * @returns {UnreadableReport}
 */
export function unreadableReport(song) {
  const { chords, key } = unreadableItems(song);
  const other = otherNotation(song.notation);
  const fix = chords.length + (key ? 1 : 0) > 0 && other !== null && isClean({ ...song, notation: other }) ? other : null;
  return {
    chords,
    key,
    count: chords.length + (key ? 1 : 0),
    ambiguous: key !== null || chords.some((chord) => isChord(chord)),
    fix,
  };
}

/**
 * @param {{ key: string, text: string, format: string, notation: string }} song
 * @returns {{ chords: string[], key: string | null }}
 */
function unreadableItems(song) {
  if (!canTranspose(song)) return { chords: [], key: null };
  const unreadable = unreadableTest(song);
  const chords = [...new Set([...songChords(song)].filter(unreadable))];
  const key = song.key.trim();
  const notation = /** @type {'international' | 'german'} */ (song.notation);
  // A key that is not a chord at all ('G dur') is free text, not ambiguous.
  const ambiguousKey = isChord(key) && readableChord(key, notation) === null;
  return { chords, key: ambiguousKey ? key : null };
}

/** @param {{ key: string, text: string, format: string, notation: string }} song */
function isClean(song) {
  const { chords, key } = unreadableItems(song);
  return chords.length === 0 && key === null;
}

/**
 * @param {string} notation
 * @returns {'international' | 'german' | null}
 */
function otherNotation(notation) {
  if (notation === 'international') return 'german';
  if (notation === 'german') return 'international';
  return null;
}
