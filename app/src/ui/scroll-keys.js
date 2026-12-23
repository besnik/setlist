// Scrolling the text of a song with the keys (product spec keyboard-and-pedal.md, "Song
// view"; T-240): Previous and Next move the page by a step, the Page keys by a big one and the
// arrows by a small one, and Open goes back to the start. Which key is which is in ui/keys.js.
//
// The steps count from where the page is going, not from where it is: a smooth scroll takes a
// moment, and a second press on the way would otherwise lose the rest of the first step. The
// place it goes to is forgotten once the page is there or the user scrolls by hand.

const BIG_STEP = 1 / 3; // of the height the text has on the screen
const SMALL_STEP_LINES = 4; // two lines of lyrics with their chords
const LINE_HEIGHT = 1.5; // of the font size: the plain sheet's (styles/stage.css, .song-sheet; change
// both together). Near enough for a ChordPro sheet, whose chord rows are lower.

/**
 * How far one press scrolls.
 * @param {number} height the height the text has on the screen, in px
 * @param {number} fontSize of the song text, in px
 * @returns {{ big: number, small: number }} in px; small is never more than half of big
 */
export function scrollSteps(height, fontSize) {
  const big = Math.round(height * BIG_STEP);
  return { big, small: Math.min(Math.round(SMALL_STEP_LINES * LINE_HEIGHT * fontSize), Math.round(big / 2)) };
}

/**
 * @param {HTMLElement} root the stage screen
 * @param {() => number} fontSize the current font size of the song text
 * @returns {{ commands: Pick<Parameters<typeof import('./keys.js').onCommands>[1], 'previous' | 'next' | 'open' | 'through'>, stop: () => void }}
 *   commands: for the screen's onCommands
 */
export function startScrollKeys(root, fontSize) {
  /** @type {number | null} */
  let target = null; // where a running scroll goes

  const isAt = (top) => Math.abs(window.scrollY - top) <= 1; // the browser rounds the end of the page
  const forget = () => { target = null; };
  const onScroll = () => { if (target !== null && isAt(target)) forget(); };

  const goTo = (/** @type {number} */ place) => {
    // Never past the ends: presses there would pile up and the first one back would do nothing.
    // innerHeight, unlike clientHeight, follows the address bar of a phone's browser.
    const top = Math.min(Math.max(place, 0), document.documentElement.scrollHeight - window.innerHeight);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top, behavior: still ? 'auto' : 'smooth' });
    target = isAt(top) ? null : top;
  };

  const step = (/** @type {1 | -1} */ direction) => (/** @type {{ byPage: boolean }} */ { byPage }) => {
    // The bar sticks to the top; in full screen it is hidden and its box is empty.
    const covered = root.querySelector('.stage-bar')?.getBoundingClientRect().bottom ?? 0;
    const { big, small } = scrollSteps(window.innerHeight - covered, fontSize());
    goTo((target ?? window.scrollY) + direction * (byPage ? big : small));
  };

  // scrollend: a scroll stopped before its target; an older Safari does not have it.
  const byHand = ['wheel', 'pointerdown', 'scrollend'];
  window.addEventListener('scroll', onScroll, { passive: true });
  byHand.forEach((type) => document.addEventListener(type, forget, { passive: true, capture: true }));
  return {
    commands: { previous: step(-1), next: step(1), open: () => goTo(0), through: 'text' },
    stop: () => {
      window.removeEventListener('scroll', onScroll);
      byHand.forEach((type) => document.removeEventListener(type, forget, { capture: true }));
    },
  };
}
