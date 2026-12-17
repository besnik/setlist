// ChordPro sheet (product spec songs.md, "Song format (M4)", `chordpro` format, and
// the UX "Song sheet by format and source line (M4)"): the sheet of a `chordpro`
// song — chords above their syllables in the body font, section marks in a left
// margin, comments, chorus references, tab blocks in the monospaced font (M202) and empty lines. Renders the blocks of
// domain/chordpro.js; every text goes through the escaping `html` template.
// The reader's blocks are grouped into the blocks a column never splits (songs.md,
// Columns on a wide screen), each an element of its own.
// Each chord is shown as the caller's `chord` gives it: moved by the song's
// transposition (songs.md, Transpose) and in the chosen chord notation (songs.md,
// Chord notation, M10), composed by domain/chord-notation.js (chordDisplay). The sheet
// changes nothing by itself.
// Chords the app cannot read (songs.md, T-101) are wrapped in a mark (unreadableChord);
// domain/unreadable-chords.js decides which, on the chord as written.
// A component, because the Song view and play mode (M7) show the same sheet.
//
// Layout (stage.css): a line is a block of words separated by real spaces,
// so the browser wraps it between words. A word is an inline-block of pieces
// (chord above, text below), so it does not break inside, and its baseline is the
// baseline of its lyrics: words of one row stay level whether they have a chord
// or not. A section's mark is an inline-block at the start of its first line,
// pulled into the margin, so it sits level with that line's lyrics.

import { html } from '../html.js';
import { mapChordProChords, parseChordPro } from '../../domain/chordpro.js';
import { groupBlocks } from '../../domain/columns.js';
import { unreadableChord } from './unreadable-panel.js';

// The margin is at least as wide as two mark characters ('1.', 'R:').
const MIN_MARK_CHARS = 2;

/**
 * @typedef {import('../../domain/chordpro.js').Block} Block
 * @typedef {import('../../domain/chordpro.js').SectionLine} SectionLine
 * @typedef {import('../../domain/chordpro.js').Piece & { unreadable?: boolean }} Piece a piece; `unreadable`: its chord is marked
 */

/**
 * @param {string} text the song text, as written
 * @param {number} fontSize the sheet's font size in px (domain/font-size.js)
 * @param {(word: string) => string} [chord] a chord as shown (domain/chord-notation.js, chordDisplay); none: as written
 * @param {(word: string) => boolean} [unreadable] true for a chord to mark, as written (domain/unreadable-chords.js); none: nothing
 */
export function chordproSheet(text, fontSize, chord = (word) => word, unreadable = () => false) {
  // Marked on the chords as written; an unreadable chord is never changed.
  const blocks = mapChordProChords(markChords(parseChordPro(text), unreadable), chord);
  const markChars = longestMark(blocks);
  // A song with sections has the margin: every line starts right of it (also when no
  // mark shows, as with a bridge without a value).
  const hasSections = blocks.some((block) => block.type === 'section');
  const marked = hasSections ? 'chordpro-sheet--marked' : '';
  const style = hasSections ? `--sheet-size: ${fontSize}px; --mark-chars: ${Math.max(markChars, MIN_MARK_CHARS)}` : `--sheet-size: ${fontSize}px`;
  return html`<div class="song-sheet chordpro-sheet ${marked}" style="${style}">${columnBlocks(blocks)}</div>`;
}

/**
 * The blocks with each unreadable chord marked (`unreadable` on its piece).
 * @param {Block[]} blocks
 * @param {(word: string) => boolean} unreadable
 * @returns {Block[]}
 */
function markChords(blocks, unreadable) {
  return blocks.map((block) => {
    if (block.type === 'section') return { ...block, lines: /** @type {SectionLine[]} */ (markChords(block.lines, unreadable)) };
    if (block.type !== 'line') return block;
    return { ...block, pieces: block.pieces.map((piece) => (piece.chord !== '' && unreadable(piece.chord) ? { ...piece, unreadable: true } : piece)) };
  });
}

/**
 * The length of the longest mark (sections and chorus references), 0 without marks.
 * @param {Block[]} blocks
 */
function longestMark(blocks) {
  const marks = blocks.flatMap((block) => {
    if (block.type === 'section') return [block.mark, ...block.lines.filter((line) => line.type === 'chorus-ref').map((line) => line.mark)];
    return block.type === 'chorus-ref' ? [block.mark] : [];
  });
  return Math.max(0, ...marks.map((mark) => [...mark].length));
}

/**
 * The sheet's blocks: each section, and each group of other lines between empty lines.
 * @param {Block[]} blocks
 */
function columnBlocks(blocks) {
  const groups = groupBlocks(blocks, { isEmpty: (block) => block.type === 'empty', standsAlone: (block) => block.type === 'section' });
  return groups.map((group) => html`<div class="sheet-block">${group.map(sheetBlock)}</div>`);
}

/** @param {Block} block */
function sheetBlock(block) {
  if (block.type !== 'section') return sheetLine(block, '');
  const [first, ...rest] = block.lines;
  // The mark goes before the first line. A section that is empty or starts with a
  // chorus reference (which shows its own mark) or a tab block gets its mark on a line of its own.
  const lines = first && first.type !== 'chorus-ref' && first.type !== 'tab'
    ? [sheetLine(first, block.mark), ...rest.map((line) => sheetLine(line, ''))]
    : [sheetLine({ type: 'empty' }, block.mark), ...block.lines.map((line) => sheetLine(line, ''))];
  return html`<div class="chordpro-section chordpro-section--${block.kind}">${lines}</div>`;
}

/**
 * One line of the sheet; `mark` ('' for none) is shown in the margin before it.
 * @param {SectionLine} line
 * @param {string} mark
 */
function sheetLine(line, mark) {
  const markHtml = mark ? sectionMark(mark) : '';
  switch (line.type) {
    case 'line':
      return html`<div class="chordpro-line">${markHtml}${lineWords(line.pieces)}</div>`;
    case 'comment':
      return html`<div class="chordpro-comment">${markHtml}${line.text}</div>`;
    case 'tab':
      // Shown as written (T-165): one preformatted element, so the lines are kept whole.
      return line.lines.length === 0 ? '' : html`<div class="chordpro-tab">${line.lines.join('\n')}</div>`;
    case 'chorus-ref':
      // "Sing the chorus here": the chorus mark only, never the chorus text again.
      return html`<div class="chordpro-empty chordpro-chorus-ref">${sectionMark(line.mark)}</div>`;
    default:
      return html`<div class="chordpro-empty">${markHtml}</div>`;
  }
}

/** @param {string} mark */
function sectionMark(mark) {
  return html`<span class="chordpro-mark"><span class="chordpro-mark__text">${mark}</span></span>`;
}

/**
 * The words of a line, separated by single spaces (the only places a line wraps).
 * A line with chords only has no lyric row.
 * @param {Piece[]} pieces
 */
function lineWords(pieces) {
  const words = splitWords(pieces);
  const hasLyrics = words.some((word) => word.some((piece) => piece.text !== ''));
  return words.map((word, index) => html`${index === 0 ? '' : ' '}<span class="chordpro-word">${word.map((piece) => wordPiece(piece, hasLyrics))}</span>`);
}

/**
 * A chord above its text. Without a chord there is no chord row; on a line with
 * lyrics an empty text still keeps the lyric row (CSS), so the chord stays above it.
 * @param {Piece} piece
 * @param {boolean} hasLyrics
 */
function wordPiece({ chord, text, unreadable }, hasLyrics) {
  const chordHtml = chord ? html`<span class="chordpro-chord">${unreadable ? unreadableChord(chord) : chord}</span>` : '';
  const textHtml = hasLyrics ? html`<span class="chordpro-text">${text}</span>` : '';
  return html`<span class="chordpro-piece">${chordHtml}${textHtml}</span>`;
}

/**
 * Groups the pieces of a line into words: the text of a piece is cut at spaces and
 * tabs, the chord stays with the first part. Pieces left with neither chord nor
 * text are dropped, and so are words left empty (spaces at the start or end).
 * '[G]Ama[C]zing grace' → [[G 'Ama', C 'zing'], ['' 'grace']].
 * @param {Piece[]} pieces
 * @returns {Piece[][]}
 */
export function splitWords(pieces) {
  /** @type {Piece[][]} */
  const words = [[]];
  for (const piece of pieces) {
    const parts = piece.text.split(/[ \t]+/);
    words[words.length - 1].push({ ...piece, text: parts[0] });
    for (const part of parts.slice(1)) words.push([{ chord: '', text: part }]);
  }
  return words
    .map((word) => word.filter((piece) => piece.chord !== '' || piece.text !== ''))
    .filter((word) => word.length > 0);
}
