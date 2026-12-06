// Plain sheet (product spec songs.md, "Song format (M4)", `plain` format): the sheet
// of a `plain` song — the text as written, in the mono font; lines keep their spaces
// and wrap instead of widening the page. Chord lines are marked for highlighting.
// The lines are grouped into blocks (songs.md, Columns on a wide screen), each an
// element of its own, so a column never splits one.
// A transposed song (songs.md, Transpose) shows its chord lines as moved by
// domain/transpose.js; the sheet does not transpose by itself.
// Chords the app cannot read (songs.md, T-101) are wrapped in a mark (unreadableChord);
// domain/unreadable-chords.js decides which.
// A component, because the Song view and play mode (M7) show the same sheet.

import { html } from '../html.js';
import { isChordLine } from '../../domain/chords.js';
import { groupBlocks } from '../../domain/columns.js';
import { splitLines } from '../../domain/songs.js';
import { transposeChordLine } from '../../domain/transpose.js';
import { unreadableChord } from './unreadable-panel.js';

/**
 * @param {string} text the song text, as written
 * @param {number} fontSize the sheet's font size in px (domain/font-size.js)
 * @param {import('../../domain/transpose.js').Transposition | null} [transposition] how the chords move; none: as written
 * @param {(word: string) => boolean} [unreadable] true for a chord to mark (domain/unreadable-chords.js); none: nothing
 */
export function plainSheet(text, fontSize, transposition = null, unreadable = () => false) {
  const lines = splitLines(text);
  const shown = transposition ? lines.map((line) => transposeChordLine(line, transposition)) : lines;
  return html`<div class="song-sheet" style="--sheet-size: ${fontSize}px">${sheetBlocks(shown, unreadable)}</div>`;
}

// The blocks of the sheet, each an element of its own, so the next one starts on a
// new line. A block that ends with an empty line needs one more line break to keep
// that line's height (white-space: pre-wrap ignores a last line break); the last
// block keeps the text's end as written.
/**
 * @param {string[]} lines
 * @param {(word: string) => boolean} unreadable
 */
function sheetBlocks(lines, unreadable) {
  const blocks = groupBlocks(lines, { isEmpty: (line) => line.trim() === '' });
  return blocks.map((lines, index) => {
    const end = index < blocks.length - 1 && lines.at(-1) === '' ? '\n' : '';
    return html`<div class="sheet-block">${sheetLines(lines, unreadable)}${end}</div>`;
  });
}

// The lines of a block, joined by line breaks; each chord line in its own span.
/**
 * @param {string[]} lines
 * @param {(word: string) => boolean} unreadable
 */
function sheetLines(lines, unreadable) {
  return lines.map((line, index) => {
    const separator = index === 0 ? '' : '\n';
    return isChordLine(line) ? html`${separator}<span class="chord-line">${chordLine(line, unreadable)}</span>` : html`${separator}${line}`;
  });
}

// A chord line with its unreadable chords marked; the spaces stay as written.
/**
 * @param {string} line
 * @param {(word: string) => boolean} unreadable
 */
function chordLine(line, unreadable) {
  return line.split(/([ \t]+)/).map((part) => (part !== '' && unreadable(part) ? unreadableChord(part) : html`${part}`));
}
