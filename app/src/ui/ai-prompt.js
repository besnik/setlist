// The AI prompt window's part of the New song form screen (product spec songs.md,
// "Bringing songs in (M11)": AI prompt): the link in the paste area opens the window
// (components/ai-prompt-dialog.js); Copy to clipboard writes the prompt with
// navigator.clipboard.writeText inside the tap's handler, so the browser sees the
// tap. After a copy the button reads "Copied" and a screen reader hears it, for
// 2 seconds; after a failed one the status shows the failure message and the whole
// prompt is selected, to copy by hand. Close, Escape, a tap outside and Back (the
// router closes open dialogs) close the window; the focus returns to the link
// (ui/dialogs.js). Started by ui/song-start.js with the start block.

import { AI_PROMPT } from '../domain/ai-prompt.js';
import { AI_PROMPT_IDS, ANNOUNCE_CLASS, COPIED_CLASS, COPY_STATUS } from './components/ai-prompt-dialog.js';
import { openDialog } from './dialogs.js';
import { log } from './log.js';

/** How long Copy to clipboard reads "Copied", in milliseconds. */
export const COPIED_TIME = 2000;

/**
 * The actions of the AI prompt for the start block's delegated clicks.
 * @param {HTMLElement} root the screen's root, which holds the window
 * @returns {{ actions: Record<string, import('./events.js').Action>, stop: () => void }}
 */
export function aiPromptActions(root) {
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let copiedTimer;

  const part = (id) => /** @type {HTMLElement | null} */ (root.querySelector(`#${id}`));

  // Shows the result of a copy: 'copied', 'failed', or '' for none.
  function show(result) {
    clearTimeout(copiedTimer);
    const status = part(AI_PROMPT_IDS.status);
    const copy = root.querySelector(`#${AI_PROMPT_IDS.dialog} [data-action="copy-ai-prompt"]`);
    if (!status || !copy) return;
    copy.classList.toggle(COPIED_CLASS, result === 'copied');
    status.classList.toggle(ANNOUNCE_CLASS, result === 'copied');
    status.textContent = result ? COPY_STATUS[result] : '';
    if (result === 'copied') copiedTimer = setTimeout(() => show(''), COPIED_TIME);
  }

  function open(_event, button) {
    const promptWindow = part(AI_PROMPT_IDS.dialog);
    if (!(promptWindow instanceof HTMLDialogElement) || promptWindow.open) return;
    show('');
    openDialog(promptWindow, button).then(() => show(''));
  }

  async function copy() {
    const prompt = /** @type {HTMLTextAreaElement | null} */ (part(AI_PROMPT_IDS.prompt));
    if (!prompt) return;
    if (await writeClipboard(AI_PROMPT)) {
      show('copied');
      return;
    }
    show('failed');
    prompt.focus();
    prompt.select();
  }

  return {
    actions: { 'open-ai-prompt': open, 'copy-ai-prompt': copy },
    stop: () => clearTimeout(copiedTimer),
  };
}

/**
 * Writes the text to the clipboard; false when the browser does not (the API missing,
 * a refused permission, any error). Called in a tap's handler before anything is awaited.
 * @param {string} text
 * @returns {Promise<boolean>}
 */
async function writeClipboard(text) {
  if (typeof navigator.clipboard?.writeText !== 'function') return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    // Expected: the browser refused; the status says so. Anything else is logged too.
    if (error?.name !== 'NotAllowedError') log.warn('Could not write the clipboard', error);
    return false;
  }
}
