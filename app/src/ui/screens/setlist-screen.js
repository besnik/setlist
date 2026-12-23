// The Setlist screen (product spec setlists.md, Setlist): loads one setlist and the
// songs, shows the setlist's songs in order, and starts play mode from the Play pill (at
// the first song) or from a row (at that song): links to the play address as a new
// history entry, so closing play mode goes back here (ui/screens/play-screen.js). An unknown
// setlist shows the Setlists screen (the router replaces the address with routes.js `missingTo`).
// The back button and the keys of Back show the Setlists screen: back in the history when the
// setlist was opened from it, else in place of this address, so the app never leaves
// to the previous website. The browser's Back needs no code. Add songs and Edit (links)
// open the song picker and the Edit setlist screen as new history entries. The More
// button's menu (Export setlist) is in ui/library-actions.js. The screen makes no
// changes, so it has no failure message and nothing to keep on leave.
// It keeps the scroll position of the setlist shown last while the app is open, so
// closing play mode returns to the same place in the list; another setlist starts at the top.
// Continue (play-mode.md): when play mode left a place in this setlist (data/settings-
// repository.js, at most 12 hours old, neither the first nor the last song), the Play pill
// reads Continue and leads to that song, its row is marked, and the list is scrolled to it
// in place of the remembered scroll.
// Keys (keyboard-and-pedal.md): ui/list-keys.js marks a song to play, starting at the one
// startSongId names; `onOpen` tells the Setlists screen which setlist was opened last.

import { listSongs } from '../../data/song-repository.js';
import { getSetlist } from '../../data/setlist-repository.js';
import { getChordNotation, getResume } from '../../data/settings-repository.js';
import { continueSongId, startSongId } from '../../domain/resume.js';
import { setlistSongs } from '../../domain/setlists.js';
import { closeDialogs } from '../dialogs.js';
import { delegate } from '../events.js';
import { setlistMenuActions } from '../library-actions.js';
import { render } from '../html.js';
import { startListKeys } from '../list-keys.js';
import { playSetlistHash } from '../routes.js';
import { setlistView } from '../views/setlist-view.js';

/** @typedef {import('../../domain/setlists.js').Setlist} Setlist */
/** @typedef {import('../../domain/songs.js').Song} Song */

/**
 * @param {{ onOpen: (setlistId: string) => void }} options
 * @returns {import('../router.js').Screen}
 */
export function createSetlistScreen({ onOpen }) {
  let last = { id: '', scroll: 0 }; // the setlist shown last and where it was scrolled

  return {
    // null for an unknown id: the router shows the Setlists screen
    async load({ id }) {
      const [setlist, { songs }, resume, notation] = await Promise.all([getSetlist(id), listSongs(), getResume(id), getChordNotation()]);
      if (!setlist) return null;
      const queue = setlistSongs(setlist, songs);
      return { setlist, songs: queue, resume, continueId: continueSongId(resume, queue), notation };
    },

    show(root, /** @type {{ setlist: Setlist, songs: Song[], resume: import('../../domain/resume.js').Resume | null, continueId: string | null, notation: import('../../domain/chord-notation.js').ChordNotation }} */ data, navigation) {
      const { setlist, songs, resume } = data;
      onOpen(setlist.id);
      render(root, setlistView(data));
      const marked = data.continueId && root.querySelector('.song-row--continue');
      if (marked) marked.scrollIntoView({ block: 'center' });
      else window.scrollTo(0, last.id === setlist.id ? last.scroll : 0);

      const before = navigation.shownBefore;
      const played = before?.screen === 'play-setlist' && before.id === setlist.id;
      const startId = startSongId(resume, songs, played);
      const stops = [
        delegate(root, 'click', { back: navigation.close, ...setlistMenuActions(setlist.id, navigation) }),
        startListKeys(root, {
          rows: '.song-row',
          startHref: () => startId && playSetlistHash(setlist.id, startId),
          markNow: navigation.byKey,
          back: navigation.close,
        }),
      ];
      return () => {
        last = { id: setlist.id, scroll: window.scrollY };
        closeDialogs(root);
        stops.forEach((stop) => stop());
      };
    },
  };
}
