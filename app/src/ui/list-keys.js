// Choosing a row of a list with the keys (product spec keyboard-and-pedal.md, "Choosing
// in a list"; M105): the Songs, the Setlists and the Setlist screen. Previous and Next move the mark
// from row to row. The mark is the keyboard focus on the row's link, so its look is the
// focus ring, and Enter opens the row as any focused link (ui/keys.js).
//
// The start row is marked at once when the screen was shown by a key, else by the first
// Previous or Next, also from the search field. The rows and the start row are read on every
// press, so a list drawn again needs nothing.
//
// The Band screen and the leader's room screen have no list to go through; after play mode
// closed by a key they mark its Play link the same way (markPlayedLink, "Live room"; T-236).

import { onCommands } from './keys.js';

// What covers the page above and below a list; one of each is on a screen.
const TOP_BARS = '.list-bar, .screen-bar';
const BOTTOM_BARS = '.tab-bar, .action-bar';
// The screens opened from the top bar of a tab screen, not from a row of its list.
const BESIDE_LIST = new Set(['settings', 'about', 'new-song', 'export-songs', 'export-setlists']);

/**
 * @param {HTMLElement} root the screen
 * @param {object} list
 * @param {string} list.rows the selector of the rows' links
 * @param {() => string | null} list.startHref the address the start row leads to; the first row when no row does
 * @param {boolean} list.markNow marks the start row now (the screen was shown by a key)
 * @param {() => void} list.back what Back does
 * @param {() => void} [list.escape] what Escape does when it is not the same as back
 * @returns {() => void} stops listening
 */
export function startListKeys(root, { rows, startHref, markNow, back, escape }) {
  // No step: the marked row, or the start row when none is marked.
  const mark = (step = 0) => {
    const start = startHref();
    const links = /** @type {HTMLElement[]} */ ([...root.querySelectorAll(rows)]);
    const row = links[rowToMark({
      count: links.length,
      marked: links.indexOf(/** @type {HTMLElement} */ (document.activeElement)),
      start: links.findIndex((link) => link.getAttribute('href') === start),
    }, step)];
    if (!row) return; // an empty list
    markElement(root, row);
  };
  if (markNow) mark();
  return onCommands(document, { previous: () => mark(-1), next: () => mark(1), back, escape, through: 'list' });
}

/**
 * Whether a tab screen marks its start row at once: a key showed it. Not after a screen that
 * was opened from its top bar: the list then stays as it was scrolled (settings.md).
 * @param {Pick<import('./router.js').Navigation, 'byKey' | 'shownBefore'>} navigation
 */
export function marksStartRow({ byKey, shownBefore }) {
  return byKey && !BESIDE_LIST.has(shownBefore?.screen ?? '');
}

/**
 * Marks the link that leads back to play mode, when a key closed play mode of a live room or
 * of the guest setlist right before this screen. Its setlist may be gone: then nothing.
 * @param {HTMLElement} root the screen
 * @param {Pick<import('./router.js').Navigation, 'byKey' | 'shownBefore'>} navigation
 */
export function markPlayedLink(root, { byKey, shownBefore }) {
  const selector = byKey && playedLink(shownBefore);
  const link = selector && root.querySelector(selector);
  if (link instanceof HTMLElement) markElement(root, link);
}

/**
 * The selector of the Play link of what play mode just played (components/led-rooms.js,
 * components/member-room.js), or null when it was no live room and no guest setlist.
 * @param {import('./routes.js').Route | null} shownBefore
 * @returns {string | null}
 */
export function playedLink(shownBefore) {
  if (shownBefore?.screen === 'play-guest') return '[data-action="play-guest"]';
  if (shownBefore?.screen === 'play-room') return `[data-action="play-room"][data-item="${shownBefore.pin}"]`;
  return null;
}

function markElement(root, element) {
  // focusVisible: asks for the ring also where the browser would not show it by its own rules.
  element.focus(/** @type {FocusOptions} */ ({ preventScroll: true, focusVisible: true }));
  scrollIntoClearView(root, element);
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

// Scrolls only as far as needed to have the whole element between the bars. Their places are
// measured, not known: the notice bar moves the top one and a long heading makes it higher.
function scrollIntoClearView(root, element) {
  const { top, bottom } = element.getBoundingClientRect();
  const clearTop = root.querySelector(TOP_BARS)?.getBoundingClientRect().bottom ?? 0;
  const clearBottom = root.querySelector(BOTTOM_BARS)?.getBoundingClientRect().top ?? window.innerHeight;
  if (top < clearTop) window.scrollBy(0, Math.floor(top - clearTop));
  else if (bottom > clearBottom) window.scrollBy(0, Math.ceil(bottom - clearBottom));
}
