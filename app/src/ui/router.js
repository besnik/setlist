// The router (ARCHITECTURE.md, "Screens and routing"): follows the address hash
// (routes.js) and shows the screen it names. A screen is a small object:
//   load(route)  optional, asynchronous: the data the screen needs, or null when
//                the address names something that does not exist (an unknown song);
//                the address then becomes the one routes.js `missingTo` names (the
//                Setlists screen's for an unknown setlist), or the screen's own
//                `missing(route)` when it knows better (play mode's next song);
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
// Where a screen closes to is decided in routes.js (closeTo, goneTo); a screen
// leaves that way through navigation.close and navigation.closeGone.
//
// The router never stops a screen from being left: a screen with unsaved work keeps
// it itself when it is hidden (the song form's draft, ui/song-draft.js).

import { followLastInput } from './keys.js';
import { closeTo, goneTo, missingTo, routeOf } from './routes.js';

/** @typedef {import('./routes.js').Route} Route */

/**
 * What a screen may do with the address.
 * @typedef {object} Navigation
 * @property {Route['screen'] | null} from the screen shown before this one; null on start
 * @property {Route | null} shownBefore the route shown right before, also when going back (`from`
 *   belongs to the history entry and does not say it); null on start
 * @property {boolean} byKey the screen is shown by a key press, not by a tap (the list screens then
 *   mark a row, ui/list-keys.js)
 * @property {() => void} back goes back in the history, like the browser's Back
 * @property {() => void} home replaces the address with the Songs screen's (no new history entry)
 * @property {() => void} close closes the screen where routes.js `closeTo` says: back, or its address
 *   in place of this one (the close or back button, Cancel, Escape)
 * @property {() => void} closeGone leaves the screen where routes.js `goneTo` says, once what it was
 *   opened on is gone (a deleted setlist, a reset library)
 * @property {(hash: string) => Promise<void>} replace replaces the address with this hash (no new history
 *   entry); the entry keeps its `from`, e.g. a saved new song's Song view is "from" where the form was.
 *   The same hash shows the screen again with fresh data (e.g. after an import). Resolves once the
 *   screen is shown (or its data were dropped for a newer address)
 * @property {(hash: string) => boolean} update replaces the address with this hash and keeps the
 *   screen shown (no new history entry, no load): the screen shows the new place itself, e.g. the
 *   next song in play mode. False, changing nothing, once the address moved on (the screen is being
 *   left), so a late update never renames another screen's entry
 * @property {(hash: string) => void} open opens this hash as a new history entry, like a link
 *   (e.g. a new setlist after Create); its entry is "from" this screen
 */

/** @typedef {{ index: number, from: Route['screen'] | null }} EntryState */

/**
 * @typedef {object} Screen
 * @property {(route: Route) => Promise<unknown>} [load]
 * @property {(route: Route) => string} [missing] the address hash shown in place of this screen's
 *   when load returns null; routes.js `missingTo` when not given. Its screen must have data, or a
 *   missing address that ends at a screen that always has.
 * @property {(root: HTMLElement, data: unknown, navigation: Navigation) => () => void} show returns
 *   hide(), called while the screen is still on the page, right before the next one is drawn
 */

/**
 * Shows the screen of the current address now and on every change of the address.
 * @param {HTMLElement} root the element the screens render into
 * @param {Record<Route['screen'], Screen>} screens a screen for every route
 * @returns {Promise<void>} resolves when the first screen is shown
 */
export function startRouter(root, screens) {
  let hide = () => {};
  /** @type {Route | null} */
  let shown = null;
  let index = 0; // the index of the entry shown last
  let latest = 0; // counts address changes, to drop data that arrives late
  const lastInputIsKey = followLastInput(document);

  // Screens set their own scroll position; the browser's restore on Back would fight it.
  history.scrollRestoration = 'manual';

  const back = () => {
    history.back(); // the hashchange then shows the previous screen
  };
  const replace = (hash) => {
    // The current entry's state (index and from) stays with the new address.
    history.replaceState(history.state, '', hash || location.pathname + location.search);
    return showAddress(); // replaceState fires no hashchange
  };
  const home = () => replace('');
  const open = (hash) => {
    location.hash = hash; // the hashchange then shows the new entry's screen
  };

  // The state of the current entry; a new entry gets it now (replaceState with the
  // same address fires no hashchange).
  /** @returns {EntryState} */
  function entryState() {
    const state = history.state;
    if (Number.isInteger(state?.index)) return state;
    const fresh = shown === null ? { index: 0, from: null } : { index: index + 1, from: shown.screen };
    history.replaceState(fresh, '');
    return fresh;
  }

  async function showAddress() {
    const request = ++latest;
    const byKey = lastInputIsKey(); // now: a tap while the data load says nothing about this address
    const state = entryState();
    index = state.index;
    const route = routeOf(location.hash);
    const screen = screens[route.screen];
    const data = screen.load ? await screen.load(route) : undefined;
    if (request !== latest) return;
    if (data === null) {
      return replace(screen.missing ? screen.missing(route) : missingTo(route)); // ends at a screen that always has data
    }
    hide();
    root.dataset.screen = route.screen; // e.g. the stage screen drops the column's top padding
    const update = (hash) => {
      if (request !== latest) return false;
      history.replaceState(history.state, '', hash); // fires no hashchange: the screen stays
      return true;
    };
    // Where the screen leaves to: back, or the target address in place of its own.
    const go = (target) => ('back' in target ? back() : replace(target.hash));
    const close = () => go(closeTo(route, state.from));
    const closeGone = () => go(goneTo(route, state.from));
    hide = screen.show(root, data, { from: state.from, shownBefore: shown, byKey, back, home, close, closeGone, replace, update, open });
    shown = route;
  }

  window.addEventListener('hashchange', () => showAddress());
  return showAddress();
}
