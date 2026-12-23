// Choosing a row of a list with the keys (product spec keyboard-and-pedal.md, "Choosing
// in a list"; M105): the Setlists and the Setlist screen. Previous and Next move the mark
// from row to row. The mark is the keyboard focus on the row's link, so its look is the
// focus ring, and Enter opens the row as any focused link (ui/keys.js).
//
// The start row is marked at once when the screen was shown by a key, else by the first
// Previous or Next. The rows are read on every press, so a list drawn again needs nothing.

import { onCommands } from './keys.js';

// What covers the page above and below a list; one of each is on a screen.
const TOP_BARS = '.list-bar, .screen-bar';
const BOTTOM_BARS = '.tab-bar, .action-bar';

/**
 * @param {HTMLElement} root the screen
 * @param {object} list
 * @param {string} list.rows the selector of the rows' links
 * @param {string | null} list.startHref the address the start row leads to; the first row when no row does
 * @param {boolean} list.markNow marks the start row now (the screen was shown by a key)
 * @param {() => void} list.back what Back and Escape do
 * @returns {() => void} stops listening
 */
export function startListKeys(root, { rows, startHref, markNow, back }) {
  // No step: the marked row, or the start row when none is marked.
  const mark = (step = 0) => {
    const links = /** @type {HTMLElement[]} */ ([...root.querySelectorAll(rows)]);
    const row = links[rowToMark({
      count: links.length,
      marked: links.indexOf(/** @type {HTMLElement} */ (document.activeElement)),
      start: links.findIndex((link) => link.getAttribute('href') === startHref),
    }, step)];
    if (!row) return; // an empty list
    // focusVisible: asks for the ring also where the browser would not show it by its own rules.
    row.focus(/** @type {FocusOptions} */ ({ preventScroll: true, focusVisible: true }));
    scrollIntoClearView(root, row);
  };
  if (markNow) mark();
  return onCommands(document, { previous: () => mark(-1), next: () => mark(1), back, inList: true });
}

/**
 * The index of the row to mark: `step` rows from the marked one, stopping at the ends;
 * when none is marked, the start row whatever the step, else the first one.
 * @param {{ count: number, marked: number, start: number }} list marked, start: -1 for none
 * @param {number} step
 * @returns {number} -1 for an empty list
 */
export function rowToMark({ count, marked, start }, step) {
  if (marked === -1) return count === 0 ? -1 : Math.max(start, 0);
  return Math.min(Math.max(marked + step, 0), count - 1);
}

// Scrolls only as far as needed to have the whole row between the bars. Their places are
// measured, not known: the notice bar moves the top one and a long heading makes it higher.
function scrollIntoClearView(root, row) {
  const { top, bottom } = row.getBoundingClientRect();
  const clearTop = root.querySelector(TOP_BARS)?.getBoundingClientRect().bottom ?? 0;
  const clearBottom = root.querySelector(BOTTOM_BARS)?.getBoundingClientRect().top ?? window.innerHeight;
  if (top < clearTop) window.scrollBy(0, Math.floor(top - clearTop));
  else if (bottom > clearBottom) window.scrollBy(0, Math.ceil(bottom - clearBottom));
}
