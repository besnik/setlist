// Accent colour (product spec settings.md, "Accent colour (M201)"): the values of the
// device's setting, its default and the check of a stored value. Each value names a
// block of colours in styles/tokens.css (data-accent on <html>); the first six are one
// colour, the last four a pair of a deep and a light colour. Pure logic, no browser APIs.

/** @typedef {'orange' | 'blue' | 'teal' | 'violet' | 'pink' | 'graphite' | 'ocean' | 'forest' | 'sunset' | 'berry'} Accent */

/** The values in the order of the Settings screen; Orange, today's colour, first. */
export const ACCENTS = /** @type {readonly Accent[]} */ (
  Object.freeze(['orange', 'blue', 'teal', 'violet', 'pink', 'graphite', 'ocean', 'forest', 'sunset', 'berry'])
);

/** @type {Accent} */
export const DEFAULT_ACCENT = 'orange';

/**
 * True for a valid value of the setting.
 * @param {unknown} value
 * @returns {value is Accent}
 */
export function isAccent(value) {
  return ACCENTS.includes(/** @type {Accent} */ (value));
}
