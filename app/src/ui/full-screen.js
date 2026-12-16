// Full screen of a stage screen (product specs play-mode.md, Full screen, T-153; songs.md,
// Song view, Full screen, T-157): hides the stage top bar (and play mode's play bar), so
// the song gets the whole window; the corner toggle (components/full-screen-toggle.js)
// shows instead, on, with an accent ring; play mode adds its own corners
// (components/play-bar.js). It is turned on and off only by hand: a toggle, the Song
// view's menu item, or Escape to leave (CEO, 2026-12-16); nothing shows the bar by itself.
// The look is in styles/components.css (and play mode's own in styles/play-screen.css);
// this module only sets the `stage--full` class on the screen's root, the toggles'
// pressed state and the focus. Each screen remembers its own choice on the device
// (data/settings-repository.js, the `save` it passes), and play mode keeps it when
// moving to another song: the screen keeps its root on a move.

import { delegate } from './events.js';
import { FULL_SCREEN_CORNER } from './components/full-screen-toggle.js';

const FULL = 'stage--full';
const TOGGLE = '[data-action="toggle-full-screen"]';

/**
 * Starts full screen on a stage screen.
 * @param {HTMLElement} root the stage screen, with the stage top bar and the corner toggle
 * @param {boolean} on full screen was on when the screen was rendered
 * @param {{ save: (on: boolean) => unknown, offFocus: () => HTMLElement | null }} options
 *   save: remembers the screen's choice; offFocus: the element of the bar that gets the
 *   focus when full screen turns off (the bar's toggle in play mode, More in the Song view)
 * @returns {{ enter: () => boolean, leave: () => boolean, stop: () => void }} enter and
 *   leave: turn full screen on or off when it is not already and say whether they did
 *   (the menu item, Escape); stop: stops and turns the class off
 */
export function startFullScreen(root, on, { save, offFocus }) {
  let full = on;

  const apply = () => {
    root.classList.toggle(FULL, full);
    for (const button of root.querySelectorAll(TOGGLE)) button.setAttribute('aria-pressed', String(full));
  };

  // What had the focus may be hidden now: it goes to the control that shows instead.
  const set = (next) => {
    if (next === full) return false;
    full = next;
    apply();
    save(full);
    const target = full ? root.querySelector(`.${FULL_SCREEN_CORNER} ${TOGGLE}`) : offFocus();
    /** @type {HTMLElement | null} */ (target)?.focus();
    return true;
  };

  apply();
  const stopToggle = delegate(root, 'click', { 'toggle-full-screen': () => set(!full) });
  const stop = () => {
    full = false;
    stopToggle();
    root.classList.remove(FULL);
  };
  return { enter: () => set(true), leave: () => set(false), stop };
}
