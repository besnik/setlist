// The AI prompt window's part of the New song form screen (product spec songs.md,
// "Bringing songs in (M11)": AI prompt): the link in the paste area opens the window
// (components/ai-prompt-dialog.js); Copy to clipboard writes the prompt with
// writeClipboard (ui/clipboard.js) inside the tap's handler, so the browser sees the
// tap. After a copy the button reads "Copied" and a screen reader hears it, for
// 2 seconds; after a failed one the status shows the failure message and the whole
// prompt is selected, to copy by hand. Close, Escape, a tap outside and Back (the
// router closes open dialogs) close the window; the focus returns to the link
// (ui/dialogs.js). Started by ui/song-start.js with the start block.

import { AI_PROMPT } from '../domain/ai-prompt.js';
import { AI_PROMPT_IDS, ANNOUNCE_CLASS, COPIED_CLASS, COPY_STATUS } from './components/ai-prompt-dialog.js';
import { COPIED_TIME, writeClipboard } from './clipboard.js';
import { openDialog } from './dialogs.js';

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
    status.textContent = result ? COPY_STATUS[result]() : '';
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
