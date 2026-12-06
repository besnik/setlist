// Transposer (product spec songs.md, "Transpose" and "What transposing changes"
// (T-098)): moves the chords of a song by a number of semitones in the song's own
// notation — the new key, one chord, one `plain` chord line (keeping the columns)
// and the chords of a `chordpro` song. The stored text is never changed; the sheets
// show what these functions return. Pure logic, no browser APIs.

import { formatChord, isMinor, parseChord } from './chord-name.js';
import { isChordLine } from './chords.js';
import { parseChordPro } from './chordpro.js';
import { splitLines } from './songs.js';

/**
 * How the chords of one song move: by `shift` semitones (1…11, up), in the song's
 * `notation`, writing a note with two names with flats or with sharps by the new key.
 * @typedef {{ shift: number, notation: 'international' | 'german', flats: boolean }} Transposition
 */

/** @typedef {import('./chord-name.js').NoteName} NoteName */
/** @typedef {import('./chordpro.js').Block} Block */

// The note of each letter, in semitones from C. `B` is the international B; in a
// `german` song the letter B is B flat and H is B (see noteOf).
const LETTER_NOTES = new Map([['C', 0], ['D', 2], ['E', 4], ['F', 5], ['G', 7], ['A', 9], ['B', 11], ['H', 11]]);
const ACCIDENTAL_STEPS = new Map([['', 0], ['#', 1], ['b', -1]]);

// The names of the 12 notes, from C, with sharps and with flats (international).
const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

// The keys written with flats, by their note: F, Bb, Eb, Ab, Db and Dm, Gm, Cm, Fm,
// Bbm, Ebm. All other keys of the table use sharps. The table of the spec follows
// from this: each key is named with the choice it stands for (Db, but F#; Ebm, but G#m).
const FLAT_MAJOR_KEYS = new Set([5, 10, 3, 8, 1]);
const FLAT_MINOR_KEYS = new Set([2, 7, 0, 5, 10, 3]);

/**
 * The transposition of a song, or null when nothing moves: the shift is 0 (or twelve
 * semitones), not a whole number, or the notation is not `international` or `german`.
 * Sharps or flats follow the new key: the song's key when it can be read as a chord,
 * otherwise its first chord; a song with neither uses sharps.
 * @param {{ key: string, text: string, format: string, notation: string }} song
 * @param {number} shift semitones, e.g. −2 or +3
 * @returns {Transposition | null}
 */
export function transpositionOf(song, shift) {
  if (!Number.isInteger(shift) || (song.notation !== 'international' && song.notation !== 'german')) return null;
  const steps = mod12(shift);
  if (steps === 0) return null;
  const notation = song.notation;
  const reference = readableChord(song.key.trim(), notation) ?? firstChord(song, notation);
  if (!reference) return { shift: steps, notation, flats: false };
  const keyNote = mod12(/** @type {number} */ (noteOf(reference.root, notation)) + steps);
  const flats = (isMinor(reference) ? FLAT_MINOR_KEYS : FLAT_MAJOR_KEYS).has(keyNote);
  return { shift: steps, notation, flats };
}

/**
 * The new key, or null when the key cannot be read as a chord (e.g. 'G dur', empty,
 * or ambiguous such as 'H' in an `international` song). Named from the key table:
 * `Am7` +3 → `Cm7`, `G` +6 → `Db`, `Gm` +6 → `C#m`.
 * @param {string} key the key as written
 * @param {Transposition} transposition
 * @returns {string | null}
 */
export function newKey(key, { shift, notation }) {
  const chord = readableChord(key.trim(), notation);
  if (!chord) return null;
  const note = mod12(/** @type {number} */ (noteOf(chord.root, notation)) + shift);
  const flats = (isMinor(chord) ? FLAT_MINOR_KEYS : FLAT_MAJOR_KEYS).has(note);
  return formatChord({ ...chord, root: nameOf(note, notation, flats), bass: moveNote(chord.bass, shift, notation, flats) });
}

/**
 * True when the song can be transposed: its notation is `international` or `german`
 * (with `unknown` nobody knows what `B` means, ADR P-0008).
 * @param {{ notation: string }} song
 * @returns {boolean}
 */
export function canTranspose({ notation }) {
  return notation === 'international' || notation === 'german';
}

/**
 * True when the key can be read as a chord in the notation, so its new key can be
 * named (not 'G dur', not empty, not ambiguous such as 'H' in an `international` song).
 * @param {string} key the key as written
 * @param {string} notation the song's notation
 * @returns {boolean}
 */
export function isReadableKey(key, notation) {
  return canTranspose({ notation }) && readableChord(key.trim(), /** @type {'international' | 'german'} */ (notation)) !== null;
}

/**
 * The song's own transposition (its stored shift; none counts as 0), or null when
 * nothing moves (see transpositionOf).
 * @param {{ key: string, text: string, format: string, notation: string, transpose?: number }} song
 * @returns {Transposition | null}
 */
export function songTransposition(song) {
  return transpositionOf(song, song.transpose ?? 0);
}

/**
 * One chord moved: its root and bass note; the rest and the parentheses stay
 * (`F#m7/C#` +2 → `G#m7/D#`, `(E)` +3 → `(G)`). A word that is not a chord of the
 * pattern, or an ambiguous chord, is returned as written.
 * @param {string} word
 * @param {Transposition} transposition
 * @returns {string}
 */
export function transposeChord(word, { shift, notation, flats }) {
  const chord = readableChord(word, notation);
  if (!chord) return word;
  return formatChord({
    ...chord,
    root: /** @type {NoteName} */ (moveNote(chord.root, shift, notation, flats)),
    bass: moveNote(chord.bass, shift, notation, flats),
  });
}

/**
 * One line of a `plain` song with its chords moved, when it is a chord line (other
 * lines are returned as written). Each chord keeps the column where it starts; the
 * spaces after it take a change of length, and at least one space stays between two
 * words (then the rest of the line moves right). A gap with a tab is not padded.
 * Bar marks stay as written.
 * @param {string} line
 * @param {Transposition} transposition
 * @returns {string}
 */
export function transposeChordLine(line, transposition) {
  if (!isChordLine(line)) return line;
  let out = '';
  let end = 0; // where the previous word ends in the line as written
  for (const match of line.matchAll(/[^ \t]+/g)) {
    const start = /** @type {number} */ (match.index);
    let gap = line.slice(end, start);
    const drift = out.length - end; // how far the moved text runs ahead (+) or behind (−)
    if (drift < 0 && !gap.includes('\t')) gap += ' '.repeat(-drift); // a tab keeps its own column
    else if (drift > 0) gap = trimSpaces(gap, drift, end === 0 ? 0 : 1);
    out += gap + transposeChord(match[0], transposition);
    end = start + match[0].length;
  }
  return out + line.slice(end);
}

/**
 * The blocks of a `chordpro` song (domain/chordpro.js) with the chords in square
 * brackets moved; text, comments and chorus marks stay as written.
 * @param {Block[]} blocks
 * @param {Transposition} transposition
 * @returns {Block[]}
 */
export function transposeChordProBlocks(blocks, transposition) {
  return blocks.map((block) => {
    if (block.type === 'section') return { ...block, lines: /** @type {any} */ (transposeChordProBlocks(block.lines, transposition)) };
    if (block.type !== 'line') return block;
    return { ...block, pieces: block.pieces.map((piece) => (piece.chord === '' ? piece : { ...piece, chord: transposeChord(piece.chord, transposition) })) };
  });
}

/**
 * The chord, when the word is a chord of the pattern and none of its notes is
 * ambiguous in the notation: `H` (with any accidental) in an `international` song;
 * `Hb`, or `B` with an accidental, in a `german` song. Null otherwise: such a word is
 * never moved (domain/unreadable-chords.js marks it).
 * @param {string} word
 * @param {'international' | 'german'} notation
 * @returns {import('./chord-name.js').ChordName | null}
 */
export function readableChord(word, notation) {
  const chord = parseChord(word);
  if (!chord || noteOf(chord.root, notation) === null) return null;
  if (chord.bass && noteOf(chord.bass, notation) === null) return null;
  return chord;
}

/**
 * The first chord of the song that can be moved, standing for its key: in a `plain`
 * song the first such chord of the chord lines, in a `chordpro` song of the brackets.
 * @param {{ text: string, format: string }} song
 * @param {'international' | 'german'} notation
 */
function firstChord(song, notation) {
  for (const word of songChords(song)) {
    const chord = readableChord(word, notation);
    if (chord) return chord;
  }
  return null;
}

/**
 * The chords of a song as written, in order: in a `plain` song the words of its chord
 * lines (bar marks included), in a `chordpro` song the contents of its brackets.
 * @param {{ text: string, format: string }} song
 * @returns {Iterable<string>}
 */
export function songChords(song) {
  return song.format === 'chordpro' ? chordProChords(parseChordPro(song.text)) : plainChords(song.text);
}

/** @param {string} text */
function* plainChords(text) {
  for (const line of splitLines(text)) {
    if (isChordLine(line)) yield* line.trim().split(/[ \t]+/);
  }
}

/**
 * @param {Block[] | import('./chordpro.js').SectionLine[]} blocks
 * @returns {Generator<string>}
 */
function* chordProChords(blocks) {
  for (const block of blocks) {
    if (block.type === 'section') yield* chordProChords(block.lines);
    else if (block.type === 'line') yield* block.pieces.map((piece) => piece.chord).filter(Boolean);
  }
}

/**
 * The note of a name, in semitones from C (0…11), or null when it is ambiguous.
 * @param {NoteName} name
 * @param {'international' | 'german'} notation
 * @returns {number | null}
 */
function noteOf({ letter, accidental }, notation) {
  if (notation === 'international' && letter === 'H') return null;
  if (notation === 'german' && letter === 'B') return accidental === '' ? 10 : null;
  if (notation === 'german' && letter === 'H' && accidental === 'b') return null;
  return mod12(/** @type {number} */ (LETTER_NOTES.get(letter)) + /** @type {number} */ (ACCIDENTAL_STEPS.get(accidental)));
}

/**
 * The name of a note in the notation: with flats or sharps by the choice; in a
 * `german` song B is always `H` and B flat always `B`.
 * @param {number} note 0…11
 * @param {'international' | 'german'} notation
 * @param {boolean} flats
 * @returns {NoteName}
 */
function nameOf(note, notation, flats) {
  if (notation === 'german' && note === 11) return { letter: 'H', accidental: '' };
  if (notation === 'german' && note === 10) return { letter: 'B', accidental: '' };
  const name = (flats ? FLAT_NAMES : SHARP_NAMES)[note];
  return { letter: name[0], accidental: /** @type {'' | '#' | 'b'} */ (name.slice(1)) };
}

/**
 * @param {NoteName | null} name
 * @param {number} shift
 * @param {'international' | 'german'} notation
 * @param {boolean} flats
 */
function moveNote(name, shift, notation, flats) {
  if (!name) return null;
  return nameOf(mod12(/** @type {number} */ (noteOf(name, notation)) + shift), notation, flats);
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

/** @param {number} n */
function mod12(n) {
  return ((n % 12) + 12) % 12;
}
