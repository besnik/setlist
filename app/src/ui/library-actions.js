// The flows of import and export (product spec import-export.md; ARCHITECTURE.md,
// "Import and export"): what the More menu of the Songs and Setlists screens does,
// step by step. Like ui/tabs.js, both screens register the same actions. The flows
// only connect the steps — the data (data/library-repository.js), the file
// (domain/library-file.js, domain/export-file-names.js) and the device (ui/files.js);
// they hold no rules of the file. Their messages show in a dialog rendered into the
// place next to the menu (ui/library-message.js).
//
// Import file…: the flow is in ui/import-flow.js.
//
// Export songs…: opens the Export songs screen (ui/screens/export-songs-screen.js),
// which chooses the songs and sends the file out.
//
// Back up all: reads every song and setlist (damaged ones are left out), writes the
// file — also when it is empty — and sends it out. Storage that cannot be read writes
// nothing and shows a message.

import { STORAGE_FAILURES } from '../data/database.js';
import { readLibrary } from '../data/library-repository.js';
import { writeLibraryFile } from '../domain/library-file.js';
import { backupFileName } from '../domain/export-file-names.js';
import { sortSetlists } from '../domain/setlists.js';
import { sortSongs } from '../domain/songs.js';
import { sendFile } from './files.js';
import { importFile } from './import-flow.js';
import { showMessage } from './library-message.js';
import { openMenu } from './menu.js';
import { MORE_MENU_ID } from './components/menu.js';
import { EXPORT_SONGS_HASH } from './routes.js';

/** The message when the songs cannot be read for an export. */
export const READ_FAILURE = "Could not read your songs. The device's storage is not available.";

/**
 * The delegated click action of the More button, for the screen's `delegate(root, 'click', …)`.
 * @param {import('./router.js').Navigation} navigation the screen's; an import shows
 *   the screen again through it
 * @returns {Record<string, import('./events.js').Action>}
 */
export function moreMenuActions(navigation) {
  return {
    'open-more': async (_event, button) => {
      const menu = /** @type {HTMLDialogElement} */ (document.getElementById(MORE_MENU_ID));
      const choice = await openMenu(menu, /** @type {HTMLElement} */ (button));
      if (choice === 'import-file') await importFile(button, navigation);
      else if (choice === 'export-songs') navigation.open(EXPORT_SONGS_HASH);
      else if (choice === 'backup') await backUpAll(button);
    },
  };
}

/** Back up all: every song and setlist into one file, sent out. */
async function backUpAll(button) {
  let library;
  try {
    library = await readLibrary();
  } catch (failure) {
    if (!STORAGE_FAILURES.has(failure?.name)) throw failure;
    await showMessage('Back up all', [READ_FAILURE], button);
    return;
  }
  const now = new Date();
  const text = writeLibraryFile({ songs: sortSongs(library.songs), setlists: sortSetlists(library.setlists) }, now.toISOString());
  await sendFile(backupFileName(now), text);
}
