// Plain sheet (product spec songs.md, "Song format (M4)", `plain` format): the sheet
// of a `plain` song — the text as written, in the mono font; lines keep their spaces
// and wrap instead of widening the page. Chord lines are marked for highlighting.
// The lines are grouped into blocks (songs.md, Columns on a wide screen), each an
// element of its own, so a column never splits one.
// A component, because the Song view and play mode (M7) show the same sheet.

import { html } from '../html.js';
import { isChordLine } from '../../domain/chords.js';
import { groupBlocks } from '../../domain/columns.js';
import { splitLines } from '../../domain/songs.js';

/**
 * @param {string} text the song text, as written
 * @param {number} fontSize the sheet's font size in px (domain/font-size.js)
 */
export function plainSheet(text, fontSize) {
  return html`<div class="song-sheet" style="--sheet-size: ${fontSize}px">${sheetBlocks(text)}</div>`;
}

// The blocks of the sheet, each an element of its own, so the next one starts on a
// new line. A block that ends with an empty line needs one more line break to keep
// that line's height (white-space: pre-wrap ignores a last line break); the last
// block keeps the text's end as written.
/** @param {string} text */
function sheetBlocks(text) {
  const blocks = groupBlocks(splitLines(text), { isEmpty: (line) => line.trim() === '' });
  return blocks.map((lines, index) => {
    const end = index < blocks.length - 1 && lines.at(-1) === '' ? '\n' : '';
    return html`<div class="sheet-block">${sheetLines(lines)}${end}</div>`;
  });
}

// The lines of a block, joined by line breaks; each chord line in its own span.
/** @param {string[]} lines */
function sheetLines(lines) {
  return lines.map((line, index) => {
    const separator = index === 0 ? '' : '\n';
    return isChordLine(line) ? html`${separator}<span class="chord-line">${line}</span>` : html`${separator}${line}`;
  });
}
