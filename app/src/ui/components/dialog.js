// Dialog (design guidelines, "Components (M5)", Dialog): the markup of a native
// <dialog> with a title, optional content and its buttons, used by the help, the
// delete questions (song, setlist), the discard question, the name question and the
// Add to setlist question. Pure: ui/dialogs.js opens and closes it.
//
// The first button is the safe choice: it gets the focus on open (unless the content
// takes it, e.g. a text field), and Escape, a tap outside and Back count as choosing
// it (ui/dialogs.js). Each button's value is what the question resolves with; the
// submit button is the one Enter in a text field of the dialog chooses.

import { html } from '../html.js';

/**
 * @typedef {object} DialogButton
 * @property {string} label e.g. 'Cancel'
 * @property {string} value what the question resolves with, e.g. 'cancel'
 * @property {'plain' | 'accent' | 'danger'} [variant] the pill button's look; 'plain' by default
 * @property {boolean} [submit] Enter in a text field of the dialog chooses this button
 */

/**
 * @param {{ id: string, title: string, content?: ReturnType<typeof html>, buttons: DialogButton[], focusContent?: boolean }} dialog
 *   id: unique in the page (names the title for screen readers and links an opening
 *   button to it); content: the text below the title; buttons: the safe choice first;
 *   focusContent: an element of the content has autofocus, so the first button has not
 */
export function dialog({ id, title, content, buttons, focusContent = false }) {
  const titleId = `${id}-title`;
  return html`<dialog class="dialog" id="${id}" aria-labelledby="${titleId}">
  <h2 class="dialog__title" id="${titleId}">${title}</h2>
  ${content && html`<div class="dialog__content">${content}</div>`}
  <div class="dialog__buttons">${buttons.map((button, index) => dialogButton(button, index === 0 && !focusContent))}</div>
</dialog>`;
}

/** @param {DialogButton} button @param {boolean} focused */
function dialogButton({ label, value, variant = 'plain', submit = false }, focused) {
  // Two templates, because a value in a tag can only be one bare attribute name (html.js).
  return submit
    ? html`<button class="pill-button pill-button--${variant}" type="button" value="${value}" data-dialog-choice data-dialog-submit ${focused && 'autofocus'}>${label}</button>`
    : html`<button class="pill-button pill-button--${variant}" type="button" value="${value}" data-dialog-choice ${focused && 'autofocus'}>${label}</button>`;
}
