// Dialog (design guidelines, "Components (M5)", Dialog): the markup of a native
// <dialog> with a title, optional content and its buttons, used by the help, the
// delete question and the discard question. Pure: ui/dialogs.js opens and closes it.
//
// The first button is the safe choice: it gets the focus on open, and Escape, a tap
// outside and Back count as choosing it (ui/dialogs.js). Each button's value is what
// the question resolves with.

import { html } from '../html.js';

/**
 * @typedef {object} DialogButton
 * @property {string} label e.g. 'Cancel'
 * @property {string} value what the question resolves with, e.g. 'cancel'
 * @property {'plain' | 'danger'} [variant] the pill button's look; 'plain' by default
 */

/**
 * @param {{ id: string, title: string, content?: ReturnType<typeof html>, buttons: DialogButton[] }} dialog
 *   id: unique in the page (names the title for screen readers and links an opening
 *   button to it); content: the text below the title; buttons: the safe choice first
 */
export function dialog({ id, title, content, buttons }) {
  const titleId = `${id}-title`;
  return html`<dialog class="dialog" id="${id}" aria-labelledby="${titleId}">
  <h2 class="dialog__title" id="${titleId}">${title}</h2>
  ${content && html`<div class="dialog__content">${content}</div>`}
  <div class="dialog__buttons">${buttons.map(dialogButton)}</div>
</dialog>`;
}

/** @param {DialogButton} button @param {number} index */
function dialogButton({ label, value, variant = 'plain' }, index) {
  return html`<button class="pill-button pill-button--${variant}" type="button" value="${value}" data-dialog-choice ${index === 0 && 'autofocus'}>${label}</button>`;
}
