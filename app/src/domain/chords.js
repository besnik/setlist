// Chord lines (product spec songs.md, "Song view (M3)", Chord lines, and "Song
// format (M4)", `plain` format): tells a line of chords from a line of lyrics in a
// `plain` ("chords over lyrics") song — the reader of that format.
// Pure logic, no browser APIs.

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
