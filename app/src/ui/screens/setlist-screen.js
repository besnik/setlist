// The Setlist screen (product spec setlists.md, Setlist): loads one setlist and the
// songs, shows the setlist's songs in order, and starts play mode from the Play pill (at
// the first song) or from a row (at that song): links to the play address as a new
// history entry, so closing play mode goes back here (ui/screens/play-screen.js). An unknown
// setlist shows the Setlists screen (the router replaces the address with `missing`).
// The back button and Escape show the Setlists screen: back in the history when the
// setlist was opened from it, else in place of this address, so the app never leaves
// to the previous website. The browser's Back needs no code. Add songs and Edit (links)
// open the song picker and the Edit setlist screen as new history entries. The More
// button's menu (Export setlist) is in ui/library-actions.js. The screen makes no
// changes, so it has no failure message and no leave guard.
// It keeps the scroll position of the setlist shown last while the app is open, so
// closing play mode returns to the same place in the list; another setlist starts at the top.

import { listSongs } from '../../data/song-repository.js';
import { getSetlist } from '../../data/setlist-repository.js';
import { setlistSongs } from '../../domain/setlists.js';
import { closeDialogs } from '../dialogs.js';
import { delegate, onKeys } from '../events.js';
import { setlistMenuActions } from '../library-actions.js';
import { render } from '../html.js';
import { SETLISTS_HASH } from '../routes.js';
import { setlistView } from '../views/setlist-view.js';

/** @typedef {import('../../domain/setlists.js').Setlist} Setlist */
/** @typedef {import('../../domain/songs.js').Song} Song */

/** @returns {import('../router.js').Screen} */
export function createSetlistScreen() {
  let last = { id: '', scroll: 0 }; // the setlist shown last and where it was scrolled

  return {
    missing: SETLISTS_HASH,

    // null for an unknown id: the router shows the Setlists screen
    async load({ id }) {
      const [setlist, { songs }] = await Promise.all([getSetlist(id), listSongs()]);
      return setlist && { setlist, songs: setlistSongs(setlist, songs) };
    },

    show(root, /** @type {{ setlist: Setlist, songs: Song[] }} */ data, navigation) {
      render(root, setlistView(data));
      window.scrollTo(0, last.id === data.setlist.id ? last.scroll : 0);

      const close = navigation.from === 'setlists' ? navigation.back : () => navigation.replace(SETLISTS_HASH);
      const stops = [
        delegate(root, 'click', { back: close, ...setlistMenuActions(data.setlist.id, navigation) }),
        onKeys(document, { Escape: close }),
      ];
      return () => {
        last = { id: data.setlist.id, scroll: window.scrollY };
        closeDialogs(root);
        stops.forEach((stop) => stop());
      };
    },
  };
}
