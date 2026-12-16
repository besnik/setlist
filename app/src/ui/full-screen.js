// Full screen in play mode (product spec play-mode.md, Full screen; T-153): the Full
// screen toggle of the stage top bar (components/stage-bar.js) hides the stage top bar
// and the play bar, so the song gets the whole window; the corners (components/play-bar.js)
// show the position and small Previous and Next buttons instead. The look is in
// styles/play-screen.css; this module only sets two classes on the screen's root:
//
// - `play--full`: full screen is on (the bars are hidden, the corners show);
// - `play--bars`: in full screen, the bars are shown over the song for a moment.
//
// A tap on the song (not on a button, a link, a field or an open panel, and not the end
// of a swipe or a scroll) shows the bars, or hides them when they show; so does moving
// the mouse (a computer has no finger to tap with; a click then only shows them). The button in the top right corner
// (components/play-bar.js, playCorners) leaves full screen with one tap; so does Escape
// (the play screen asks `leave` first and closes play mode only when it was off). They hide by
// themselves BARS_MS after the last tap on the song or in a bar, unless the keyboard
// focus is in them (Tab into a hidden bar shows it). The choice is remembered on the
// device (data/settings-repository.js) and stays when moving to another song: the
// screen keeps its root and its bars on a move.

import { setPlayFullScreen } from '../data/settings-repository.js';
import { delegate } from './events.js';

/** How long the bars stay shown in full screen after the last tap, in ms. */
export const BARS_MS = 2000; // short, so it is plain that they hide by themselves (CEO, 2026-12-16)

const FULL = 'play--full';
const BARS_SELECTOR = '.stage-bar, .play-bar';
const BARS = 'play--bars';

// A tap on these is theirs, not a tap on the song.
const INTERACTIVE = 'a, button, input, select, textarea, label, summary, iframe, .transpose-panel, .video-block';

// A pointer that moved further than this between down and up was a swipe or a scroll.
const TAP_SLOP_PX = 10;

/**
 * Starts the Full screen toggle of play mode.
 * @param {HTMLElement} root the play screen, with the stage top bar and the play bar
 * @param {boolean} on full screen was on when the screen was rendered
 * @returns {{ leave: () => boolean, stop: () => void }} leave: turns full screen off when it
 *   is on (Escape) and says whether it was; stop: stops and turns the classes off
 */
export function startFullScreen(root, on) {
  let full = on;
  let timer = 0;
  /** @type {{ x: number, y: number, mouse: boolean } | null} */
  let down = null;
  /** @type {{ x: number, y: number } | null} */
  let moveFrom = null; // where the mouse was last (onPointerMove)

  const bars = () => /** @type {HTMLElement[]} */ ([...root.querySelectorAll(BARS_SELECTOR)]);
  const keyboardInBars = () => {
    const focused = document.activeElement;
    return Boolean(focused?.matches(':focus-visible') && bars().some((bar) => bar.contains(focused)));
  };

  const hideBars = () => {
    clearTimeout(timer);
    root.classList.remove(BARS);
  };
  const showBars = () => {
    clearTimeout(timer);
    root.classList.add(BARS);
    if (!keyboardInBars()) timer = window.setTimeout(hideBars, BARS_MS);
  };
  const apply = () => {
    hideBars();
    root.classList.toggle(FULL, full);
    root.querySelector('[data-action="toggle-full-screen"]')?.setAttribute('aria-pressed', String(full));
  };

  const toggle = () => {
    full = !full;
    moveFrom = null;
    apply();
    // Turned on from the keyboard: the focus stays on the button, so its bar stays shown.
    if (full && keyboardInBars()) showBars();
    setPlayFullScreen(full);
  };

  // The mouse moved: the bars show (a pointer that only rests does nothing). The first
  // move after a change of full screen only sets the start point.
  const onPointerMove = (/** @type {PointerEvent} */ event) => {
    if (!full || event.pointerType !== 'mouse') return;
    const from = moveFrom;
    moveFrom = { x: event.clientX, y: event.clientY };
    if (from && Math.hypot(event.clientX - from.x, event.clientY - from.y) > TAP_SLOP_PX) showBars();
  };

  const onPointerDown = (/** @type {PointerEvent} */ event) => {
    down = { x: event.clientX, y: event.clientY, mouse: event.pointerType === 'mouse' };
  };
  const onClick = (/** @type {MouseEvent} */ event) => {
    if (!full) return;
    const target = /** @type {Element} */ (event.target);
    const moved = down && Math.hypot(event.clientX - down.x, event.clientY - down.y) > TAP_SLOP_PX;
    const mouse = Boolean(down?.mouse);
    down = null;
    if (target.closest(BARS_SELECTOR)) {
      if (root.classList.contains(BARS)) showBars(); // a tap in a bar keeps it a while longer
      return;
    }
    if (target.closest(INTERACTIVE)) return;
    if (moved || String(window.getSelection?.() ?? '') !== '') return;
    // A mouse has already shown the bars by moving: its click keeps them, never hides them.
    if (root.classList.contains(BARS) && !mouse) hideBars();
    else showBars();
  };
  // The keyboard in a hidden bar shows it; leaving the bars starts the time again.
  const onFocusIn = (/** @type {FocusEvent} */ event) => {
    const target = /** @type {Element} */ (event.target);
    if (full && target.closest(BARS_SELECTOR) && target.matches(':focus-visible')) showBars();
  };
  const onFocusOut = () => {
    if (full && root.classList.contains(BARS)) {
      // After the focus has moved: it may have moved to the other bar.
      setTimeout(() => {
        if (full && root.classList.contains(BARS)) showBars();
      });
    }
  };

  apply();
  root.addEventListener('pointerdown', onPointerDown);
  root.addEventListener('pointermove', onPointerMove);
  root.addEventListener('click', onClick);
  root.addEventListener('focusin', onFocusIn);
  root.addEventListener('focusout', onFocusOut);
  const leave = () => {
    if (!full) return false;
    toggle();
    return true;
  };
  const stopToggle = delegate(root, 'click', {
    'toggle-full-screen': toggle,
    'leave-full-screen': leave,
  });
  const stop = () => {
    full = false;
    clearTimeout(timer);
    stopToggle();
    root.removeEventListener('pointerdown', onPointerDown);
    root.removeEventListener('pointermove', onPointerMove);
    root.removeEventListener('click', onClick);
    root.removeEventListener('focusin', onFocusIn);
    root.removeEventListener('focusout', onFocusOut);
    root.classList.remove(FULL, BARS);
  };
  return { leave, stop };
}
