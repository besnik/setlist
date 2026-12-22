// The Band screen (product spec live-room.md, Band tab, M300): shows the Live room card;
// while the screen is shown, its offline line follows the connection (navigator.onLine
// and the online / offline events). The screen keeps its scroll position while the app
// is open, as the other tabs' screens do; the tab bar switches screens (ui/tabs.js).

import { delegate } from '../events.js';
import { render } from '../html.js';
import { tabActions } from '../tabs.js';
import { BAND_OFFLINE_ID, bandView, offlineLine } from '../views/band-view.js';

/** @returns {import('../router.js').Screen} */
export function createBandScreen() {
  let scroll = 0;

  return {
    show(root, _data, navigation) {
      render(root, bandView({ online: navigator.onLine }));
      window.scrollTo(0, scroll);

      const follow = () => render(/** @type {HTMLElement} */ (root.querySelector(`#${BAND_OFFLINE_ID}`)), offlineLine(navigator.onLine));
      window.addEventListener('online', follow);
      window.addEventListener('offline', follow);
      const stop = delegate(root, 'click', tabActions(navigation));
      return () => {
        scroll = window.scrollY;
        window.removeEventListener('online', follow);
        window.removeEventListener('offline', follow);
        stop();
      };
    },
  };
}
