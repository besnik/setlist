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
// 3. The import is planned against the stored data (previewImport). Given conflicts,
//    the conflict question shows: Keep both, Replace mine, Skip or Cancel. Cancel
//    (also Escape, a tap outside, Back, the screen hidden) saves nothing.
// 4. The import is saved in one transaction with the choice, matched again against
//    the stored data (saveImport): changes made in another tab meanwhile get the same
//    choice, without a new question. A file without conflicts is saved with Skip, so
//    a conflict that appears only in that moment leaves the user's version as it is.
// 5. The result shows; after Close the screen loads again with the new songs and
//    setlists, the focus on its More button.

import { STORAGE_FAILURES } from '../data/database.js';
import { previewImport, saveImport } from '../data/library-repository.js';
import { importKind, songTextError } from '../domain/import-kind.js';
import { fileSizeError, readLibraryFile } from '../domain/library-file.js';
import { chooseFile, readFileText } from './files.js';
import { html } from './html.js';
import { askInLibrary, showMessage } from './library-message.js';
import { NEW_SONG_HASH } from './routes.js';
import { handText } from './song-draft.js';
import {
  FILE_READ_FAILURE, IMPORT_SAVE_FAILURE, IMPORT_TITLE, conflictQuestion, fileErrorText, importResultMessage, songTextErrorText,
} from './components/import-message.js';

/** The buttons of the conflict question, stacked: the recommended first, the safe one last. */
const CONFLICT_BUTTONS = [
  { label: 'Keep both', value: 'keep-both', variant: /** @type {const} */ ('accent') },
  { label: 'Replace mine', value: 'replace' },
  { label: 'Skip', value: 'skip' },
  { label: 'Cancel', value: 'cancel' },
];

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
    await showMessage(IMPORT_TITLE, [fileErrorText(sizeError)], button);
    return;
  }
  const file = await readFileText(chosen);
  if (file === null) {
    await showMessage(IMPORT_TITLE, [FILE_READ_FAILURE], button);
    return;
  }
  if (importKind(chosen.name, file.text) === 'song-text') {
    const error = songTextError(file);
    if (error) {
      await showMessage(IMPORT_TITLE, [songTextErrorText(error)], button);
      return;
    }
    if (!button.isConnected) return; // the screen was left while the file was read
    handText(file.text);
    navigation.open(NEW_SONG_HASH);
    return;
  }
  const read = readLibraryFile(file.text);
  if (!read.ok) {
    await showMessage(IMPORT_TITLE, [fileErrorText(read.error)], button);
    return;
  }

  let plan;
  try {
    plan = await previewImport(read.file);
    /** @type {import('../domain/import-plan.js').ImportChoice} */
    let choice = 'skip';
    if (plan.conflicts.length > 0) {
      const answer = await askAboutConflicts(plan, button);
      if (answer !== 'keep-both' && answer !== 'replace' && answer !== 'skip') return; // Cancel
      choice = answer;
    }
    plan = await saveImport(read.file, choice);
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

/**
 * The conflict question; resolves with the choice, 'cancel', or null when the screen
 * is gone. Every name in it is shown as plain text.
 * @param {import('../domain/import-plan.js').ImportPlan} plan
 * @param {Element} button
 * @returns {Promise<string | null>}
 */
function askAboutConflicts(plan, button) {
  const { title, summary, label, lines, more } = conflictQuestion(plan);
  const content = html`<p>${summary}</p>
<p class="conflict-list__label">${label}</p>
<ul class="conflict-list">${lines.map((line) => html`<li>${line}</li>`)}${more && html`<li>${more}</li>`}</ul>`;
  return askInLibrary({ title, content, buttons: CONFLICT_BUTTONS, stacked: true }, button);
}
