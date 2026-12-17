// Chord name (product spec songs.md, "Song view (M3)", Chord lines, and "Transpose"
// (T-098)): the one chord pattern of the app. Reads a chord into its parts — root,
// accidental, the rest (qualities and extensions) and the bass note of a slash chord —
// and writes the parts back. Used by chord-line detection (domain/chords.js), the
// transposer (domain/transpose.js) and the chord notation of M10 (T-088).
// Knows letters only, not what they mean: which note `B` or `H` is depends on the
// song's notation and is decided by the caller. German spelled names ("Chord notation
// (M10)", T-089) are read as their letter and accidental (`Es` is E and b) and keep
// how they were written. The shapes of song websites (M202, T-163) — `M7`, `-`, `°`,
// `ø`, `6/9`, extensions in parentheses, the signs `♯` and `♭` — are part of the same
// pattern, so the transposer, the notation and the unreadable chords follow it. So are
// the forms of the ChordPro chord list (T-173): `-` before a number for flat (`7-5`,
// `m7-5`), `^` for major seventh (`C^`, `C^7`) and `alt`. Pure logic, no browser APIs.

// German spelled names and the letter and accidental each stands for. Never B or H,
// so none of them is ambiguous in either notation.
const SPELLED = new Map([
  ['Es', ['E', 'b']], ['As', ['A', 'b']], ['Des', ['D', 'b']], ['Ges', ['G', 'b']],
  ['Cis', ['C', '#']], ['Fis', ['F', '#']], ['Gis', ['G', '#']], ['Dis', ['D', '#']], ['Ais', ['A', '#']],
]);
const SPELLED_NAMES = new Map([...SPELLED].map(([name, [letter, accidental]]) => [`${letter}${accidental}`, name]));

// A chord: root (H = B in Central Europe), optional accidental, an optional `-` for
// minor, any sequence of qualities and extensions, one optional group of extensions in
// parentheses separated by commas, optional slash bass note. A `-` directly after the
// root is minor; before a number elsewhere it is a flat, as `b` (`Cm7-5`). A spelled name stands for
// the root and its accidental; it comes first, so that 'Asus4' still reads as A +
// 'sus4' by backtracking. `6/9` comes before `6`, and `M` is major only directly before
// a number. Letter case matters, so lyric words such as 'a', 'am', 'add' or 'es' never
// match. Parentheses around the whole word mark an optional chord. The signs `♯` and
// `♭` are read as `#` and `b` before the pattern (see parseChord).
const ROOT = `(?:(${[...SPELLED.keys()].join('|')})|([A-H])([#b]?))`;
const EXTENSION = '(?:min|mi|maj|m|M(?=\\d)|dim|aug|alt|sus|add|\\+|\\^|°|ø|6/9|[#b-]?(?:11|13|2|4|5|6|7|9))';
const GROUP = `\\(${EXTENSION}+(?:,${EXTENSION}+)*\\)`;
const BODY = `${ROOT}(-?${EXTENSION}*(?:${GROUP})?)(?:/${ROOT})?`;
const CHORD = new RegExp(`^(?:${BODY}|\\(${BODY}\\))$`);
const SIGNS = /[♯♭]/;

/**
 * A letter name with its accidental, e.g. `F` and `#`. `spelled` is true when it was
 * written as a German spelled name (`Fis`); formatChord then writes it so again.
 * @typedef {{ letter: string, accidental: '' | '#' | 'b', spelled?: true }} NoteName
 */

/**
 * The parts of a chord. `F#m7/C#` is root F#, rest 'm7', bass C#; `(E)` is root E in
 * parentheses. `rest` is kept as written, with `♯` and `♭` read as `#` and `b`.
 * `written` is the word as written when it has the signs `♯` or `♭` (`B♭`): formatChord
 * gives it back while the chord is unchanged, and writes `#` and `b` once a note moves
 * or is converted.
 * @typedef {{ root: NoteName, rest: string, bass: NoteName | null, parens: boolean, written?: string }} ChordName
 */

/**
 * Reads a chord, or returns null when the word is not a chord of the pattern
 * (e.g. 'CΔ7', 'Ch7', 'Co', 'es', 'am', '(chorus)'). `♯` and `♭` count as `#` and
 * `b` (`F♯m` is F# + 'm').
 * @param {string} word one word, without spaces
 * @returns {ChordName | null}
 */
export function parseChord(word) {
  const match = CHORD.exec(withAsciiSigns(word));
  if (!match) return null;
  const parens = word.startsWith('(');
  const [spelled, letter, accidental, rest, bassSpelled, bassLetter, bassAccidental] = match.slice(parens ? 8 : 1, parens ? 15 : 8);
  return {
    root: noteName(spelled, letter, accidental),
    rest,
    bass: bassSpelled === undefined && bassLetter === undefined ? null : noteName(bassSpelled, bassLetter, bassAccidental),
    parens,
    ...(SIGNS.test(word) ? { written: word } : {}),
  };
}

/**
 * True when the word is a chord of the pattern.
 * @param {string} word
 * @returns {boolean}
 */
export function isChord(word) {
  return CHORD.test(withAsciiSigns(word));
}

/**
 * Writes a chord back; `formatChord(parseChord(word))` is the word as written. A chord
 * written with `♯` or `♭` is written with `#` and `b` once its root or bass note
 * changes (`B♭` moved up 2 → `C`, `E♭/B` converted to German → `Eb/H`).
 * @param {ChordName} chord
 * @returns {string}
 */
export function formatChord({ root, rest, bass, parens, written }) {
  const body = `${writeName(root)}${rest}${bass ? `/${writeName(bass)}` : ''}`;
  const chord = parens ? `(${body})` : body;
  return written !== undefined && withAsciiSigns(written) === chord ? written : chord;
}

/**
 * True when the chord is minor: its root is followed by `m`, `mi`, `min` (but not
 * `maj`) or `-` ('Am', 'Ami', 'Am7', 'A-7' are minor; 'Cmaj7' and 'CM7' are major).
 * @param {ChordName} chord
 * @returns {boolean}
 */
export function isMinor({ rest }) {
  return /^(?:m(?!aj)|-)/.test(rest);
}

/**
 * The word with the signs `♯` and `♭` written as `#` and `b`.
 * @param {string} word
 * @returns {string}
 */
function withAsciiSigns(word) {
  return word.replaceAll('♯', '#').replaceAll('♭', 'b');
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
