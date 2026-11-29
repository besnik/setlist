// The tab bar's action (product spec setlists.md, Navigation), shared by the two
// screens that show the bar (components/tab-bar.js): tapping the other tab replaces
// the address with its screen's, so a tab switch adds no history entry and Back goes
// where it went before the switch. Tapping the active tab does nothing. A tap with a
// modifier key (e.g. open in a new browser tab) is left to the browser.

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
