// The start block's part of the New song form screen (product spec songs.md,
// "Bringing songs in (M11)": Start block, Autofill, Undo paste): recognizes a paste
// that becomes the whole text of the Text field, fills the form from the text's
// header (domain/song-autofill.js), keeps the state of the block (its status and
// Undo paste) and puts the form back on Undo paste. The add form only; the edit form
// has no autofill.
//
// A paste is recognized by the `input` event with inputType insertFromPaste or
// insertFromDrop (any way of pasting, also a phone keyboard's clipboard suggestion),
// with the value and the selection remembered on `beforeinput`. Every other input
// in a field, and a tap on a radio choice, is a change by hand: the field no longer counts as filled by autofill,
// and Undo paste is no longer offered (one step, until the next change). A field
// filled from the text is marked "from text" until it is changed by hand or undone. Fields are
// filled by setting their values, which fires no event, so a filled field is not a
// change by hand.

import { AUTOFILL_FIELDS, autofill, pasteIsWholeText } from '../domain/song-autofill.js';
import { START_BLOCK_IDS, TYPED_STATUS, autofillStatus, blockClass, showsPasteArea, startBlockParts } from './components/start-block.js';
import { FIELD_IDS, fromTextId } from './views/song-form-view.js';
import { delegate } from './events.js';
import { html, render } from './html.js';

/** @typedef {import('../domain/song-fields.js').SongFields} SongFields */
/** @typedef {import('../domain/song-autofill.js').AutofillField} AutofillField */

const PASTES = new Set(['insertFromPaste', 'insertFromDrop']);

// Field ids → field names, for the target of an input event (radios by their name).
const FIELD_OF_ID = new Map(Object.entries(FIELD_IDS).map(([field, id]) => [id, field]));

/**
 * @typedef {object} SongStart
 * @property {() => { status: string, undo: boolean, filled: AutofillField[] }} view what
 *   the block shows now and the fields marked "from text", for a redraw of the whole form
 * @property {() => boolean} sourceFromAutofill whether Source holds what autofill put
 *   there (the date of import at Save)
 * @property {() => void} stop removes the listeners
 */

/**
 * Starts the start block of the add form in root (it may be drawn later).
 * @param {HTMLElement} root
 * @param {() => SongFields} readFields the form's values now
 * @returns {SongStart}
 */
export function startSongStart(root, readFields) {
  /** @type {Set<AutofillField>} fields filled by autofill and not changed by hand since */
  let filled = new Set();
  /** @type {Set<keyof SongFields>} fields changed by hand since the form opened */
  const byHand = new Set();
  let status = '';
  let text = ''; // the Text field's value the block last showed (the add form opens empty)
  /** @type {{ fields: SongFields, filled: Set<AutofillField>, status: string } | null} */
  let beforePaste = null; // the form just before the last paste, while Undo paste is offered
  /** @type {{ value: string, start: number, end: number } | null} */
  let beforeInput = null;

  const textArea = () => /** @type {HTMLTextAreaElement} */ (root.querySelector(`#${FIELD_IDS.text}`));

  function rememberText(event) {
    const target = event.target;
    if (target instanceof HTMLTextAreaElement && target.id === FIELD_IDS.text) {
      beforeInput = { value: target.value, start: target.selectionStart, end: target.selectionEnd };
    }
  }

  // A tap on a radio choice is a choice by hand, also on the one already chosen (the
  // add form's default), which fires no input event.
  function onClick(event) {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.type === 'radio') changedByHand(target.name);
  }

  function onInput(event) {
    const target = /** @type {HTMLInputElement | HTMLTextAreaElement} */ (event.target);
    const field = target.type === 'radio' ? target.name : FIELD_OF_ID.get(target.id);
    if (!field) return;
    const before = beforeInput;
    beforeInput = null;
    if (field === 'text' && PASTES.has(event.inputType) && before && pasteIsWholeText(before.value, before.start, before.end)) {
      pasted(before.value);
      return;
    }
    if (field !== 'text') {
      changedByHand(field);
      return;
    }
    beforePaste = null;
    if (showsPasteArea(target.value)) status = '';
    else if (showsPasteArea(text)) status = TYPED_STATUS;
    update();
  }

  // A field other than Text changed by hand: it no longer counts as filled by
  // autofill, and Undo paste is no longer offered.
  function changedByHand(field) {
    beforePaste = null;
    byHand.add(/** @type {keyof SongFields} */ (field));
    filled.delete(/** @type {AutofillField} */ (field));
    update();
  }

  // A paste made the pasted text the whole text: fill the form from its header.
  function pasted(textBefore) {
    const fields = readFields();
    beforePaste = { fields: { ...fields, text: textBefore }, filled, status };
    const result = autofill({ fields, filled, byHand });
    writeFields(result.fields, result.changed);
    filled = result.filled;
    status = autofillStatus(result.changed);
    update();
  }

  // Undo paste: the whole form as it was just before the paste, in one step.
  function undo() {
    if (!beforePaste) return;
    const { fields, filled: filledBefore, status: statusBefore } = beforePaste;
    beforePaste = null;
    writeFields(fields, Object.keys(fields));
    filled = filledBefore;
    status = statusBefore;
    update();
    // The button is gone; the Text field is where the next paste goes (T-092 moves
    // the focus to Paste from clipboard or Paste again).
    textArea().focus();
  }

  /**
   * Puts the values of the named fields into the form (no events fire).
   * @param {SongFields} fields
   * @param {readonly string[]} names
   */
  function writeFields(fields, names) {
    for (const name of names) {
      if (name === 'format' || name === 'notation') {
        const radio = root.querySelector(`input[name="${name}"][value="${fields[name]}"]`);
        if (radio instanceof HTMLInputElement) radio.checked = true;
      } else {
        /** @type {HTMLInputElement} */ (root.querySelector(`#${FIELD_IDS[name]}`)).value = fields[name];
      }
    }
  }

  // Shows the block's state: its class, the status text (the element stays, so a
  // screen reader hears the change) and the parts around the status.
  function update() {
    text = textArea().value;
    const state = { text, status, undo: beforePaste !== null };
    const block = root.querySelector(`#${START_BLOCK_IDS.block}`);
    if (!block) return;
    block.className = blockClass(state);
    const statusElement = /** @type {HTMLElement} */ (root.querySelector(`#${START_BLOCK_IDS.status}`));
    if (statusElement.textContent !== status) statusElement.textContent = status;
    const parts = startBlockParts(state);
    for (const part of /** @type {const} */ (['head', 'tail', 'foot'])) {
      render(/** @type {HTMLElement} */ (root.querySelector(`#${START_BLOCK_IDS[part]}`)), html`${parts[part]}`);
    }
    for (const field of AUTOFILL_FIELDS) markField(field, filled.has(field));
  }

  // Shows or hides a field's "from text" mark (song-form-view.js): the wrapper's
  // class, the mark itself and the field's description for a screen reader.
  function markField(field, on) {
    const element = root.querySelector(`#${FIELD_IDS[field]}`);
    const mark = root.querySelector(`#${fromTextId(FIELD_IDS[field])}`);
    if (!element || !mark) return;
    element.closest('.song-form__field')?.classList.toggle('song-form__field--filled', on);
    mark.hidden = !on;
    const ids = (element.getAttribute('aria-describedby') ?? '').split(' ').filter((id) => id && id !== mark.id);
    element.setAttribute('aria-describedby', (on ? [mark.id, ...ids] : ids).join(' '));
  }

  root.addEventListener('beforeinput', rememberText);
  root.addEventListener('input', onInput);
  root.addEventListener('click', onClick);
  const stopClicks = delegate(root, 'click', { 'undo-paste': undo });
  return {
    view: () => ({ status, undo: beforePaste !== null, filled: [...filled] }),
    sourceFromAutofill: () => filled.has('source'),
    stop() {
      root.removeEventListener('beforeinput', rememberText);
      root.removeEventListener('input', onInput);
      root.removeEventListener('click', onClick);
      stopClicks();
    },
  };
}
