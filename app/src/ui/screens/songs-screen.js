// The Songs screen (product spec songs.md, "Song list" and "Search"; setlists.md,
// Navigation): loads the songs, shows the list and filters it as the user types; the
// tab bar switches to the Setlists screen (ui/tabs.js), the More menu imports a
// file and backs up the songbook (ui/library-actions.js; after an import the screen
// loads again). It keeps its state in
// memory while the app is open — the search text, the scroll position (restored
// when the screen shows again; forget() drops both, after Reset data) and the app
// version shown below the list. The key chips follow the Chord notation setting
// (songs.md, M10), read each time the screen loads. Damaged
// stored songs the repository left out are logged as a count, without their content.

import { getChordNotation } from '../../data/settings-repository.js';
import { listSongs } from '../../data/song-repository.js';
import { EMPTY_QUERY, searchSongs } from '../../domain/song-search.js';
import { sortSongs } from '../../domain/songs.js';
import { closeDialogs } from '../dialogs.js';
import { delegate } from '../events.js';
import { render } from '../html.js';
import { moreMenuActions } from '../library-actions.js';
import { log } from '../log.js';
import { tabActions } from '../tabs.js';
import { songList, songsView, versionLine } from '../views/songs-view.js';

/** @returns {import('../router.js').Screen & { setVersion: (version: string | null) => void, forget: () => void }} */
export function createSongsScreen() {
  /** @type {import('../../domain/song-search.js').SongQuery} */
  let query = EMPTY_QUERY;
  let scroll = 0;
  let version = null;

  return {
    async load() {
      const [{ songs, skipped }, notation] = await Promise.all([listSongs(), getChordNotation()]);
      if (skipped > 0) log.warn(`Damaged songs in storage left out: ${skipped}`);
      return { songs: sortSongs(songs), notation };
    },

    show(root, { songs, notation }, navigation) {
      render(root, songsView({ songs, shown: searchSongs(songs, query), query, version, notation }));
      window.scrollTo(0, scroll);
      // Typing re-renders only the list, so the search field keeps its focus and cursor.
      const stops = [
        delegate(root, 'input', {
          search: (event, input) => {
            query = { ...query, text: input.value };
            render(root.querySelector('#song-list'), songList(songs, searchSongs(songs, query), notation));
          },
        }),
        delegate(root, 'click', { ...tabActions(navigation), ...moreMenuActions(navigation) }),
      ];
      return () => {
        scroll = window.scrollY;
        closeDialogs(root);
        stops.forEach((stop) => stop());
      };
    },

    /** Forgets the kept search text and scroll position (Reset data): an empty search, at the top. */
    forget() {
      query = EMPTY_QUERY;
      scroll = 0;
    },

    /** Shows the app version below the list once the service worker has answered. */
    setVersion(found) {
      version = found;
      const line = document.getElementById('app-version'); // only while this screen is shown
      if (version && line) render(line, versionLine(version));
    },
  };
}
