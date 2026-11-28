// The router (ARCHITECTURE.md, "Screens and routing"): follows the address hash
// (routes.js) and shows the screen it names. A screen is a small object:
//   load(route)  optional, asynchronous: the data the screen needs, or null when
//                the address names something that does not exist (an unknown song);
//   show(root, data, navigation)  renders the screen, registers its actions and
//                returns hide(), which undoes them when another screen takes over.
// One screen is shown at a time. When the address changes quickly, data that
// arrives after a newer address is dropped, so an old screen never replaces a new one.
//
// Every history entry the router shows carries `{ index, from }` in history.state:
// `index` counts the entries of the app's history (0 for the first one), `from` is
// the screen shown before the entry was first opened. The state stays with the entry,
// so `from` is still right after Back, Forward and a reload, and a screen can tell
// whether going back leads to the Songs screen. An entry without that state is new
// (a link, a typed address): it gets the next index and the screen shown last.

import { routeOf } from './routes.js';

/** @typedef {import('./routes.js').Route} Route */

/**
 * What a screen may do with the address.
 * @typedef {object} Navigation
 * @property {Route['screen'] | null} from the screen shown before this one; null on start
 * @property {() => void} back goes back in the history, like the browser's Back
 * @property {() => void} home replaces the address with the Songs screen's (no new history entry)
 * @property {(hash: string) => void} replace replaces the address with this hash (no new history
 *   entry); the entry keeps its `from`, e.g. a saved new song's Song view is "from" where the form was
 */

/** @typedef {{ index: number, from: Route['screen'] | null }} EntryState */

/**
 * @typedef {object} Screen
 * @property {(route: Route) => Promise<unknown>} [load]
 * @property {(root: HTMLElement, data: unknown, navigation: Navigation) => () => void} show returns hide()
 */

/**
 * Shows the screen of the current address now and on every change of the address.
 * @param {HTMLElement} root the element the screens render into
 * @param {Record<Route['screen'], Screen>} screens a screen for every route
 * @returns {Promise<void>} resolves when the first screen is shown
 */
export function startRouter(root, screens) {
  let hide = () => {};
  /** @type {Route['screen'] | null} */
  let shown = null;
  let index = 0; // the index of the entry shown last
  let latest = 0; // counts address changes, to drop data that arrives late

  // Screens set their own scroll position; the browser's restore on Back would fight it.
  history.scrollRestoration = 'manual';

  const back = () => history.back(); // the hashchange then shows the previous screen
  const replace = (hash) => {
    // The current entry's state (index and from) stays with the new address.
    history.replaceState(history.state, '', hash || location.pathname + location.search);
    showAddress(); // replaceState fires no hashchange
  };
  const home = () => replace('');

  // The state of the current entry; a new entry gets it now (replaceState with the
  // same address fires no hashchange).
  /** @returns {EntryState} */
  function entryState() {
    const state = history.state;
    if (Number.isInteger(state?.index)) return state;
    const fresh = shown === null ? { index: 0, from: null } : { index: index + 1, from: shown };
    history.replaceState(fresh, '');
    return fresh;
  }

  async function showAddress() {
    const request = ++latest;
    const state = entryState();
    index = state.index;
    const route = routeOf(location.hash);
    const screen = screens[route.screen];
    const data = screen.load ? await screen.load(route) : undefined;
    if (request !== latest) return;
    if (data === null) return home(); // the Songs screen always has data, so this ends
    hide();
    root.dataset.screen = route.screen; // e.g. the stage screen drops the column's top padding
    hide = screen.show(root, data, { from: state.from, back, home, replace });
    shown = route.screen;
  }

  window.addEventListener('hashchange', showAddress);
  return showAddress();
}
