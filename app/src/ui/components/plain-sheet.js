// Plain sheet (product spec songs.md, "Song format (M4)", `plain` format): the sheet
// of a `plain` song — the text as written, in the mono font; lines keep their spaces
// and wrap instead of widening the page. Chord lines are marked for highlighting.
// The lines are grouped into blocks (songs.md, Columns on a wide screen), each an
// element of its own, so a column never splits one.
// Each chord is shown as the caller's `chord` gives it: moved by the song's
// transposition (songs.md, Transpose) and in the chosen chord notation (songs.md,
// Chord notation, M10), composed by domain/chord-notation.js (chordDisplay); a changed
// chord keeps its column (domain/chords.js, chordLineParts). The sheet changes nothing
// by itself.
// Chords the app cannot read (songs.md, T-101) are wrapped in a mark (unreadableChord);
// domain/unreadable-chords.js decides which, on the chord as written.
// A component, because the Song view and play mode (M7) show the same sheet.

import { html } from '../html.js';
import { chordLineParts, isChordLine } from '../../domain/chords.js';
import { groupBlocks } from '../../domain/columns.js';
import { splitLines } from '../../domain/songs.js';
import { unreadableChord } from './unreadable-panel.js';

/**
 * @param {string} text the song text, as written
 * @param {number} fontSize the sheet's font size in px (domain/font-size.js)
 * @param {(word: string) => string} [chord] a chord as shown (domain/chord-notation.js, chordDisplay); none: as written
 * @param {(word: string) => boolean} [unreadable] true for a chord to mark, as written (domain/unreadable-chords.js); none: nothing
 */
export function plainSheet(text, fontSize, chord = (word) => word, unreadable = () => false) {
  return html`<div class="song-sheet" style="--sheet-size: ${fontSize}px">${sheetBlocks(splitLines(text), { chord, unreadable })}</div>`;
}

/** @typedef {{ chord: (word: string) => string, unreadable: (word: string) => boolean }} Chords */

// The blocks of the sheet, each an element of its own, so the next one starts on a
// new line. A block that ends with an empty line needs one more line break to keep
// that line's height (white-space: pre-wrap ignores a last line break); the last
// block keeps the text's end as written.
/**
 * @param {string[]} lines
 * @param {Chords} chords
 */
function sheetBlocks(lines, chords) {
  const blocks = groupBlocks(lines, { isEmpty: (line) => line.trim() === '' });
  return blocks.map((lines, index) => {
    const end = index < blocks.length - 1 && lines.at(-1) === '' ? '\n' : '';
    return html`<div class="sheet-block">${sheetLines(lines, chords)}${end}</div>`;
  });
}

// The lines of a block, joined by line breaks; each chord line in its own span.
/**
 * @param {string[]} lines
 * @param {Chords} chords
 */
function sheetLines(lines, chords) {
  return lines.map((line, index) => {
    const separator = index === 0 ? '' : '\n';
    return isChordLine(line) ? html`${separator}<span class="chord-line">${chordLine(line, chords)}</span>` : html`${separator}${line}`;
  });
}

// A chord line as shown, with its unreadable chords marked (an unreadable chord is
// never changed, so its mark shows it as written).
/**
 * @param {string} line
 * @param {Chords} chords
 */
function chordLine(line, { chord, unreadable }) {
  return chordLineParts(line, chord).map(({ text, word }) => (word !== null && unreadable(word) ? unreadableChord(text) : html`${text}`));
}
