// The flows of import and export (product spec import-export.md; ARCHITECTURE.md,
// "Import and export"): what the items of the More menus do, step by step. Each
// screen with a More button registers the actions for its items: the Songs,
// Setlists and Band screens the same ones (like ui/tabs.js; each menu shows only its own
// items), the Setlist screen and the Song view their own. The flows only connect
// the steps — the data (data/library-repository.js), the file (domain/library-file.js,
// domain/export-file-names.js) and the device (ui/files.js); they hold no rules of
// the file. Their messages show in a dialog rendered into the place next to the menu
// (ui/library-message.js).
//
// Import file: the flow is in ui/import-flow.js.
//
// Export songs: opens the Export songs screen (ui/screens/export-songs-screen.js),
// which chooses the songs and sends the file out. Export setlists: opens the Export
// setlists screen (ui/screens/export-setlists-screen.js), the same for setlists.
//
// Settings: opens the Settings screen (ui/screens/settings-screen.js). About Setlist:
// opens the About screen (ui/screens/about-screen.js).
//
// Start live room: opens the Start a room screen with the setlist (ui/start-room.js).
//
// Print song: opens the system's print dialog; the print layout is styles/print.css.
//
// Back up everything, Export setlist, Export song: read the stored data when the item
// is chosen (damaged records are left out), write the file — the backup also when it is
// empty — and send it out. Once the backup was shared or downloaded (not when the share
// menu was closed without a choice), its time is saved for the backup reminder
// (import-export.md, "Backup reminder"; setBackedUp). Storage that cannot be read
// writes nothing and shows a message. A setlist or a song deleted in another tab meanwhile writes nothing; the
// screen then goes where it goes for an unknown one (the Setlists or the Songs screen).

import { STORAGE_FAILURES } from '../data/database.js';
import { readLibrary } from '../data/library-repository.js';
import { setBackedUp } from '../data/settings-repository.js';
import { writeLibraryFile } from '../domain/library-file.js';
import { backupFileName, setlistFileName, songFileName } from '../domain/export-file-names.js';
import { setlistExport, sortSetlists } from '../domain/setlists.js';
import { sortSongs } from '../domain/songs.js';
import { sendFile } from './files.js';
import { importFile } from './import-flow.js';
import { showMessage } from './library-message.js';
import { openMenu } from './menu.js';
import { MORE_MENU_ID } from './components/menu.js';
import { openStartRoom } from './start-room.js';
import { ABOUT_HASH, EXPORT_SETLISTS_HASH, EXPORT_SONGS_HASH, SETLISTS_HASH, SETTINGS_HASH } from './routes.js';
import { t } from './texts.js';

/** @typedef {(button: HTMLElement) => Promise<unknown> | void} ItemAction what a menu item does; `button` is the More button */

/**
 * The delegated click action of the More button of the Songs, Setlists and Band screens,
 * for the screen's `delegate(root, 'click', …)`.
 * @param {import('./router.js').Navigation} navigation the screen's; an import shows
 *   the screen again through it
 * @param {{ onBackedUp?: () => void }} [options] onBackedUp: called after Back up
 *   everything sent the file out (the Songs screen hides its backup reminder)
 * @returns {Record<string, import('./events.js').Action>}
 */
export function moreMenuActions(navigation, { onBackedUp = () => {} } = {}) {
  return moreButtonAction({
    'import-file': (button) => importFile(button, navigation),
    'export-songs': () => navigation.open(EXPORT_SONGS_HASH),
    'export-setlists': () => navigation.open(EXPORT_SETLISTS_HASH),
    'back-up': async (button) => {
      if (await backUpEverything(button)) onBackedUp();
    },
    settings: () => navigation.open(SETTINGS_HASH),
    about: () => navigation.open(ABOUT_HASH),
  });
}

/**
 * The delegated click action of the More button of the Setlist screen.
 * @param {string} setlistId the shown setlist's
 * @param {import('./router.js').Navigation} navigation the screen's
 * @returns {Record<string, import('./events.js').Action>}
 */
export function setlistMenuActions(setlistId, navigation) {
  return moreButtonAction({
    'start-live-room': (button) => openStartRoom(button, navigation, setlistId),
    'export-setlist': async (button) => {
      if ((await exportSetlist(setlistId, button)) === 'gone') navigation.replace(SETLISTS_HASH);
    },
  });
}

/**
 * The delegated click action of the More button of the Song view.
 * @param {string} songId the shown song's
 * @param {import('./router.js').Navigation} navigation the screen's
 * @param {() => unknown} fullScreen turns the screen's full screen on (ui/full-screen.js, enter)
 * @returns {Record<string, import('./events.js').Action>}
 */
export function songMenuActions(songId, navigation, fullScreen) {
  return moreButtonAction({
    'export-song': async (button) => {
      if ((await exportSong(songId, button)) === 'gone') navigation.home();
    },
    // Print song (songs.md, Print a song): the system's print dialog, once the menu has
    // closed; what the paper holds is styles/print.css, so Ctrl+P prints the same.
    'print-song': () => window.print(),
    // Full screen (songs.md, Song view, Full screen; T-157): once the menu has closed
    // (its focus back on More), the focus goes to the corner toggle.
    'full-screen': () => fullScreen(),
  });
}

/**
 * Opens the screen's More menu (components/menu.js, MORE_MENU_ID) and starts the
 * chosen item.
 * @param {Record<string, ItemAction>} items by the items' values
 * @returns {Record<string, import('./events.js').Action>}
 */
function moreButtonAction(items) {
  return {
    'open-more': async (_event, button) => {
      const menu = /** @type {HTMLDialogElement} */ (document.getElementById(MORE_MENU_ID));
      const choice = await openMenu(menu, /** @type {HTMLElement} */ (button));
      if (choice !== null && Object.hasOwn(items, choice)) await items[choice](/** @type {HTMLElement} */ (button));
    },
  };
}

/**
 * Back up everything: every song and setlist into one file, sent out; once it was
 * shared or downloaded, the time of the backup is saved. Also the Back up button of
 * the backup reminder (Songs screen).
 * @param {HTMLElement} button the tapped button; it gets the focus back after a message
 * @returns {Promise<boolean>} whether the file was sent out
 */
export async function backUpEverything(button) {
  const library = await readForExport(t('menu.backUp'), button);
  if (!library) return false;
  const now = new Date();
  const text = writeLibraryFile({ songs: sortSongs(library.songs), setlists: sortSetlists(library.setlists) }, now.toISOString());
  if ((await sendFile(backupFileName(now), text)) === 'closed') return false;
  await setBackedUp();
  return true;
}

/**
 * Export setlist: the setlist and its songs into one file, sent out.
 * @returns {Promise<'gone' | void>} gone: the setlist was deleted meanwhile (nothing
 *   was written) and the screen still shows
 */
async function exportSetlist(setlistId, button) {
  const library = await readForExport(t('menu.exportSetlist'), button);
  if (!library) return;
  const setlist = library.setlists.find(({ id }) => id === setlistId);
  // Deleted meanwhile: 'gone' only while the screen still shows (its More button is in the page).
  if (!setlist) return button.isConnected ? 'gone' : undefined;
  const text = writeLibraryFile(setlistExport(setlist, library.songs), new Date().toISOString());
  await sendFile(setlistFileName(setlist.name), text);
}

/**
 * Export song: the song into one file, sent out.
 * @returns {Promise<'gone' | void>} gone: the song was deleted meanwhile (nothing was
 *   written) and the screen still shows
 */
async function exportSong(songId, button) {
  const library = await readForExport(t('menu.exportSong'), button);
  if (!library) return;
  const song = library.songs.find(({ id }) => id === songId);
  // Deleted meanwhile: 'gone' only while the screen still shows (its More button is in the page).
  if (!song) return button.isConnected ? 'gone' : undefined;
  const text = writeLibraryFile({ songs: [song], setlists: [] }, new Date().toISOString());
  await sendFile(songFileName(song.title), text);
}

/**
 * Reads the songbook for an export; when the storage cannot be read, shows the read
 * failure (titled by the item) and resolves null.
 * @param {string} title the item's name
 * @param {HTMLElement} button gets the focus back after the message
 */
async function readForExport(title, button) {
  try {
    return await readLibrary();
  } catch (failure) {
    if (!STORAGE_FAILURES.has(failure?.name)) throw failure;
    await showMessage(title, [t('export.readFailed')], button);
    return null;
  }
}
