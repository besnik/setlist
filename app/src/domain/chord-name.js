// Chord name (product spec songs.md, "Song view (M3)", Chord lines, and "Transpose"
// (T-098)): the one chord pattern of the app. Reads a chord into its parts — root,
// accidental, the rest (qualities and extensions) and the bass note of a slash chord —
// and writes the parts back. Used by chord-line detection (domain/chords.js), the
// transposer (domain/transpose.js) and the chord notation of M10 (T-088).
// Knows letters only, not what they mean: which note `B` or `H` is depends on the
// song's notation and is decided by the caller. Pure logic, no browser APIs.

// A chord: root (H = B in Central Europe), optional accidental, any sequence of
// qualities and extensions, optional slash bass note. Letter case matters, so lyric
// words such as 'a', 'am' or 'add' never match. Parentheses mark an optional chord.
const ROOT = '([A-H])([#b]?)';
const EXTENSION = '(?:min|mi|maj|m|dim|aug|sus|add|\\+|[#b]?(?:11|13|2|4|5|6|7|9))';
const BODY = `${ROOT}(${EXTENSION}*)(?:/${ROOT})?`;
const CHORD = new RegExp(`^(?:${BODY}|\\(${BODY}\\))$`);

/**
 * A letter name with its accidental, e.g. `F` and `#`.
 * @typedef {{ letter: string, accidental: '' | '#' | 'b' }} NoteName
 */

/**
 * The parts of a chord. `F#m7/C#` is root F#, rest 'm7', bass C#; `(E)` is root E in
 * parentheses. `rest` is kept as written.
 * @typedef {{ root: NoteName, rest: string, bass: NoteName | null, parens: boolean }} ChordName
 */

/**
 * Reads a chord, or returns null when the word is not a chord of the pattern
 * (e.g. 'CM7', 'C6/9', 'Es', 'am', '(chorus)').
 * @param {string} word one word, without spaces
 * @returns {ChordName | null}
 */
export function parseChord(word) {
  const match = CHORD.exec(word);
  if (!match) return null;
  const parens = match[1] === undefined;
  const [letter, accidental, rest, bassLetter, bassAccidental] = match.slice(parens ? 6 : 1, parens ? 11 : 6);
  return {
    root: noteName(letter, accidental),
    rest,
    bass: bassLetter === undefined ? null : noteName(bassLetter, bassAccidental),
    parens,
  };
}

/**
 * True when the word is a chord of the pattern.
 * @param {string} word
 * @returns {boolean}
 */
export function isChord(word) {
  return CHORD.test(word);
}

/**
 * Writes a chord back; `formatChord(parseChord(word))` is the word as written.
 * @param {ChordName} chord
 * @returns {string}
 */
export function formatChord({ root, rest, bass, parens }) {
  const body = `${root.letter}${root.accidental}${rest}${bass ? `/${bass.letter}${bass.accidental}` : ''}`;
  return parens ? `(${body})` : body;
}

/**
 * True when the chord is minor: its root is followed by `m`, `mi` or `min` but not
 * `maj` ('Am', 'Ami', 'Am7' are minor; 'Cmaj7' is major).
 * @param {ChordName} chord
 * @returns {boolean}
 */
export function isMinor({ rest }) {
  return /^m(?!aj)/.test(rest);
}

/**
 * @param {string} letter
 * @param {string} accidental
 * @returns {NoteName}
 */
function noteName(letter, accidental) {
  return { letter, accidental: /** @type {'' | '#' | 'b'} */ (accidental) };
}
