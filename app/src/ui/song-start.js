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
//
// Paste from clipboard (and Paste again, the same action) reads the clipboard only
// inside the tap's handler: readText() is called before anything else is awaited, so
// the browser sees the tap (iPhone shows its Paste bubble). With text in the form the
// question Replace the text? comes first, and the read then happens in the handler of
// the tap on Replace. A text read is put into the Text field and fills the form as a
// paste that becomes the whole text; an empty clipboard or a refused read changes
// nothing but the status.
//
// A song text from Import file (M202) comes in through fromFile: put into the Text
// field and filled from as by a paste into the empty form, with its own status words
// and no Undo paste (the form opens with it; Cancel empties the form).
//
// The AI prompt window (its link in the paste area) has its own module, ui/ai-prompt.js.

import { aiPromptActions } from './ai-prompt.js';
import { AUTOFILL_FIELDS, autofill, pasteIsWholeText } from '../domain/song-autofill.js';
import { CLIPBOARD_STATUS, START_BLOCK_IDS, TYPED_STATUS, autofillStatus, blockClass, partsKey, showsPasteArea, startBlockParts } from './components/start-block.js';
import { FIELD_IDS, fromTextId } from './views/song-form-view.js';
import { openDialog } from './dialogs.js';
import { log } from './log.js';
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
 * @property {(text: string) => void} fromFile puts a song text from Import file into
 *   the drawn form and fills the form from it, as a paste into the empty form
 * @property {() => void} stop removes the listeners
 */

/**
 * Starts the start block of the add form in root (it may be drawn later).
 * @param {HTMLElement} root
 * @param {() => SongFields} readFields the form's values now
 * @param {string} [opensWith] the text the form opens with: empty, or a draft's text
 *   (ui/song-draft.js), shown as a text typed by hand
 * @returns {SongStart}
 */
export function startSongStart(root, readFields, opensWith = '') {
  /** @type {Set<AutofillField>} fields filled by autofill and not changed by hand since */
  let filled = new Set();
  /** @type {Set<keyof SongFields>} fields changed by hand since the form opened */
  const byHand = new Set();
  let text = opensWith; // the Text field's value the block last showed
  let status = showsPasteArea(text) ? '' : TYPED_STATUS;
  /** @type {{ fields: SongFields, filled: Set<AutofillField>, status: string } | null} */
  let beforePaste = null; // the form just before the last paste, while Undo paste is offered
  /** @type {{ value: string, start: number, end: number } | null} */
  let beforeInput = null;
  /** which parts of the block are drawn (partsKey): an empty add form opens with the paste area */
  let drawnParts = partsKey({ text, status, undo: false });
  let reading = false; // Paste from clipboard waits for the question or the clipboard
  let stopped = false;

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
    fill('paste');
  }

  // Fills the form from the header of the Text field's text (domain/song-autofill.js).
  function fill(/** @type {'paste' | 'file'} */ from) {
    const result = autofill({ fields: readFields(), filled, byHand });
    writeFields(root, result.fields, result.changed);
    filled = result.filled;
    status = autofillStatus(result.changed, from);
    update();
  }

  // A song text from Import file: the whole text, without Undo paste.
  function fromFile(fileText) {
    textArea().value = fileText; // exactly as read
    beforePaste = null;
    fill('file');
  }

  // Undo paste: the whole form as it was just before the paste, in one step.
  function undo() {
    if (!beforePaste) return;
    const { fields, filled: filledBefore, status: statusBefore } = beforePaste;
    beforePaste = null;
    writeFields(root, fields, Object.keys(fields));
    filled = filledBefore;
    status = statusBefore;
    update();
    // Undo paste is gone: Paste from clipboard (or Paste again) takes its place.
    /** @type {HTMLElement | null} */ (root.querySelector(`#${START_BLOCK_IDS.block} [data-action="paste-clipboard"]`))?.focus();
  }

  // Paste from clipboard and Paste again: asks first when the Text has text, then reads
  // the clipboard and pastes its text as the whole text.
  async function pasteFromClipboard(_event, button) {
    if (reading) return;
    reading = true;
    try {
      if (!showsPasteArea(textArea().value)) {
        const question = /** @type {HTMLDialogElement} */ (root.querySelector(`#${START_BLOCK_IDS.replace}`));
        if ((await openDialog(question, button)) !== 'replace' || stopped) return;
      }
      const read = await readClipboard();
      if (stopped) return;
      if (read === null || showsPasteArea(read)) {
        status = read === null ? CLIPBOARD_STATUS.failed : CLIPBOARD_STATUS.empty;
        update();
        return;
      }
      const area = textArea();
      const textBefore = area.value;
      area.value = read; // exactly as read
      pasted(textBefore);
      /** @type {HTMLElement} */ (root.querySelector(`#${FIELD_IDS.title}`)).focus();
    } finally {
      reading = false;
    }
  }

  // Shows the block's state after a change (drawBlock).
  function update() {
    text = textArea().value;
    drawnParts = drawBlock(root, { text, status, undo: beforePaste !== null }, filled, drawnParts);
  }

  root.addEventListener('beforeinput', rememberText);
  root.addEventListener('input', onInput);
  root.addEventListener('click', onClick);
  const aiPrompt = aiPromptActions(root);
  const stopClicks = delegate(root, 'click', { 'undo-paste': undo, 'paste-clipboard': pasteFromClipboard, ...aiPrompt.actions });
  return {
    view: () => ({ status, undo: beforePaste !== null, filled: [...filled] }),
    sourceFromAutofill: () => filled.has('source'),
    fromFile,
    stop() {
      stopped = true;
      root.removeEventListener('beforeinput', rememberText);
      root.removeEventListener('input', onInput);
      root.removeEventListener('click', onClick);
      stopClicks();
      aiPrompt.stop();
    },
  };
}

/**
 * Puts the values of the named fields into the form (no events fire).
 * @param {HTMLElement} root
 * @param {SongFields} fields
 * @param {readonly string[]} names
 */
function writeFields(root, fields, names) {
  for (const name of names) {
    // The tags are no input the autofill fills; the form keeps them itself (T-178 adds their field).
    if (name === 'tags') continue;
    if (name === 'format' || name === 'notation') {
      const radio = root.querySelector(`input[name="${name}"][value="${fields[name]}"]`);
      if (radio instanceof HTMLInputElement) radio.checked = true;
    } else {
      /** @type {HTMLInputElement} */ (root.querySelector(`#${FIELD_IDS[name]}`)).value = fields[name];
    }
  }
}

/**
 * Shows the block's state: its class, the status text (the element stays, so a
 * screen reader hears the change), the parts around the status and the fields'
 * "from text" marks.
 * @param {HTMLElement} root
 * @param {{ text: string, status: string, undo: boolean }} state
 * @param {Set<AutofillField>} filled
 * @param {string} drawnParts the parts drawn so far (partsKey)
 * @returns {string} the parts drawn now
 */
function drawBlock(root, state, filled, drawnParts) {
  const block = root.querySelector(`#${START_BLOCK_IDS.block}`);
  if (!block) return drawnParts;
  block.className = blockClass(state);
  const statusElement = /** @type {HTMLElement} */ (root.querySelector(`#${START_BLOCK_IDS.status}`));
  if (statusElement.textContent !== state.status) statusElement.textContent = state.status;
  // The parts are drawn again only when they change, so typing redraws nothing and a
  // focused button stays. A redraw of the whole form draws them from the same state.
  const key = partsKey(state);
  if (key !== drawnParts) {
    const parts = startBlockParts(state);
    for (const part of /** @type {const} */ (['head', 'tail', 'foot'])) {
      render(/** @type {HTMLElement} */ (root.querySelector(`#${START_BLOCK_IDS[part]}`)), html`${parts[part]}`);
    }
  }
  for (const field of AUTOFILL_FIELDS) markField(root, field, filled.has(field));
  return key;
}

/**
 * Shows or hides a field's "from text" mark (song-form-view.js): the wrapper's
 * class, the mark itself and the field's description for a screen reader.
 * @param {HTMLElement} root
 * @param {AutofillField} field
 * @param {boolean} on
 */
function markField(root, field, on) {
  const element = root.querySelector(`#${FIELD_IDS[field]}`);
  const mark = root.querySelector(`#${fromTextId(FIELD_IDS[field])}`);
  if (!element || !mark) return;
  element.closest('.song-form__field')?.classList.toggle('song-form__field--filled', on);
  mark.hidden = !on;
  const ids = (element.getAttribute('aria-describedby') ?? '').split(' ').filter((id) => id && id !== mark.id);
  element.setAttribute('aria-describedby', (on ? [mark.id, ...ids] : ids).join(' '));
}

/**
 * The text of the clipboard, or null when the browser does not give it (the API
 * missing, a refused permission, any error). Called in a tap's handler before
 * anything is awaited.
 * @returns {Promise<string | null>}
 */
async function readClipboard() {
  if (typeof navigator.clipboard?.readText !== 'function') return null;
  try {
    const text = await navigator.clipboard.readText();
    return typeof text === 'string' ? text : null;
  } catch (error) {
    // Expected: the browser refused, or the user dismissed its Paste bubble (iPhone);
    // the status says so. Anything else is logged too, and shown the same way.
    if (error?.name !== 'NotAllowedError') log.warn('Could not read the clipboard', error);
    return null;
  }
}
