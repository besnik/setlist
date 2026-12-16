// Header of a ChordPro text (product spec songs.md, "Bringing songs in (M11)"; the
// contract docs/product/chordpro-contract.md):
// reads the fields of the New song form from the header directives of a text, and
// tells whether a text is ChordPro. Used by the autofill of the song form (T-097).
// Reuses the one directive rule (domain/chordpro.js) and the one chord pattern
// (domain/chord-name.js). Pure logic, no browser APIs.

import { isChord } from './chord-name.js';
import { parseDirective } from './chordpro.js';
import { NOTATIONS, splitLines } from './songs.js';

/**
 * The fields read from the header. A field is present only when its directive
 * gives a value.
 * @typedef {{ title?: string, artist?: string, key?: string,
 *   notation?: 'german' | 'international' | 'unknown', source?: string }} SongHeader
 */

/** @typedef {keyof SongHeader} HeaderField */

// Directive name (lower case) → field. A Map, so a directive named like an object
// property ({constructor}) is not found.
/** @type {Map<string, HeaderField>} */
const HEADER_DIRECTIVES = new Map([
  ['title', 'title'], ['t', 'title'],
  ['artist', 'artist'],
  ['key', 'key'],
  ['x_notation', 'notation'],
  ['x_source', 'source'],
]);

// Text in square brackets on one line, without brackets inside.
const BRACKETED = /\[([^[\]\r\n]*)\]/g;

/**
 * Reads the header of a text. The first directive of a field counts (`{title}` and
 * `{t}` are the same field); a later one is ignored, also when the first gives no
 * value. An empty value and an `x_notation` other than german, international or
 * unknown give no field. Values are kept as written (trimmed), not checked against
 * the field's maximum.
 * @param {string} text
 * @returns {SongHeader}
 */
export function readSongHeader(text) {
  /** @type {SongHeader} */
  const header = {};
  /** @type {Set<HeaderField>} */
  const seen = new Set();
  for (const directive of headerDirectives(text)) {
    if (seen.has(directive.field)) continue;
    seen.add(directive.field);
    const value = headerValue(directive.field, directive.value);
    if (value !== null) header[directive.field] = /** @type {any} */ (value);
  }
  return header;
}

/**
 * The format of a text: `chordpro` when it has a chord in square brackets (`[G]`,
 * `[(D)]`; not `[Verse 1]` or `[x2]`) or a header directive; otherwise null — a text
 * is never detected as `plain`, the form's default.
 * @param {string} text
 * @returns {'chordpro' | null}
 */
export function detectFormat(text) {
  for (const match of text.matchAll(BRACKETED)) {
    if (isChord(match[1])) return 'chordpro';
  }
  return headerDirectives(text).next().done ? null : 'chordpro';
}

/**
 * The header directives of the text, in order.
 * @param {string} text
 * @returns {Generator<{ field: HeaderField, value: string }>}
 */
function* headerDirectives(text) {
  for (const line of splitLines(text)) {
    const directive = parseDirective(line);
    if (!directive) continue;
    // ChordPro 6: {meta: artist Robert} counts as {artist: Robert}. A {meta} with
    // another name (or none) gives no field.
    const { name, value } = directive.name === 'meta' ? splitMeta(directive.value) : directive;
    const field = HEADER_DIRECTIVES.get(name);
    if (field) yield { field, value };
  }
}

/**
 * The name and the value of a `{meta: <name> <value>}` directive; the name ignores
 * letter case, one or more spaces stand between it and the value.
 * @param {string} text the trimmed value of the directive
 * @returns {{ name: string, value: string }}
 */
function splitMeta(text) {
  const match = /^(\S+)\s*(.*)$/.exec(text);
  return match ? { name: match[1].toLowerCase(), value: match[2].trim() } : { name: '', value: '' };
}

/**
 * The value of a field, or null when the directive gives none.
 * @param {HeaderField} field
 * @param {string} value trimmed
 * @returns {string | null}
 */
function headerValue(field, value) {
  if (value === '') return null;
  if (field !== 'notation') return value;
  const notation = value.toLowerCase();
  return NOTATIONS.includes(/** @type {import('./songs.js').Notation} */ (notation)) ? notation : null;
}
