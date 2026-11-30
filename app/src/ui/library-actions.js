// The flows of import and export (product spec import-export.md; ARCHITECTURE.md,
// "Import and export"): what the More menu of the Songs and Setlists screens does,
// step by step. Like ui/tabs.js, both screens register the same actions. The flows
// only connect the steps — the data (data/library-repository.js), the file
// (domain/library-file.js, domain/export-file-names.js) and the device (ui/files.js);
// they hold no rules of the file. Their messages show in a dialog rendered into the
// place next to the menu (components/menu.js).
//
// Import file…: the device's file chooser; the chosen file's size is checked before it
// is read, then its text (domain/library-file.js). A file that cannot be imported shows
// its message and saves nothing. A good file is saved in one transaction
// (saveImport), which matches it again against the stored data. Until the conflict
// question exists (M8, T-079) the conflicts are skipped: only the file's new songs and
// setlists are added, and the conflicts are counted as skipped. The result shows last;
// after Close the screen loads again with the new songs and setlists, the focus on its
// More button.
//
// Back up all: reads every song and setlist (damaged ones are left out), writes the
// file — also when it is empty — and sends it out. Storage that cannot be read writes
// nothing and shows a message.

import { STORAGE_FAILURES } from '../data/database.js';
import { readLibrary, saveImport } from '../data/library-repository.js';
import { fileSizeError, readLibraryFile, writeLibraryFile } from '../domain/library-file.js';
import { backupFileName } from '../domain/export-file-names.js';
import { sortSetlists } from '../domain/setlists.js';
import { sortSongs } from '../domain/songs.js';
import { openDialog } from './dialogs.js';
import { chooseFile, readFileText, sendFile } from './files.js';
import { html, render } from './html.js';
import { openMenu } from './menu.js';
import { dialog } from './components/dialog.js';
import {
  FILE_READ_FAILURE, IMPORT_SAVE_FAILURE, IMPORT_TITLE, fileErrorText, importResultMessage,
} from './components/import-message.js';
import { LIBRARY_MESSAGE_ID, MORE_MENU_ID } from './components/menu.js';

/** The message when the songs cannot be read for an export. */
export const READ_FAILURE = "Could not read your songs. The device's storage is not available.";

const MESSAGE_DIALOG_ID = 'library-message-dialog';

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
      else if (choice === 'backup') await backUpAll(button);
    },
  };
}

/**
 * Import file…: choose, read and check a file, save it, show the result.
 * @param {Element} button the More button
 * @param {import('./router.js').Navigation} navigation
 */
async function importFile(button, navigation) {
  const chosen = await chooseFile();
  if (!chosen) return;
  const sizeError = fileSizeError(chosen.size);
  if (sizeError) {
    await showMessage(IMPORT_TITLE, [fileErrorText(sizeError)], button);
    return;
  }
  const text = await readFileText(chosen);
  if (text === null) {
    await showMessage(IMPORT_TITLE, [FILE_READ_FAILURE], button);
    return;
  }
  const read = readLibraryFile(text);
  if (!read.ok) {
    await showMessage(IMPORT_TITLE, [fileErrorText(read.error)], button);
    return;
  }
  let plan;
  try {
    plan = await saveImport(read.file, 'skip');
  } catch (failure) {
    if (!STORAGE_FAILURES.has(failure?.name)) throw failure;
    await showMessage(IMPORT_TITLE, [IMPORT_SAVE_FAILURE], button);
    return;
  }
  const { title, lines } = importResultMessage(plan.result);
  await showMessage(title, lines, button);
  // The screen loads again in place (the same address), with the new songs and
  // setlists — unless it is gone already (the More button left the page with it).
  // The new More button gets the focus, as the old one had it.
  const changed = plan.writes.songs.length + plan.writes.setlists.length > 0;
  if (!changed || !button.isConnected) return;
  await navigation.replace(location.hash);
  /** @type {HTMLElement | null} */ (document.querySelector('[data-action="open-more"]'))?.focus();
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

/**
 * Shows a message with one button, Close, and waits until it is closed. Nothing
 * shows when the screen with the menu is gone meanwhile.
 * @param {string} title
 * @param {string[]} lines one paragraph each
 * @param {Element} opener gets the focus back
 */
async function showMessage(title, lines, opener) {
  const place = document.getElementById(LIBRARY_MESSAGE_ID);
  if (!place) return;
  const content = html`${lines.map((line) => html`<p>${line}</p>`)}`;
  render(place, dialog({ id: MESSAGE_DIALOG_ID, title, content, buttons: [{ label: 'Close', value: 'close' }] }));
  await openDialog(/** @type {HTMLDialogElement} */ (document.getElementById(MESSAGE_DIALOG_ID)), opener);
}
