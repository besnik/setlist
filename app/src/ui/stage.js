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
// columns chosen the screen's centered column widens to the columns (`stage--columns`
// and `--sheet-width` on the root) and the sheet gets that many CSS columns, each as
// wide as the line. The layout is worked
// out again when the window, the font size or the song changes, and once the fonts
// have loaded (they change the widths).
//
// The song's title in the bar (T-151): while the title of the song header is scrolled
// under the stage top bar, the bar shows it (`stage-bar--titled`); checked on scroll and
// whenever the layout is worked out again (another song, a resize).
//
// The private note under the artist row folds after 5 lines (ui/song-note.js, T-232); it is
// fitted with the layout.
//
// The song part (startSongPart) holds the song shown and which header panel is open,
// for the transpose panel and the unreadable chords panel alike.

import { canGrowFontSize, canShrinkFontSize, largerFontSize, smallerFontSize } from '../domain/font-size.js';
import { COLUMN_GAP, columnCount, toggledColumns } from '../domain/columns.js';
import { setColumns, setFontSize } from '../data/settings-repository.js';
import { CLOSED_HEADER } from './components/stage-song.js';
import { delegate } from './events.js';
import { render } from './html.js';
import { startSongNote } from './song-note.js';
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
  const note = startSongNote(root);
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
  const title = () => {
    if (!stopped) showTitle(root);
  };
  const layout = () => {
    if (stopped) return;
    applyColumns(root, choice);
    note.fit();
    setTitle(root);
    showTitle(root);
  };
  layout();
  document.fonts?.ready.then(layout);
  window.addEventListener('resize', layout);
  window.addEventListener('scroll', title, { passive: true });
  const stops = [
    delegate(root, 'click', {
      'smaller-text': resize(smallerFontSize),
      'larger-text': resize(largerFontSize),
      'toggle-columns': toggle,
    }),
    keepScreenOn(),
    note.stop,
    () => window.removeEventListener('resize', layout),
    () => window.removeEventListener('scroll', title),
    () => root.classList.remove(WIDE),
    () => root.style.removeProperty('--sheet-width'),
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

/**
 * The song part of a stage screen (the header, the sheet and the source line;
 * components/stage-song.js) and its state: the song shown and the header's open panel.
 * One place for both, so the transpose panel (ui/transpose.js) and the unreadable chords
 * panel (ui/unreadable.js) are never open together and both render the song as saved
 * last (songs.md, Transpose and "Chords the app cannot read").
 * @param {HTMLElement} root the stage screen
 * @param {object} options
 * @param {Song} options.song the song shown, with no panel open
 * @param {() => HTMLElement | null} options.part the element that holds the song part
 * @param {(song: Song, header: HeaderState) => ReturnType<typeof import('./html.js').html>} options.view the song part
 * @param {() => void} options.layout works out the columns again (startStage)
 * @param {(song: Song) => void} [options.saved] the song was saved with a change
 * @param {() => void} options.gone the song no longer exists
 * @returns {SongPart}
 */
export function startSongPart(root, { song, part, view, layout, saved = () => {}, gone }) {
  let current = song;
  /** @type {HeaderState} */
  let header = CLOSED_HEADER;
  let stopped = false;
  return {
    song: () => current,
    header: () => header,
    update: ({ song: changed = current, header: next = header }, focus = []) => {
      if (stopped) return;
      if (changed !== current) saved(changed);
      current = changed;
      header = next;
      const place = part();
      if (!place) return;
      render(place, view(current, header));
      layout();
      // The first of the buttons that can take the focus.
      for (const action of focus) {
        const button = /** @type {HTMLButtonElement | null} */ (root.querySelector(`[data-action="${action}"]`));
        if (button && !button.disabled) {
          button.focus();
          break;
        }
      }
    },
    show: (shown) => {
      current = shown;
      header = CLOSED_HEADER;
    },
    gone: () => {
      if (!stopped) gone();
    },
    stopped: () => stopped,
    stop: () => {
      stopped = true;
    },
  };
}

/** @typedef {import('../domain/songs.js').Song} Song */
/** @typedef {import('./components/stage-song.js').HeaderState} HeaderState */

/**
 * @typedef {object} SongPart
 * @property {() => Song} song the song shown, as saved last
 * @property {() => HeaderState} header the header's panel
 * @property {(change: { song?: Song, header?: HeaderState }, focus?: string[]) => void} update
 *   sets the song or the header, renders the song part again and moves the focus to the
 *   first enabled button of the actions given
 * @property {(song: Song) => void} show another song was rendered (play mode), with no panel open
 * @property {() => void} gone the song no longer exists
 * @property {() => boolean} stopped the screen was left
 * @property {() => void} stop
 */

// Updates the shown view in place instead of rendering it again, so the pressed
// button keeps its keyboard focus and the text its scroll position.
function applyFontSize(root, size) {
  root.querySelector('.song-sheet').style.setProperty('--sheet-size', `${size}px`);
  root.querySelector('[data-action="smaller-text"]').disabled = !canShrinkFontSize(size);
  root.querySelector('[data-action="larger-text"]').disabled = !canGrowFontSize(size);
}

// Puts the song's title in the stage top bar (after a render: another song).
function setTitle(root) {
  const place = root.querySelector('.stage-bar__title');
  const heading = root.querySelector('.song-header h1');
  if (place && heading) place.textContent = heading.textContent;
}

// Shows the title in the bar while the header's title is scrolled under the bar (its
// bottom at or above the bar's bottom). Only reads the layout: runs on every scroll.
function showTitle(root) {
  const bar = root.querySelector('.stage-bar');
  const heading = root.querySelector('.song-header h1');
  if (!bar || !heading) return;
  bar.classList.toggle('stage-bar--titled', heading.getBoundingClientRect().bottom <= bar.getBoundingClientRect().bottom);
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
  const width = columns ? `${count * line + (count - 1) * COLUMN_GAP}px` : '';
  sheet.style.width = width;
  // The page column follows the columns' width and stays centered (base.css).
  root.style.setProperty('--sheet-width', width);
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
