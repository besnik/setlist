// Chord notation (product spec settings.md, "Chord notation (M10)"; songs.md, "Chord
// notation (M10)"): the values of the device's setting, its default and the check of
// a stored value. Pure logic, no browser APIs.

/**
 * As written: nothing is converted; international: the chords of a `german` song are
 * shown with B and Bb; german: the chords of an `international` song with H and B.
 * @typedef {'as-written' | 'international' | 'german'} ChordNotation
 */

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
