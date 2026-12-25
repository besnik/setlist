// The AI prompt window of the New song form (product spec songs.md, "Bringing songs in
// (M11)": AI prompt; UX "Start block of the New song form", AI prompt window): the
// dialog component with the instruction, the prompt (domain/ai-prompt.js) in a
// read-only text area, the status under it, and the buttons Close (the safe choice,
// with the focus on open) and Copy to clipboard (an action: the window stays open).
//
// Copy to clipboard holds both of its texts in one place, so "Copied" takes the
// place of "Copy to clipboard" without changing the button's width; the screen
// switches them with a class. The status says "Copied" to a screen reader only
// (visually hidden) and shows the copy failure message. Pure: the screen's part is
// in ui/ai-prompt.js.

import { AI_PROMPT } from '../../domain/ai-prompt.js';
import { html } from '../html.js';
import { dialog } from './dialog.js';
import { t } from '../texts.js';

/** The ids of the window and of the parts the screen changes. */
export const AI_PROMPT_IDS = Object.freeze({
  dialog: 'ai-prompt-dialog',
  prompt: 'ai-prompt-text',
  status: 'ai-prompt-status',
});

/** The texts of the status after Copy to clipboard. */
export const COPY_STATUS = Object.freeze({
  copied: 'Copied',
  failed: 'Could not copy. Select the prompt and copy it by hand.',
});

/** The class of Copy to clipboard while it reads "Copied". */
export const COPIED_CLASS = 'ai-prompt__copy--copied';

/** The class of the status while it holds "Copied" (heard, not shown). */
export const ANNOUNCE_CLASS = 'ai-prompt__status--announce';

/**
 * The link-styled button of the paste area that opens the window.
 */
export function aiPromptButton() {
  return html`<button class="start-block__link start-block__ai-prompt" type="button" data-action="open-ai-prompt" aria-haspopup="dialog" aria-controls="${AI_PROMPT_IDS.dialog}">No ChordPro yet? Use the AI prompt</button>`;
}

/**
 * The window. The HTML parser drops one line break right after <textarea>, so one is
 * written there.
 */
export function aiPromptDialog() {
  return dialog({
    id: AI_PROMPT_IDS.dialog,
    title: 'AI prompt',
    content: html`
      <p>Copy this prompt into an AI chat together with a photo, a PDF or the text of a song. Then copy the AI's answer and tap Paste from clipboard.</p>
      <textarea class="ai-prompt__text" id="${AI_PROMPT_IDS.prompt}" rows="10" readonly aria-label="Prompt"
        autocapitalize="off" autocorrect="off" spellcheck="false">
${AI_PROMPT}</textarea>
      <p class="ai-prompt__status" id="${AI_PROMPT_IDS.status}" role="status" aria-live="polite"></p>`,
    buttons: [
      { label: t('common.close'), value: 'close' },
      {
        label: html`<span class="ai-prompt__copy-label">Copy to clipboard</span><span class="ai-prompt__copied-label">Copied</span>`,
        action: 'copy-ai-prompt',
        variant: 'accent',
        className: 'ai-prompt__copy',
      },
    ],
  });
}
