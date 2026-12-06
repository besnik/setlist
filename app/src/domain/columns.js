// Columns on a wide screen (product spec songs.md, "Song view (M3)", Columns on a wide
// screen): the user's choice of one column or columns, the check of a stored value,
// and how many columns of a song fit side by side. Pure logic, no browser APIs: the
// widths are measured by ui/stage.js.

/** @typedef {'one' | 'columns'} ColumnsChoice */

/** @type {ColumnsChoice} */
export const DEFAULT_COLUMNS = 'one';

/** The gap between two columns in px (songs.md, "Columns on a wide screen (T-093)"). */
export const COLUMN_GAP = 48;

/**
 * True for a valid choice.
 * @param {unknown} value
 * @returns {value is ColumnsChoice}
 */
export function isColumnsChoice(value) {
  return value === 'one' || value === 'columns';
}

/**
 * The other choice: what a tap on the Columns button switches to.
 * @param {ColumnsChoice} choice
 * @returns {ColumnsChoice}
 */
export function toggledColumns(choice) {
  return choice === 'columns' ? 'one' : 'columns';
}

/**
 * How many columns of a song fit side by side: as many columns as wide as its longest
 * line as fit in the available width with the gaps between them, never more than the
 * song has blocks, at least one.
 * @param {{ available: number, lineWidth: number, blocks: number, gap?: number }} measure
 *   available: the width for the song in px; lineWidth: the width of its longest line
 *   in px, unwrapped; blocks: the number of its blocks (a block is never split)
 * @returns {number}
 */
export function columnCount({ available, lineWidth, blocks, gap = COLUMN_GAP }) {
  if (!(lineWidth > 0) || !(available > 0)) return 1;
  const fit = Math.floor((available + gap) / (lineWidth + gap));
  return Math.max(1, Math.min(fit, blocks));
}

/**
 * Groups the lines of a song into blocks that a column never splits: a new block
 * starts at a line that stands alone (a ChordPro section) and at a line with content
 * after empty lines. Empty lines go with the block before them (at the end of a
 * column they are not seen), leading empty lines with the first block.
 * @template T
 * @param {T[]} items the lines (or the ChordPro reader's blocks), in order
 * @param {{ isEmpty: (item: T) => boolean, standsAlone?: (item: T) => boolean }} kinds
 * @returns {T[][]} the blocks in order; empty when there are no items
 */
export function groupBlocks(items, { isEmpty, standsAlone = () => false }) {
  /** @type {T[][]} */
  const blocks = [];
  let hasContent = false; // the current block has a line that is not empty
  let afterEmpty = false; // the current block ends with an empty line
  let alone = false; // the current block is one that stands alone
  for (const item of items) {
    const empty = isEmpty(item);
    const own = !empty && standsAlone(item);
    const startsNew = blocks.length === 0 || (!empty && hasContent && (own || alone || afterEmpty));
    if (startsNew && !(blocks.length > 0 && !hasContent)) {
      blocks.push([item]);
      hasContent = !empty;
      alone = own;
    } else {
      blocks.at(-1).push(item);
      if (!empty) hasContent = true;
      if (own) alone = true;
    }
    afterEmpty = empty;
  }
  return blocks;
}
