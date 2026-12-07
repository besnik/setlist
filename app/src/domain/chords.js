// Chord lines (product spec songs.md, "Song view (M3)", Chord lines, and "Song
// format (M4)", `plain` format): tells a line of chords from a line of lyrics in a
// `plain` ("chords over lyrics") song — the reader of that format — and changes the
// chords of a chord line keeping their columns (the one column rule of transposing,
// T-098, and of the chord notation, M10). Pure logic, no browser APIs.

import { isChord } from './chord-name.js';

// The chord pattern lives in domain/chord-name.js, shared with the transposer.

// Bar marks: bar lines, repeat signs, repeat bar, beat marks, repeat counts, no chord.
const BAR_MARK = /^(?:\||\|\||\|:|:\||%|\/|-|x\d+|\d+x|N\.C\.)$/;

/**
 * True when the line has at least one chord and every word on it is a chord or a
 * bar mark. Words are separated by spaces or tabs.
 * @param {string} line
 * @returns {boolean}
 */
export function isChordLine(line) {
  const words = line.trim().split(/[ \t]+/).filter(Boolean);
  return words.some((word) => isChord(word)) && words.every((word) => isChord(word) || isBarMark(word));
}

/**
 * True when the word is a bar mark (`|`, `x2`, `N.C.`, …): never a chord, never moved.
 * @param {string} word
 * @returns {boolean}
 */
export function isBarMark(word) {
  return BAR_MARK.test(word);
}

/**
 * One part of a chord line as shown: a gap of spaces and tabs (`word` null) or a word
 * as changed (`word` the word as written).
 * @typedef {{ text: string, word: string | null }} ChordLinePart
 */

/**
 * The parts of a chord line with each word changed by `change`. Each word keeps the
 * column where it starts; the spaces after it take a change of length, and at least
 * one space stays between two words (then the rest of the line moves right). A gap
 * with a tab is not padded. Joined, the parts are the line as shown.
 * @param {string} line a chord line
 * @param {(word: string) => string} change e.g. moves a chord; returns a word as it is when it does not change it
 * @returns {ChordLinePart[]}
 */
export function chordLineParts(line, change) {
  /** @type {ChordLinePart[]} */
  const parts = [];
  let length = 0; // the length of the line as shown so far
  let end = 0; // where the previous word ends in the line as written
  const push = (text, word) => {
    if (text !== '') parts.push({ text, word });
    length += text.length;
  };
  for (const match of line.matchAll(/[^ \t]+/g)) {
    const start = /** @type {number} */ (match.index);
    let gap = line.slice(end, start);
    const drift = length - end; // how far the changed text runs ahead (+) or behind (−)
    if (drift < 0 && !gap.includes('\t')) gap += ' '.repeat(-drift); // a tab keeps its own column
    else if (drift > 0) gap = trimSpaces(gap, drift, end === 0 ? 0 : 1);
    push(gap, null);
    push(change(match[0]), match[0]);
    end = start + match[0].length;
  }
  push(line.slice(end), null);
  return parts;
}

/**
 * A line of a `plain` song with the words of a chord line changed by `change`
 * (chordLineParts); other lines are returned as written.
 * @param {string} line
 * @param {(word: string) => string} change
 * @returns {string}
 */
export function mapChordLine(line, change) {
  if (!isChordLine(line)) return line;
  return chordLineParts(line, change).map((part) => part.text).join('');
}

/**
 * The gap with up to `count` spaces taken from its end, keeping at least `keep`
 * characters. Tabs stay.
 * @param {string} gap
 * @param {number} count
 * @param {number} keep
 */
function trimSpaces(gap, count, keep) {
  let result = gap;
  for (let i = 0; i < count && result.length > keep && result.endsWith(' '); i++) result = result.slice(0, -1);
  return result;
}
