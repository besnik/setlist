// The start block of the New song form (product spec songs.md, "Bringing songs in
// (M11)": Start block, Autofill, Undo paste; UX "Start block of the New song form"):
// two states by the Text field. While it is empty, the paste area — the heading
// "Paste a song", its text, Paste from clipboard, the status, and below the area the
// line "or fill in the song by hand", and the link to the AI prompt window under the
// status; once it has text, the result line — the status and one link: Undo paste
// right after a paste that ran autofill, else Paste again. The block holds its two
// dialogs: the question Replace the text? and the AI prompt window.
//
// The status is one element with aria-live="polite", kept in the page through both
// states, so a screen reader hears its first message too: the screen changes only its
// text and redraws the parts around it (startBlockParts). Pure: state in, HTML out;
// the screen's part is in ui/song-start.js.

import { html } from '../html.js';
import { aiPromptButton, aiPromptDialog } from './ai-prompt-dialog.js';
import { dialog } from './dialog.js';
import { t } from '../texts.js';

/**
 * @typedef {object} StartBlockState
 * @property {string} text the Text field's value
 * @property {string} status the status line's text ('' for none)
 * @property {boolean} undo whether Undo paste is offered
 */

/** The ids of the block, its status and the parts redrawn around the status. */
export const START_BLOCK_IDS = Object.freeze({
  block: 'start-block',
  status: 'start-block-status',
  head: 'start-block-head',
  tail: 'start-block-tail',
  foot: 'start-block-foot',
  replace: 'replace-text-dialog',
});

/** The status after a text typed by hand into the empty Text field. */
export const typedStatus = () => t('startBlock.typed');

/** The statuses of Paste from clipboard when nothing is pasted (calm, not errors). */
export const CLIPBOARD_STATUS = Object.freeze({
  empty: () => t('startBlock.clipboardEmpty'),
  failed: () => t('startBlock.clipboardFailed', { field: t('songForm.text') }),
});

// The labels of the fields autofill fills (domain/song-autofill.js), as in the form.
const LABELS = Object.freeze({
  title: () => t('songForm.title'),
  artist: () => t('songForm.artist'),
  key: () => t('songForm.key'),
  format: () => t('songForm.format'),
  notation: () => t('songForm.notation'),
  source: () => t('songForm.source'),
});

/**
 * The status after a paste that ran autofill, or after a song text from Import file
 * (M202): the fields that changed, in the form's order.
 * @param {readonly import('../../domain/song-autofill.js').AutofillField[]} changed
 * @param {'paste' | 'file'} [from] where the text came from
 * @returns {string}
 */
export function autofillStatus(changed, from = 'paste') {
  if (changed.length === 0) return from === 'file' ? t('startBlock.fromFileNothing') : t('startBlock.pastedNothing');
  const fields = changed.map((field) => LABELS[field]()).join(', ');
  return from === 'file' ? t('startBlock.fromFile', { fields }) : t('startBlock.pasted', { fields });
}

/**
 * Whether the block shows the paste area: the text is empty or only spaces and line breaks.
 * @param {string} text
 */
export function showsPasteArea(text) {
  return text.trim() === '';
}

/**
 * The whole block.
 * @param {StartBlockState} state
 */
export function startBlock(state) {
  const parts = startBlockParts(state);
  return html`
    <div class="${blockClass(state)}" id="${START_BLOCK_IDS.block}">
      <div class="start-block__box">
        <div class="start-block__part" id="${START_BLOCK_IDS.head}">${parts.head}</div>
        <p class="start-block__status" id="${START_BLOCK_IDS.status}" role="status" aria-live="polite">${state.status}</p>
        <div class="start-block__part" id="${START_BLOCK_IDS.tail}">${parts.tail}</div>
      </div>
      <div class="start-block__part" id="${START_BLOCK_IDS.foot}">${parts.foot}</div>
      ${replaceDialog()}
      ${aiPromptDialog()}
    </div>
  `;
}

/**
 * The class of the block element for its state.
 * @param {Pick<StartBlockState, 'text'>} state
 */
export function blockClass({ text }) {
  return `start-block start-block--${showsPasteArea(text) ? 'paste' : 'result'}`;
}

/**
 * Which parts the block shows for its state: the screen redraws them only when this changes.
 * @param {Pick<StartBlockState, 'text' | 'undo'>} state
 * @returns {'paste' | 'undo' | 'again'}
 */
export function partsKey({ text, undo }) {
  return showsPasteArea(text) ? 'paste' : undo ? 'undo' : 'again';
}

/**
 * The question before Paste again replaces the Text (the dialog component; Cancel,
 * the safe choice, first with the focus).
 */
function replaceDialog() {
  return dialog({
    id: START_BLOCK_IDS.replace,
    title: t('startBlock.replace.question'),
    content: html`<p>${t('startBlock.replace.text')}</p>`,
    buttons: [
      { label: t('common.cancel'), value: 'cancel' },
      { label: t('startBlock.replace'), value: 'replace', variant: 'danger' },
    ],
  });
}

/**
 * The parts around the status, so the screen can redraw them and keep the status element.
 * @param {StartBlockState} state
 */
export function startBlockParts({ text, undo }) {
  if (showsPasteArea(text)) {
    return {
      head: html`
        <h2 class="start-block__heading">${t('startBlock.title')}</h2>
        <p class="start-block__text">${t('startBlock.text')}</p>
        <button class="pill-button pill-button--accent start-block__paste" type="button" data-action="paste-clipboard">${t('startBlock.paste')}</button>
      `,
      tail: aiPromptButton(),
      foot: html`<p class="start-block__by-hand">${t('startBlock.byHand')}</p>`,
    };
  }
  return {
    head: '',
    tail: undo
      ? html`<button class="start-block__link" type="button" data-action="undo-paste">${t('startBlock.undo')}</button>`
      : html`<button class="start-block__link" type="button" data-action="paste-clipboard" aria-haspopup="dialog" aria-controls="${START_BLOCK_IDS.replace}">${t('startBlock.pasteAgain')}</button>`,
    foot: '',
  };
}
