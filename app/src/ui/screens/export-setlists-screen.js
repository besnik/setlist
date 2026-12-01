// Export setlists (product spec import-export.md, "Export setlists"): loads the
// setlists and the songs and lets the user check the setlists to export, in the order
// of the Setlists screen, each with the number of its songs that exist; none is
// checked when it opens. Checking and unchecking only change the screen's state (the
// browser toggles the box): only the count and the Export button (disabled while
// nothing is checked) change.
// Export reads the data again (data/library-repository.js, never the sample songs in
// place of the user's), so a checked setlist deleted in another tab meanwhile is left
// out; writes one file with the checked setlists in the order of the Setlists screen
// and their songs once each in the order of the Songs screen (domain/setlists.js,
// setlistsExport), and sends it out (ui/files.js). After the file is shared or
// downloaded the screen closes; when the share menu was closed without a choice it
// stays as it was. Storage that cannot be read writes nothing and shows the message at
// the top.
// Cancel and Escape close the screen: back in the history when it was opened from the
// Setlists screen, else the Setlists screen in place of this address, so the screen
// never stays in the history. The browser's Back needs no code. A close while the data
// are read sends nothing.
// It works like Export songs but shares no code with it: the two screens may change
// apart.

import { STORAGE_FAILURES } from '../../data/database.js';
import { readLibrary } from '../../data/library-repository.js';
import { listSetlists } from '../../data/setlist-repository.js';
import { listSongs } from '../../data/song-repository.js';
import { setlistsFileName } from '../../domain/export-file-names.js';
import { writeLibraryFile } from '../../domain/library-file.js';
import { setlistSongs, setlistsExport, sortSetlists } from '../../domain/setlists.js';
import { sortSongs } from '../../domain/songs.js';
import { delegate, onKeys } from '../events.js';
import { sendFile } from '../files.js';
import { render } from '../html.js';
import { READ_FAILURE } from '../library-message.js';
import { SETLISTS_HASH } from '../routes.js';
import { exportSetlistsCount, exportSetlistsFailure, exportSetlistsView } from '../views/export-setlists-view.js';

/** @typedef {import('../views/export-setlists-view.js').ExportSetlistRow} ExportSetlistRow */

/** @returns {import('../router.js').Screen} */
export function createExportSetlistsScreen() {
  return {
    async load() {
      const [{ setlists }, { songs }] = await Promise.all([listSetlists(), listSongs()]);
      // Counts come from the songs that exist, never from songIds.length (an id may name a deleted song).
      return sortSetlists(setlists).map((setlist) => ({ setlist, songCount: setlistSongs(setlist, songs).length }));
    },

    show(root, /** @type {ExportSetlistRow[]} */ rows, navigation) {
      const checked = new Set();
      let shown = true;
      let sending = false; // an Export is being read and sent; another Export meanwhile is ignored

      render(root, exportSetlistsView({ rows, checked }));
      window.scrollTo(0, 0);

      const close = navigation.from === 'setlists' ? navigation.back : () => navigation.replace(SETLISTS_HASH);
      const part = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
      const exportButton = /** @type {HTMLButtonElement} */ (root.querySelector('[data-action="export"]'));

      // The message at the top; seen, the focus stays where it is.
      const showFailure = (/** @type {string | null} */ message) => {
        render(part('export-setlists-failure'), exportSetlistsFailure(message));
        if (message) window.scrollTo(0, 0);
      };

      const toggle = (_event, box) => {
        const setlistId = box.dataset.item;
        if (box.checked) checked.add(setlistId);
        else checked.delete(setlistId);
        part('export-setlists-count').textContent = exportSetlistsCount(checked.size);
        exportButton.disabled = checked.size === 0;
      };

      // Safari opens the share menu only right after a tap: between the tap and
      // sendFile there is only the read and the writing of the file.
      const exportSetlists = async () => {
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
          const chosen = sortSetlists(library.setlists).filter((setlist) => checked.has(setlist.id));
          const now = new Date();
          const text = writeLibraryFile(setlistsExport(chosen, sortSongs(library.songs)), now.toISOString());
          const sent = await sendFile(setlistsFileName(now), text);
          if (shown && sent !== 'closed') close();
        } finally {
          sending = false;
        }
      };

      const stops = [
        delegate(root, 'change', { toggle }),
        delegate(root, 'click', { cancel: close, export: exportSetlists }),
        onKeys(document, { Escape: close }),
      ];
      return () => {
        shown = false;
        stops.forEach((stop) => stop());
      };
    },
  };
}
