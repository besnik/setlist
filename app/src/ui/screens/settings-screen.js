// The Settings screen (product spec settings.md, "Settings screen"): opened from the
// More menu of the Songs and the Setlists screen. It loads nothing. The back button
// and Escape close it: back in the history when it was opened from the Songs or the
// Setlists screen (that screen then shows its search text and scroll position as
// they were), else the Songs screen in place of this address, so the app never
// leaves to the previous website. The browser's Back needs no code.

import { delegate, onKeys } from '../events.js';
import { render } from '../html.js';
import { SONGS_HASH } from '../routes.js';
import { settingsView } from '../views/settings-view.js';

/** @returns {import('../router.js').Screen} */
export function createSettingsScreen() {
  return {
    show(root, _data, navigation) {
      render(root, settingsView());
      window.scrollTo(0, 0);

      const fromList = navigation.from === 'songs' || navigation.from === 'setlists';
      const close = fromList ? navigation.back : () => navigation.replace(SONGS_HASH);

      const stops = [delegate(root, 'click', { back: close }), onKeys(document, { Escape: close })];
      return () => stops.forEach((stop) => stop());
    },
  };
}
