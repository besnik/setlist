// The tab bar's action (product spec setlists.md, Navigation), shared by the
// screens that show the bar (components/tab-bar.js): tapping the other tab replaces
// the address with its screen's, so a tab switch adds no history entry and Back goes
// where it went before the switch. Tapping the active tab does nothing. A tap with a
// modifier key (e.g. open in a new browser tab) is left to the browser.
// The keys of Back switch the same way, to the tab on the left (keyboard-and-pedal.md,
// "Back between the tabs"; T-239).

import { tabOnLeft } from './components/tab-bar.js';
import { routeOf } from './routes.js';

/**
 * The delegated click action of the tabs, for the screen's `delegate(root, 'click', …)`.
 * @param {import('./router.js').Navigation} navigation the shown screen's
 * @returns {Record<string, import('./events.js').Action>}
 */
export function tabActions(navigation) {
  return {
    'switch-tab': (event, link) => {
      const click = /** @type {MouseEvent} */ (event);
      if (click.button !== 0 || click.altKey || click.ctrlKey || click.metaKey || click.shiftKey) return;
      event.preventDefault();
      if (link.getAttribute('aria-current') === 'page') return;
      navigation.replace(/** @type {string} */ (link.getAttribute('href')));
    },
  };
}

/**
 * The commands that all tab screens share, for their `onCommands` or `startListKeys`. Back shows
 * the tab on the left. The tab is read from the address, not from the shown screen: that one
 * stays, with its keys, until the next one has its data, and a quick second press is a second
 * step. Escape closes things, and here is nothing to close: it does nothing, but is handled, so
 * Android makes no system Back of it.
 * @param {import('./router.js').Navigation} navigation the shown screen's
 * @returns {{ back: () => void, escape: () => void }}
 */
export function tabCommands(navigation) {
  return {
    back: () => {
      const hash = tabOnLeft(routeOf(location.hash).screen);
      if (hash) navigation.replace(hash); // else another screen is on its way, e.g. a setlist just opened
    },
    escape: () => {},
  };
}
