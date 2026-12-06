// What every stage screen does (product spec songs.md, "Song view (M3)", Font size,
// Columns on a wide screen and Screen stays on; play-mode.md, Font size and screen
// lock): A− and A+ of the stage top bar (components/stage-bar.js) change the font size
// of the song text, the Columns toggle switches between one column and columns, both
// the same for every song and remembered on the device (data/settings-repository.js),
// and while the screen is shown it stays on (wake-lock.js). Closing, Edit and the keys
// stay with each screen: their rules differ.
//
// Columns: the sheet's longest line is measured unwrapped (the sheet laid out at its
// max-content width for a moment), and domain/columns.js says how many columns as wide
// as that line fit in the window. Two or more: the Columns toggle shows, and with
// columns chosen the screen drops its 720 px column (`stage--columns` on the root) and
// the sheet gets that many CSS columns, each as wide as the line. The layout is worked
// out again when the window, the font size or the song changes, and once the fonts
// have loaded (they change the widths).

import { canGrowFontSize, canShrinkFontSize, largerFontSize, smallerFontSize } from '../domain/font-size.js';
import { COLUMN_GAP, columnCount, toggledColumns } from '../domain/columns.js';
import { setColumns, setFontSize } from '../data/settings-repository.js';
import { delegate } from './events.js';
import { keepScreenOn } from './wake-lock.js';

const WIDE = 'stage--columns';

/**
 * Starts the font size buttons, the Columns toggle and the screen lock for the stage
 * screen in `root`.
 * @param {HTMLElement} root holds the stage top bar and one song sheet
 * @param {number} fontSize the size the screen was rendered with
 * @param {import('../domain/columns.js').ColumnsChoice} columns the choice it was rendered with
 * @returns {{ fontSize: () => number, layout: () => void, stop: () => void }}
 *   fontSize: the current size (for rendering another song); layout: works out the
 *   columns again (after another song was rendered); stop: undoes everything
 */
export function startStage(root, fontSize, columns = 'one') {
  let size = fontSize;
  let choice = columns;
  let stopped = false;
  const resize = (change) => () => {
    size = change(size);
    applyFontSize(root, size);
    applyColumns(root, choice);
    setFontSize(size);
  };
  const toggle = (_event, button) => {
    choice = toggledColumns(choice);
    button.setAttribute('aria-pressed', String(choice === 'columns'));
    applyColumns(root, choice);
    window.scrollTo(0, 0);
    setColumns(choice);
  };
  const layout = () => {
    if (!stopped) applyColumns(root, choice);
  };
  layout();
  document.fonts?.ready.then(layout);
  window.addEventListener('resize', layout);
  const stops = [
    delegate(root, 'click', {
      'smaller-text': resize(smallerFontSize),
      'larger-text': resize(largerFontSize),
      'toggle-columns': toggle,
    }),
    keepScreenOn(),
    () => window.removeEventListener('resize', layout),
    () => root.classList.remove(WIDE),
  ];
  return {
    fontSize: () => size,
    layout,
    stop: () => {
      stopped = true;
      stops.forEach((stop) => stop());
    },
  };
}

// Updates the shown view in place instead of rendering it again, so the pressed
// button keeps its keyboard focus and the text its scroll position.
function applyFontSize(root, size) {
  root.querySelector('.song-sheet').style.setProperty('--sheet-size', `${size}px`);
  root.querySelector('[data-action="smaller-text"]').disabled = !canShrinkFontSize(size);
  root.querySelector('[data-action="larger-text"]').disabled = !canGrowFontSize(size);
}

// Shows the Columns toggle when two columns of the song fit, and lays the sheet out
// in columns when they fit and are chosen; else in the 720 px column as always.
function applyColumns(root, choice) {
  const sheet = /** @type {HTMLElement | null} */ (root.querySelector('.song-sheet'));
  const toggle = /** @type {HTMLElement | null} */ (root.querySelector('.stage-bar__columns'));
  if (!sheet || !toggle) return;
  const line = lineWidth(sheet);
  const count = fittingColumns(root, sheet, line);
  toggle.hidden = count < 2;
  const columns = choice === 'columns' && count >= 2;
  root.classList.toggle(WIDE, columns);
  sheet.classList.toggle('song-sheet--columns', columns);
  sheet.style.setProperty('--sheet-columns', columns ? String(count) : '');
  sheet.style.width = columns ? `${count * line + (count - 1) * COLUMN_GAP}px` : '';
}

// How many columns of the sheet, each `line` px wide, fit side by side in the window,
// between the gutters.
function fittingColumns(root, sheet, line) {
  const style = getComputedStyle(root);
  const available = document.documentElement.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const blocks = sheet.querySelectorAll(':scope > .sheet-block').length;
  return columnCount({ available, lineWidth: line, blocks });
}

// The width of the sheet's longest line, unwrapped, in whole px (one more, so a line
// as wide as its column does not wrap on rounding).
function lineWidth(sheet) {
  const { width, columnCount: count } = sheet.style;
  sheet.style.width = 'max-content';
  sheet.style.columnCount = '1';
  const measured = sheet.getBoundingClientRect().width;
  sheet.style.width = width;
  sheet.style.columnCount = count;
  return Math.ceil(measured) + 1;
}
