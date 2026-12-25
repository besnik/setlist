// The flow of Import file (product spec import-export.md, "Import"; ARCHITECTURE.md,
// "Import and export"), started from the More menu of the Songs and Setlists screens
// (ui/library-actions.js). It only connects the steps — the device (ui/files.js), the
// file (domain/library-file.js), the data (data/library-repository.js) and the words
// (components/import-message.js); it holds no rules of the file or of the matching.
//
// 1. The device's file chooser; closed without a file, nothing happens.
// 2. The chosen file's size is checked before it is read, then what it is
//    (domain/import-kind.js). A song text (M202) leaves here: checked, it is handed to
//    the New song form (ui/song-draft.js), which opens as a new history entry, so
//    Cancel and Back return to this screen; nothing is saved until the form's Save.
//    A Setlist file is checked as such. A file that cannot be imported shows its
//    message and saves nothing.
// 3. The checked file is saved into the library, with the conflict question and the
//    result (ui/library-import.js).
// 4. After Close the screen loads again with the new songs and
//    setlists, the focus on its More button.

import { importKind, songTextError } from '../domain/import-kind.js';
import { fileSizeError, readLibraryFile } from '../domain/library-file.js';
import { chooseFile, readFileText } from './files.js';
import { saveToLibrary } from './library-import.js';
import { askInLibrary, showMessage } from './library-message.js';
import { NEW_SONG_HASH } from './routes.js';
import { handText } from './song-draft.js';
import { t } from './texts.js';
import { fileErrorText, fileWords, songTextErrorText } from './components/import-message.js';

/**
 * Import file: choose, read and check a file; a song text goes to the New song form;
 * a Setlist file: ask about its conflicts, save it, show the result.
 * @param {Element} button the tapped button (the More button, or Import file of the empty songbook)
 * @param {import('./router.js').Navigation} navigation the screen's; it shows the screen again
 */
export async function importFile(button, navigation) {
  const chosen = await chooseFile();
  if (!chosen) return;
  const sizeError = fileSizeError(chosen.size);
  if (sizeError) {
    await showMessage(t('menu.importFile'), [fileErrorText(sizeError)], button);
    return;
  }
  const file = await readFileText(chosen);
  if (file === null) {
    await showMessage(t('menu.importFile'), [t('import.error.notRead')], button);
    return;
  }
  if (importKind(chosen.name, file.text) === 'song-text') {
    const error = songTextError(file);
    if (error) {
      await showMessage(t('menu.importFile'), [songTextErrorText(error)], button);
      return;
    }
    if (!button.isConnected) return; // the screen was left while the file was read
    handText(file.text);
    navigation.open(NEW_SONG_HASH);
    return;
  }
  const read = readLibraryFile(file.text);
  if (!read.ok) {
    await showMessage(t('menu.importFile'), [fileErrorText(read.error)], button);
    return;
  }

  const changed = await saveToLibrary(read.file, { words: fileWords(), ask: (question) => askInLibrary(question, button) });
  // The screen loads again in place (the same address), with the new songs and
  // setlists — unless it is gone already (the More button left the page with it).
  // The new More button gets the focus, as the old one had it.
  if (!changed || !button.isConnected) return;
  await navigation.replace(location.hash);
  /** @type {HTMLElement | null} */ (document.querySelector('[data-action="open-more"]'))?.focus();
}
