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
// Leave guard (product spec songs.md, "Unsaved changes"): the shown screen may give a
// guard, `{ unsaved, ask }`. When the address changes (Back, Forward, the Android back
// gesture, a typed address or a link) while the guard says unsaved, the router puts
// the screen's entry back first (`history.go(-move)`, the hashchange that causes is
// ignored), so the address stays the screen's while it asks; Discard repeats the move
// with the guard off, Keep editing stays. An open dialog is closed first (Safari does
// not close it on Back by itself); Back while the guard's own question is open counts
// as Keep editing. The screen leaves by its own buttons through `navigation.leave`,
// which asks the same way; back(), home(), close(), closeGone(), replace() and open() leave without asking (e.g.
// after a save). Reloading or closing the tab with unsaved changes gets the browser's
// own question (beforeunload).

import { closeDialogs } from './dialogs.js';
import { closeTo, goneTo, missingTo, routeOf } from './routes.js';

// How long putting an entry back may take before the router checks it and tries again.
const RETRY_MS = 1000;

/** @typedef {import('./routes.js').Route} Route */

/**
 * What a screen may do with the address.
 * @typedef {object} Navigation
 * @property {Route['screen'] | null} from the screen shown before this one; null on start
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
 * @property {(guard: LeaveGuard) => void} guard asks before the screen is left while it has unsaved
 *   changes; back(), home(), close(), closeGone(), replace() and open() turn it off (the screen chose to leave)
 * @property {(go: () => void) => Promise<void>} leave the screen's own way out (Cancel, Escape): asks
 *   the guard first when there are unsaved changes, then runs `go` (e.g. back) unless the answer was to stay
 */

/**
 * What the router asks a screen before it is left.
 * @typedef {object} LeaveGuard
 * @property {() => boolean} unsaved whether leaving now would lose changes
 * @property {() => Promise<boolean>} ask shows the screen's question; true to leave (Discard).
 *   Resolves false when its dialog is closed from outside (closeDialogs).
 */

/** @typedef {{ index: number, from: Route['screen'] | null }} EntryState */

/**
 * @typedef {object} Screen
 * @property {(route: Route) => Promise<unknown>} [load]
 * @property {(route: Route) => string} [missing] the address hash shown in place of this screen's
 *   when load returns null; routes.js `missingTo` when not given. Its screen must have data, or a
 *   missing address that ends at a screen that always has.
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
  /** @type {LeaveGuard | null} */
  let guard = null; // the shown screen's; null while it has none or is being left
  let asking = false; // the guard's question is open
  /** @type {(() => void) | null} */
  let restoring = null; // while the shown entry is put back: checks each hashchange

  // Screens set their own scroll position; the browser's restore on Back would fight it.
  history.scrollRestoration = 'manual';

  const back = () => {
    guard = null;
    history.back(); // the hashchange then shows the previous screen
  };
  const replace = (hash) => {
    guard = null;
    // The current entry's state (index and from) stays with the new address.
    history.replaceState(history.state, '', hash || location.pathname + location.search);
    return showAddress(); // replaceState fires no hashchange
  };
  const home = () => replace('');
  const open = (hash) => {
    guard = null;
    location.hash = hash; // the hashchange then shows the new entry's screen
  };
  const setGuard = (screenGuard) => {
    guard = screenGuard;
  };

  // Whether the guard lets the screen go: asks when there are unsaved changes. A
  // second question while one is open is an answer to stay.
  async function mayLeave() {
    if (guard === null || !guard.unsaved()) return true;
    if (asking) return false;
    closeDialogs(root); // e.g. an open help; the question takes its place
    asking = true;
    try {
      return await guard.ask();
    } finally {
      asking = false;
    }
  }

  const leave = async (go) => {
    if (await mayLeave()) go();
  };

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
    if (data === null) {
      return replace(screen.missing ? screen.missing(route) : missingTo(route)); // ends at a screen that always has data
    }
    hide();
    guard = null;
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
    hide = screen.show(root, data, { from: state.from, back, home, close, closeGone, replace, update, open, guard: setGuard, leave });
    shown = route.screen;
  }

  async function onHashChange() {
    if (restoring) {
      // While the shown entry is put back below, the screen stays as it is.
      restoring();
      return;
    }
    const move = moveTo(history.state, index);
    // A late hashchange of the shown entry itself (after it was put back): keep the screen.
    if (move === 0 && guard !== null) return;
    if (guard === null || move === 0 || !guard.unsaved()) {
      showAddress();
      return;
    }
    // Back to the screen's entry before anything else, so the address stays its own.
    await putBack(move);
    if (asking) {
      closeDialogs(root); // Back while the question is open: Keep editing
      return;
    }
    if (!(await mayLeave())) return; // Keep editing
    guard = null;
    history.go(move); // the hashchange then shows where the user was going
  }

  // Moves the history back to the shown entry, `move` entries away; done when an
  // address change lands on it. The browser may report a move late (two quick Backs
  // fire two hashchanges, the second after the entry was put back) or drop one (e.g.
  // while it still finishes its own Back): when no change lands on the entry for a
  // while, the router checks where the history is and moves again.
  function putBack(move) {
    return new Promise((resolve) => {
      let timer = 0;
      const landed = () => {
        if (moveTo(history.state, index) !== 0) return false;
        clearTimeout(timer);
        restoring = null;
        resolve();
        return true;
      };
      const retry = () => {
        if (landed()) return;
        history.go(-moveTo(history.state, index));
        timer = setTimeout(retry, RETRY_MS);
      };
      restoring = () => {
        if (landed()) return;
        clearTimeout(timer); // still moving: wait for the next change
        timer = setTimeout(retry, RETRY_MS);
      };
      history.go(-move);
      timer = setTimeout(retry, RETRY_MS);
    });
  }

  window.addEventListener('hashchange', onHashChange);
  window.addEventListener('beforeunload', (event) => {
    if (!guard?.unsaved()) return;
    event.preventDefault(); // the browser asks "Leave site?"
    event.returnValue = ''; // the same for browsers that only read this
  });
  return showAddress();
}

/**
 * How many entries the history moved from the shown entry to the new one: from the
 * new entry's index, or one step forward for an entry without state (a typed address
 * or a link). 0 when it cannot be told (an entry with the same index), so the router
 * does not try to put it back (history.go(0) would reload the page).
 * @param {unknown} state history.state of the new entry
 * @param {number} index the index of the shown entry
 * @returns {number}
 */
export function moveTo(state, index) {
  const target = /** @type {Partial<EntryState> | null} */ (state)?.index;
  return Number.isInteger(target) ? target - index : 1;
}
