// Autofill of the New song form (product spec songs.md, "Bringing songs in (M11)",
// Autofill): decides which fields a pasted ChordPro text fills. A field changes only
// when it is empty or was filled by autofill and not changed by hand since; a format
// or a notation chosen by hand never changes (the add form's defaults count as not
// chosen). The header is read by domain/song-header.js. Pure logic, no browser APIs:
// the screen collects the values and applies the result.

import { detectFormat, readSongHeader } from './song-header.js';

/** @typedef {import('./song-fields.js').SongFields} SongFields */

/**
 * The fields autofill can fill, in the order of the form (the order of the status line).
 * @typedef {'title' | 'artist' | 'key' | 'format' | 'notation' | 'source'} AutofillField
 */

/** @type {readonly AutofillField[]} */
export const AUTOFILL_FIELDS = Object.freeze(['title', 'artist', 'key', 'format', 'notation', 'source']);

// The radio choices: they always hold a value, so "empty" means "not chosen by hand".
const CHOICES = new Set(['format', 'notation']);

/**
 * @typedef {object} AutofillInput
 * @property {SongFields} fields the form's values now, the pasted text in `text`
 * @property {ReadonlySet<AutofillField>} filled the fields autofill filled earlier and
 *   the user has not changed since
 * @property {ReadonlySet<keyof SongFields>} byHand the fields the user changed (typed in,
 *   or chose a radio) since the form opened
 */

/**
 * @typedef {object} AutofillResult
 * @property {SongFields} fields the form's values after autofill
 * @property {Set<AutofillField>} filled the fields that now count as filled by autofill
 * @property {AutofillField[]} changed the fields whose value changed, in the form's order
 */

/**
 * Fills the form from the header of its text (the text just pasted as its whole text).
 * @param {AutofillInput} input
 * @returns {AutofillResult}
 */
export function autofill({ fields, filled, byHand }) {
  const header = readSongHeader(fields.text);
  /** @type {Partial<Record<AutofillField, string>>} */
  const found = { ...header };
  const format = detectFormat(fields.text);
  if (format !== null) found.format = format;

  const next = { ...fields };
  const nowFilled = new Set(filled);
  /** @type {AutofillField[]} */
  const changed = [];
  for (const field of AUTOFILL_FIELDS) {
    const value = found[field];
    if (value === undefined || !mayFill(field, fields[field], filled, byHand)) continue;
    nowFilled.add(field);
    if (value === fields[field]) continue;
    next[field] = /** @type {any} */ (value);
    changed.push(field);
  }
  return { fields: next, filled: nowFilled, changed };
}

/**
 * Whether autofill may change a field: one it filled before, an empty one, or a radio
 * choice the user has not made by hand.
 * @param {AutofillField} field
 * @param {string} value
 * @param {ReadonlySet<AutofillField>} filled
 * @param {ReadonlySet<keyof SongFields>} byHand
 */
function mayFill(field, value, filled, byHand) {
  if (filled.has(field)) return true;
  return CHOICES.has(field) ? !byHand.has(field) : value.trim() === '';
}

/**
 * Whether a paste makes the pasted text the whole text of the field: the text that
 * stays around it (the text before the paste without its selected part) is empty or
 * only spaces and line breaks.
 * @param {string} before the field's text just before the paste
 * @param {number} start the start of the selection the paste replaces
 * @param {number} end the end of that selection (start when nothing is selected)
 */
export function pasteIsWholeText(before, start, end) {
  return (before.slice(0, start) + before.slice(end)).trim() === '';
}
