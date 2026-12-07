// Chord name (product spec songs.md, "Song view (M3)", Chord lines, and "Transpose"
// (T-098)): the one chord pattern of the app. Reads a chord into its parts — root,
// accidental, the rest (qualities and extensions) and the bass note of a slash chord —
// and writes the parts back. Used by chord-line detection (domain/chords.js), the
// transposer (domain/transpose.js) and the chord notation of M10 (T-088).
// Knows letters only, not what they mean: which note `B` or `H` is depends on the
// song's notation and is decided by the caller. German spelled names ("Chord notation
// (M10)", T-089) are read as their letter and accidental (`Es` is E and b) and keep
// how they were written. Pure logic, no browser APIs.

// German spelled names and the letter and accidental each stands for. Never B or H,
// so none of them is ambiguous in either notation.
const SPELLED = new Map([
  ['Es', ['E', 'b']], ['As', ['A', 'b']], ['Des', ['D', 'b']], ['Ges', ['G', 'b']],
  ['Cis', ['C', '#']], ['Fis', ['F', '#']], ['Gis', ['G', '#']], ['Dis', ['D', '#']], ['Ais', ['A', '#']],
]);
const SPELLED_NAMES = new Map([...SPELLED].map(([name, [letter, accidental]]) => [`${letter}${accidental}`, name]));

// A chord: root (H = B in Central Europe), optional accidental, any sequence of
// qualities and extensions, optional slash bass note. A spelled name stands for the
// root and its accidental; it comes first, so that 'Asus4' still reads as A + 'sus4'
// by backtracking. Letter case matters, so lyric words such as 'a', 'am', 'add' or
// 'es' never match. Parentheses mark an optional chord.
const ROOT = `(?:(${[...SPELLED.keys()].join('|')})|([A-H])([#b]?))`;
const EXTENSION = '(?:min|mi|maj|m|dim|aug|sus|add|\\+|[#b]?(?:11|13|2|4|5|6|7|9))';
const BODY = `${ROOT}(${EXTENSION}*)(?:/${ROOT})?`;
const CHORD = new RegExp(`^(?:${BODY}|\\(${BODY}\\))$`);

/**
 * A letter name with its accidental, e.g. `F` and `#`. `spelled` is true when it was
 * written as a German spelled name (`Fis`); formatChord then writes it so again.
 * @typedef {{ letter: string, accidental: '' | '#' | 'b', spelled?: true }} NoteName
 */

/**
 * The parts of a chord. `F#m7/C#` is root F#, rest 'm7', bass C#; `(E)` is root E in
 * parentheses. `rest` is kept as written.
 * @typedef {{ root: NoteName, rest: string, bass: NoteName | null, parens: boolean }} ChordName
 */

/**
 * Reads a chord, or returns null when the word is not a chord of the pattern
 * (e.g. 'CM7', 'C6/9', 'es', 'am', '(chorus)').
 * @param {string} word one word, without spaces
 * @returns {ChordName | null}
 */
export function parseChord(word) {
  const match = CHORD.exec(word);
  if (!match) return null;
  const parens = word.startsWith('(');
  const [spelled, letter, accidental, rest, bassSpelled, bassLetter, bassAccidental] = match.slice(parens ? 8 : 1, parens ? 15 : 8);
  return {
    root: noteName(spelled, letter, accidental),
    rest,
    bass: bassSpelled === undefined && bassLetter === undefined ? null : noteName(bassSpelled, bassLetter, bassAccidental),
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
  const body = `${writeName(root)}${rest}${bass ? `/${writeName(bass)}` : ''}`;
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
 * @param {string | undefined} spelled a German spelled name, or undefined
 * @param {string | undefined} letter
 * @param {string | undefined} accidental
 * @returns {NoteName}
 */
function noteName(spelled, letter, accidental) {
  if (spelled !== undefined) {
    const [spelledLetter, spelledAccidental] = /** @type {string[]} */ (SPELLED.get(spelled));
    return { letter: spelledLetter, accidental: /** @type {'#' | 'b'} */ (spelledAccidental), spelled: true };
  }
  return { letter: /** @type {string} */ (letter), accidental: /** @type {'' | '#' | 'b'} */ (accidental) };
}

/**
 * A note name as written: the spelled name when it was one (`Fis`), else the letter
 * and its accidental (`F#`).
 * @param {NoteName} name
 * @returns {string}
 */
function writeName({ letter, accidental, spelled }) {
  return (spelled && SPELLED_NAMES.get(`${letter}${accidental}`)) || `${letter}${accidental}`;
}
