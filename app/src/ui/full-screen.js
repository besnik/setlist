// Full screen in play mode (product spec play-mode.md, Full screen; T-153): the Full
// screen toggle hides the stage top bar and the play bar, so the song gets the whole
// window; the corners (components/play-bar.js, playCorners) show the same toggle (on,
// with an accent ring), the position and small Previous and Next buttons instead. It is
// turned on and off only by hand: the toggle, or Escape to leave (CEO, 2026-12-16);
// nothing shows the bars by itself. The look is in styles/play-screen.css; this module
// only sets the `play--full` class on the screen's root and the toggles' pressed state.
// The choice is remembered on the device (data/settings-repository.js) and stays when
// moving to another song: the screen keeps its root on a move.

import { setPlayFullScreen } from '../data/settings-repository.js';
import { delegate } from './events.js';

const FULL = 'play--full';

/**
 * Starts the Full screen toggle of play mode.
 * @param {HTMLElement} root the play screen, with the stage top bar, the play bar and the corners
 * @param {boolean} on full screen was on when the screen was rendered
 * @returns {{ leave: () => boolean, stop: () => void }} leave: turns full screen off when it
 *   is on (Escape) and says whether it was; stop: stops and turns the class off
 */
export function startFullScreen(root, on) {
  let full = on;

  const apply = () => {
    root.classList.toggle(FULL, full);
    for (const button of root.querySelectorAll('[data-action="toggle-full-screen"]')) {
      button.setAttribute('aria-pressed', String(full));
    }
  };

  const toggle = (_event, button) => {
    full = !full;
    // The toggle that was used is hidden now: the focus goes to the one that shows.
    const moveFocus = button === document.activeElement;
    apply();
    if (moveFocus) {
      const shown = [...root.querySelectorAll('[data-action="toggle-full-screen"]')].find((other) => other !== button);
      /** @type {HTMLElement | undefined} */ (shown)?.focus();
    }
    setPlayFullScreen(full);
  };

  const leave = () => {
    if (!full) return false;
    full = false;
    apply();
    setPlayFullScreen(false);
    return true;
  };

  apply();
  const stopToggle = delegate(root, 'click', { 'toggle-full-screen': toggle });
  const stop = () => {
    full = false;
    stopToggle();
    root.classList.remove(FULL);
  };
  return { leave, stop };
}
