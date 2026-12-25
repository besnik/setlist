// Name question (product spec setlists.md, Create and Name; design guidelines,
// "Components (M6)"): the dialog with one text field, Name, for creating and renaming
// a setlist. The field has the focus on open and is never corrected or capitalized by
// the keyboard; typing is never cut off (no maxlength: the screen checks the length).
// The screen opens it with openDialog(…, { check }) (ui/dialogs.js): Cancel is the
// safe choice; the confirm button (Create, Save) is the submit button, so Enter in the
// field chooses it. The screen fills the message parts after a failed confirm
// (nameMessage, nameFailure) without rendering the dialog again. Pure: state in, HTML out.

import { html } from '../html.js';
import { dialog } from './dialog.js';
import { failureMessage } from './failure-message.js';
import { t } from '../texts.js';

/**
 * The ids of the dialog's parts, for the screen that opens it and fills its messages.
 * @param {string} id the dialog's id
 */
export function nameDialogIds(id) {
  return { field: `${id}-name`, message: `${id}-message`, failure: `${id}-failure` };
}

/**
 * @param {{ id: string, title: string, confirm: { label: string, value: string } }} question
 *   id: the dialog's id, unique in the page; title: e.g. 'New setlist'; confirm: the
 *   button that saves, e.g. { label: 'Create', value: 'create' }
 */
export function nameDialog({ id, title, confirm }) {
  const ids = nameDialogIds(id);
  return dialog({
    id,
    title,
    focusContent: true,
    content: html`
      <div id="${ids.failure}"></div>
      <label class="field-label" for="${ids.field}">${t('setlists.name')}</label>
      <input class="text-field" id="${ids.field}" type="text" autocomplete="off" autocapitalize="off" autocorrect="off"
        spellcheck="false" enterkeyhint="done" aria-invalid="false" aria-describedby="${ids.message}" autofocus>
      <div id="${ids.message}"></div>`,
    buttons: [
      { label: t('common.cancel'), value: 'cancel' },
      { label: confirm.label, value: confirm.value, variant: 'accent', submit: true },
    ],
  });
}

/**
 * The error below the field (e.g. 'Enter a name.'), or nothing.
 * @param {string | null} message
 */
export function nameMessage(message) {
  return message ? html`<p class="field-message">${message}</p>` : html``;
}

/**
 * The failure message at the top of the question when saving failed, or nothing.
 * @param {boolean} failed
 */
export function nameFailure(failed) {
  return failed
    ? failureMessage(t('common.saveFailed'), 'name-dialog__failure')
    : html``;
}
