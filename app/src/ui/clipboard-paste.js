// Paste from clipboard of the New song form's start block (product spec songs.md,
// "Bringing songs in (M11)": Paste from clipboard, Paste again, Replace the text?).
// Paste again is the same action. Started by ui/song-start.js with the start block.
//
// The clipboard is read only inside the tap's handler: readClipboard (ui/clipboard.js)
// is called before anything else is awaited, so the browser sees the tap (iPhone shows
// its Paste bubble). With text in the form the question Replace the text? comes first,
// and the read then happens in the handler of the tap on Replace. A text read goes to
// the start block, which pastes it as the whole text; the focus then moves to Title.
// An empty clipboard or a refused read changes nothing but the status.

import { CLIPBOARD_STATUS, START_BLOCK_IDS, showsPasteArea } from './components/start-block.js';
import { FIELD_IDS } from './views/song-form-view.js';
import { readClipboard } from './clipboard.js';
import { openDialog } from './dialogs.js';

/**
 * @typedef {object} PasteTarget what the start block does with a read
 * @property {() => boolean} stopped whether the start block has stopped (the screen left)
 * @property {(text: string) => void} paste pastes a text read as the whole text
 * @property {(status: string) => void} notRead shows the status of an empty or refused read
 */

/**
 * The action of Paste from clipboard and Paste again, for the start block's delegated
 * clicks. A tap while an earlier one waits for the question or the clipboard does nothing.
 * @param {HTMLElement} root the screen's root, which holds the form and the question
 * @param {PasteTarget} target
 * @returns {import('./events.js').Action}
 */
export function clipboardPasteAction(root, { stopped, paste, notRead }) {
  let reading = false; // waits for the question or the clipboard

  const part = (id) => /** @type {HTMLElement} */ (root.querySelector(`#${id}`));

  return async (_event, button) => {
    if (reading) return;
    reading = true;
    try {
      if (!showsPasteArea(/** @type {HTMLTextAreaElement} */ (part(FIELD_IDS.text)).value)) {
        const question = /** @type {HTMLDialogElement} */ (part(START_BLOCK_IDS.replace));
        if ((await openDialog(question, button)) !== 'replace' || stopped()) return;
      }
      const read = await readClipboard();
      if (stopped()) return;
      if (read === null || showsPasteArea(read)) {
        notRead(read === null ? CLIPBOARD_STATUS.failed() : CLIPBOARD_STATUS.empty());
        return;
      }
      paste(read);
      part(FIELD_IDS.title).focus();
    } finally {
      reading = false;
    }
  };
}
