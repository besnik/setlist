// Export songs (product spec import-export.md, "Export songs"): loads all songs and
// lets the user check the songs to export; none is checked when it opens. The search
// (domain/song-search.js) filters the rows as the user types and starts empty each
// time; a checked song that is filtered out stays checked. Checking and unchecking
// only change the screen's state (the browser toggles the box): only the count and
// the Export button (disabled while nothing is checked) change, so nothing is lost
// while typing or scrolling.
// Export reads the songs again (data/library-repository.js, never the sample songs in
// place of the user's), so a checked song deleted in another tab meanwhile is left
// out; writes one file with the checked songs in the order of the Songs screen and no
// setlists, and sends it out (ui/files.js). After the file is shared or downloaded the
// screen closes; when the share menu was closed without a choice it stays as it was.
// Storage that cannot be read writes nothing and shows the message at the top.
// Cancel and Escape close the screen: back in the history when it was opened from the
// Songs screen, else the Songs screen in place of this address, so the
// screen never stays in the history. The browser's Back needs no code. A close while
// the songs are read sends nothing.
// It works like the setlist's song picker but shares no code with it (CEO,
// 2026-11-30): the two screens may change apart.

import { STORAGE_FAILURES } from '../../data/database.js';
import { readLibrary } from '../../data/library-repository.js';
import { getChordNotation } from '../../data/settings-repository.js';
import { listSongs } from '../../data/song-repository.js';
import { songsFileName } from '../../domain/export-file-names.js';
import { writeLibraryFile } from '../../domain/library-file.js';
import { EMPTY_QUERY, searchSongs } from '../../domain/song-search.js';
import { sortSongs } from '../../domain/songs.js';
import { delegate, onKeys } from '../events.js';
import { sendFile } from '../files.js';
import { render } from '../html.js';
import { READ_FAILURE } from '../library-message.js';
import { exportCount, exportFailure, exportSongList, exportSongsView } from '../views/export-songs-view.js';

/** @typedef {import('../../domain/songs.js').Song} Song */

/** @returns {import('../router.js').Screen} */
export function createExportSongsScreen() {
  return {
    async load() {
      const [{ songs }, notation] = await Promise.all([listSongs(), getChordNotation()]);
      return { songs: sortSongs(songs), notation };
    },

    show(root, /** @type {{ songs: Song[], notation: import('../../domain/chord-notation.js').ChordNotation }} */ { songs, notation }, navigation) {
      const checked = new Set();
      let query = EMPTY_QUERY;
      let shown = true;
      let sending = false; // an Export is being read and sent; another Export meanwhile is ignored

      render(root, exportSongsView({ songs, shown: songs, checked, notation }));
      window.scrollTo(0, 0);

      const close = navigation.from === 'songs' ? navigation.back : navigation.home;
      const part = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
      const exportButton = /** @type {HTMLButtonElement} */ (root.querySelector('[data-action="export"]'));

      // The message at the top; seen, the focus stays where it is.
      const showFailure = (/** @type {string | null} */ message) => {
        render(part('export-failure'), exportFailure(message));
        if (message) window.scrollTo(0, 0);
      };

      const search = (_event, input) => {
        query = { ...query, text: input.value };
        render(part('export-song-list'), exportSongList(songs, searchSongs(songs, query), checked, notation));
      };

      const toggle = (_event, box) => {
        const songId = box.dataset.item;
        if (box.checked) checked.add(songId);
        else checked.delete(songId);
        part('export-count').textContent = exportCount(checked.size);
        exportButton.disabled = checked.size === 0;
      };

      // Safari opens the share menu only right after a tap: between the tap and
      // sendFile there is only the read and the writing of the file.
      const exportSongs = async () => {
        if (sending || checked.size === 0) return;
        sending = true;
        try {
          let library;
          try {
            library = await readLibrary();
          } catch (failure) {
            if (!STORAGE_FAILURES.has(failure?.name)) throw failure;
            if (shown) showFailure(READ_FAILURE);
            return;
          }
          if (!shown) return; // closed meanwhile: nothing is sent
          showFailure(null); // a message of an earlier Export is gone
          const chosen = sortSongs(library.songs.filter((song) => checked.has(song.id)));
          const now = new Date();
          const sent = await sendFile(songsFileName(now), writeLibraryFile({ songs: chosen, setlists: [] }, now.toISOString()));
          if (shown && sent !== 'closed') close();
        } finally {
          sending = false;
        }
      };

      const stops = [
        delegate(root, 'input', { search }),
        delegate(root, 'change', { toggle }),
        delegate(root, 'click', { cancel: close, export: exportSongs }),
        onKeys(document, { Escape: close }),
      ];
      return () => {
        shown = false;
        stops.forEach((stop) => stop());
      };
    },
  };
}
