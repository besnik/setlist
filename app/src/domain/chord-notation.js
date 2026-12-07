// Chord notation (product spec settings.md, "Chord notation (M10)"; songs.md, "Chord
// notation (M10)"): the values of the device's setting, its default and the check of
// a stored value, and the converter that shows the chords of a song in the chosen
// notation — one chord, the key, a `plain` chord line, the chords of a `chordpro`
// song. Only the letters B and H change; ambiguous chords and songs with the notation
// `unknown` stay as written; German spelled names are written with `b` and `#`
// (T-089). The stored text is never changed.
// One place composes what is shown (chordDisplay): the song's transposition
// (domain/transpose.js) first, then the conversion. One rule of what is ambiguous
// (readableChord of domain/transpose.js) and one chord pattern (domain/chord-name.js).
// Pure logic, no browser APIs.

import { formatChord } from './chord-name.js';
import { canTranspose, newKey, readableChord, songTransposition, transposeChord } from './transpose.js';

/**
 * As written: nothing is converted; international: the chords of a `german` song are
 * shown with B and Bb; german: the chords of an `international` song with H and B.
 * @typedef {'as-written' | 'international' | 'german'} ChordNotation
 */

/** @typedef {import('./chord-name.js').NoteName} NoteName */

/** The values in the order of the Settings screen. */
export const CHORD_NOTATIONS = /** @type {readonly ChordNotation[]} */ (Object.freeze(['as-written', 'international', 'german']));

/** @type {ChordNotation} */
export const DEFAULT_CHORD_NOTATION = 'as-written';

/**
 * True for a valid value of the setting.
 * @param {unknown} value
 * @returns {value is ChordNotation}
 */
export function isChordNotation(value) {
  return CHORD_NOTATIONS.includes(/** @type {ChordNotation} */ (value));
}

/**
 * One chord shown in the chosen notation. With *German*, a chord of an
 * `international` song: `B` → `H`, `Bm7` → `Hm7`, `Bb` → `B`, `F/Bb` → `F/B`; with
 * *International*, a chord of a `german` song: `H` → `B`, `B` → `Bb`, `G/H` → `G/B`.
 * German spelled names are written with `b` and `#` with either value, also in a
 * song already in the chosen notation (`Es` → `Eb`, `Fismi7` → `F#mi7`, `Ais` → `A#`).
 * The rest of the chord and its parentheses stay. Returned as written: with *As
 * written*, in a song with the notation `unknown`, the letter names of a song already
 * in the chosen one, and a word that is not a chord of the pattern or is ambiguous in
 * the song's notation (`H` in an `international` song; `Bb`, `B#`, `Hb` in a `german`
 * song).
 * @param {string} word one word, without spaces
 * @param {string} notation the song's notation
 * @param {ChordNotation} chosen the setting
 * @returns {string}
 */
export function convertChord(word, notation, chosen) {
  if (chosen === 'as-written' || !canTranspose({ notation })) return word;
  const chord = readableChord(word, /** @type {'international' | 'german'} */ (notation));
  if (!chord) return word;
  const convert = (/** @type {NoteName} */ name) => convertName(name, notation, chosen);
  return formatChord({ ...chord, root: convert(chord.root), bass: chord.bass && convert(chord.bass) });
}

/**
 * The key shown in the chosen notation, without the transposition (the lists): when
 * it can be read as a chord in the song's notation it is converted as a chord
 * (`Hm` → `Bm`), otherwise it is as written (`G dur`, `H` in an `international` song).
 * @param {{ key: string, notation: string }} song
 * @param {ChordNotation} chosen
 * @returns {string}
 */
export function shownKey({ key, notation }, chosen) {
  const trimmed = key.trim();
  const converted = convertChord(trimmed, notation, chosen);
  return converted === trimmed ? key : converted;
}

/**
 * How the chords of a song are shown: moved by its transposition first, then
 * converted to the chosen notation. The sheets (with chordLineParts of
 * domain/chords.js and mapChordProChords of domain/chordpro.js), the key chip and the
 * transpose panel take what this returns, so no screen orders the two steps on its own.
 * @typedef {object} ChordDisplay
 * @property {boolean} transposed the song is shown moved by its transposition
 * @property {(word: string) => string} chord one chord (a word of a chord line, the content of a bracket) as shown
 * @property {string} key the key as written, in the chosen notation (shownKey)
 * @property {string | null} newKey the moved key in the chosen notation; null when not transposed or the key cannot be read as a chord
 */

/**
 * @param {import('./songs.js').Song} song
 * @param {ChordNotation} chosen
 * @returns {ChordDisplay}
 */
export function chordDisplay(song, chosen) {
  const transposition = songTransposition(song);
  const moved = transposition && newKey(song.key, transposition);
  return {
    transposed: transposition !== null,
    chord: transposition
      ? (word) => convertChord(transposeChord(word, transposition), song.notation, chosen)
      : (word) => convertChord(word, song.notation, chosen),
    key: shownKey(song, chosen),
    newKey: moved ? convertChord(moved, song.notation, chosen) : null,
  };
}

/**
 * A readable note name in the chosen notation (the caller checked that the note is
 * not ambiguous). A German spelled name is written with its letter and `b` or `#`
 * (`Es` → `Eb`, `Ais` → `A#`), in either notation, and nothing else. From the other
 * notation, to German: B → H (with its accidental), Bb → B; to International: H → B
 * (with its accidental), B → Bb. Other letters stay.
 * @param {NoteName} name
 * @param {'international' | 'german'} notation the song's notation
 * @param {'international' | 'german'} chosen
 * @returns {NoteName}
 */
function convertName(name, notation, chosen) {
  const { letter, accidental } = name;
  if (name.spelled) return { letter, accidental };
  if (chosen === notation) return name;
  if (chosen === 'german' && letter === 'B') return accidental === 'b' ? { letter: 'B', accidental: '' } : { letter: 'H', accidental };
  if (chosen === 'international' && letter === 'H') return { letter: 'B', accidental };
  if (chosen === 'international' && letter === 'B') return { letter: 'B', accidental: 'b' };
  return name;
}
