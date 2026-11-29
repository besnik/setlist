// The Songs screen (product spec songs.md, "Song list" and "Search"; setlists.md,
// Navigation): loads the songs, shows the list and filters it as the user types; the
// tab bar switches to the Setlists screen (ui/tabs.js). The Play button (a link, kept
// in step with the list as the user types) starts play mode of the list as shown, as
// a new history entry, so closing play mode goes back here (ui/screens/play-screen.js).
// It keeps its state in memory while the app is open — the search text, the scroll
// position (restored when the screen shows again) and the app version shown below the
// list; play mode of the song list hands it its search text (setSearch), so it is
// right also after play mode was opened directly or reloaded. Damaged
// stored songs the repository left out are logged as a count, without their content.

import { listSongs } from '../../data/song-repository.js';
import { EMPTY_QUERY, searchSongs } from '../../domain/song-search.js';
import { sortSongs } from '../../domain/songs.js';
import { delegate } from '../events.js';
import { render } from '../html.js';
import { log } from '../log.js';
import { tabActions } from '../tabs.js';
import { SONGS_PLAY_ID, songList, songsPlay, songsView, versionLine } from '../views/songs-view.js';

/** @returns {import('../router.js').Screen & { setVersion: (version: string | null) => void, setSearch: (text: string) => void }} */
export function createSongsScreen() {
  /** @type {import('../../domain/song-search.js').SongQuery} */
  let query = EMPTY_QUERY;
  let scroll = 0;
  let version = null;

  return {
    async load() {
      const { songs, skipped } = await listSongs();
      if (skipped > 0) log.warn(`Damaged songs in storage left out: ${skipped}`);
      return sortSongs(songs);
    },

    show(root, songs, navigation) {
      render(root, songsView({ songs, shown: searchSongs(songs, query), query, version }));
      window.scrollTo(0, scroll);
      // Typing re-renders only the list, so the search field keeps its focus and cursor.
      const stops = [
        delegate(root, 'input', {
          search: (event, input) => {
            query = { ...query, text: input.value };
            const shown = searchSongs(songs, query);
            render(root.querySelector('#song-list'), songList(songs, shown));
            render(root.querySelector(`#${SONGS_PLAY_ID}`), songsPlay(shown, query));
          },
        }),
        delegate(root, 'click', tabActions(navigation)),
      ];
      return () => {
        scroll = window.scrollY;
        stops.forEach((stop) => stop());
      };
    },

    /**
     * Takes the search text of the played song list; another search starts the list at
     * the top. A text that searches the same (spaces around it, a blank one for no `?q=`)
     * keeps the field as typed.
     */
    setSearch(text) {
      if (text.trim() === query.text.trim()) return;
      query = { ...query, text };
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
