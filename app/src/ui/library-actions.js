// The flows of import and export (product spec import-export.md; ARCHITECTURE.md,
// "Import and export"): what the More menu of the Songs and Setlists screens does,
// step by step. Like ui/tabs.js, both screens register the same actions. The flows
// only connect the steps — the data (data/library-repository.js), the file
// (domain/library-file.js, domain/export-file-names.js) and the device (ui/files.js);
// they hold no rules of the file. Their messages show in a dialog rendered into the
// place next to the menu (components/menu.js).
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
import { openDialog } from './dialogs.js';
import { sendFile } from './files.js';
import { html, render } from './html.js';
import { openMenu } from './menu.js';
import { dialog } from './components/dialog.js';
import { LIBRARY_MESSAGE_ID, MORE_MENU_ID } from './components/menu.js';

/** The message when the songs cannot be read for an export. */
export const READ_FAILURE = "Could not read your songs. The device's storage is not available.";

const MESSAGE_DIALOG_ID = 'library-message-dialog';

/**
 * The delegated click action of the More button, for the screen's `delegate(root, 'click', …)`.
 * @returns {Record<string, import('./events.js').Action>}
 */
export function moreMenuActions() {
  return {
    'open-more': async (_event, button) => {
      const menu = /** @type {HTMLDialogElement} */ (document.getElementById(MORE_MENU_ID));
      const choice = await openMenu(menu, /** @type {HTMLElement} */ (button));
      if (choice === 'backup') await backUpAll(button);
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
    await showMessage('Back up all', READ_FAILURE, button);
    return;
  }
  const now = new Date();
  const text = writeLibraryFile({ songs: sortSongs(library.songs), setlists: sortSetlists(library.setlists) }, now.toISOString());
  await sendFile(backupFileName(now), text);
}

/**
 * Shows a message with one button, Close, and waits until it is closed. Nothing
 * shows when the screen with the menu is gone meanwhile.
 * @param {string} title
 * @param {string} text
 * @param {Element} opener gets the focus back
 */
async function showMessage(title, text, opener) {
  const place = document.getElementById(LIBRARY_MESSAGE_ID);
  if (!place) return;
  render(place, dialog({ id: MESSAGE_DIALOG_ID, title, content: html`<p>${text}</p>`, buttons: [{ label: 'Close', value: 'close' }] }));
  await openDialog(/** @type {HTMLDialogElement} */ (document.getElementById(MESSAGE_DIALOG_ID)), opener);
}
