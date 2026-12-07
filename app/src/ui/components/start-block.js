// The start block of the New song form (product spec songs.md, "Bringing songs in
// (M11)": Start block, Autofill, Undo paste; UX "Start block of the New song form"):
// two states by the Text field. While it is empty, the paste area — the heading
// "Paste a song", its text, the status, and below the area the line "or fill in the
// song by hand"; once it has text, the result line — the status and, right after a
// paste that ran autofill, Undo paste. Paste from clipboard and the AI prompt come
// with T-092 and T-094.
//
// The status is one element with aria-live="polite", kept in the page through both
// states, so a screen reader hears its first message too: the screen changes only its
// text and redraws the parts around it (startBlockParts). Pure: state in, HTML out;
// the screen's part is in ui/song-start.js.

import { html } from '../html.js';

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
});

/** The status after a text typed by hand into the empty Text field. */
export const TYPED_STATUS = 'Song text in the form.';

// The labels of the fields autofill fills (domain/song-autofill.js), as in the form.
const LABELS = Object.freeze({ title: 'Title', artist: 'Artist', key: 'Key', format: 'Format', notation: 'Notation', source: 'Source' });

/**
 * The status after a paste that ran autofill: the fields that changed, in the form's order.
 * @param {readonly import('../../domain/song-autofill.js').AutofillField[]} changed
 * @returns {string}
 */
export function autofillStatus(changed) {
  return changed.length === 0
    ? 'Text pasted. Nothing to fill in.'
    : `Text pasted. Filled in: ${changed.map((field) => LABELS[field]).join(', ')}.`;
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
 * The parts around the status, so the screen can redraw them and keep the status element.
 * @param {StartBlockState} state
 */
export function startBlockParts({ text, undo }) {
  if (showsPasteArea(text)) {
    return {
      head: html`
        <h2 class="start-block__heading">Paste a song</h2>
        <p class="start-block__text">Copy a ChordPro text, then paste it here. The fields fill in by themselves.</p>
      `,
      tail: '',
      foot: html`<p class="start-block__by-hand">or fill in the song by hand</p>`,
    };
  }
  return {
    head: '',
    tail: undo ? html`<button class="start-block__link" type="button" data-action="undo-paste">Undo paste</button>` : '',
    foot: '',
  };
}
