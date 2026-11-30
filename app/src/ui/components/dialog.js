// Dialog (design guidelines, "Components (M5)", Dialog): the markup of a native
// <dialog> with a title, optional content and its buttons, used by the help, the
// delete questions (song, setlist), the discard question, the name question, the
// Add to setlist question, the import messages and the import conflict question.
// Pure: ui/dialogs.js opens and closes it.
//
// The first button is the safe choice: it gets the focus on open (unless the content
// takes it, e.g. a text field), and Escape, a tap outside and Back count as choosing
// it (ui/dialogs.js). Each button's value is what the question resolves with; the
// submit button is the one Enter in a text field of the dialog chooses.
//
// A dialog with stacked buttons (guidelines, "Dialog with stacked buttons"; a question
// with more than two answers): the buttons stack in the given order, the recommended
// one first and the safe one last; the last button is the safe choice (marked, so
// ui/dialogs.js finds it). The whole dialog scrolls, the buttons with its content.
// Its title has autofocus (it is at the top, so opening scrolls nothing);
// ui/dialogs.js then moves the focus to the safe button without scrolling. An
// autofocus on the safe button would scroll the dialog to its end (WebKit does so
// after opening, so resetting the scroll does not help); browsers do not all honor
// an autofocus on the <dialog> itself.

import { html } from '../html.js';

/**
 * @typedef {object} DialogButton
 * @property {string} label e.g. 'Cancel'
 * @property {string} value what the question resolves with, e.g. 'cancel'
 * @property {'plain' | 'accent' | 'danger'} [variant] the pill button's look; 'plain' by default
 * @property {boolean} [submit] Enter in a text field of the dialog chooses this button
 */

/**
 * @param {{ id: string, title: string, content?: ReturnType<typeof html>, buttons: DialogButton[], focusContent?: boolean, stacked?: boolean }} dialog
 *   id: unique in the page (names the title for screen readers and links an opening
 *   button to it); content: the text below the title; buttons: the safe choice first
 *   (last when stacked); focusContent: an element of the content has autofocus, so the
 *   safe button has not; stacked: the buttons stack, full width
 */
export function dialog({ id, title, content, buttons, focusContent = false, stacked = false }) {
  const titleId = `${id}-title`;
  const safeIndex = stacked ? buttons.length - 1 : 0;
  const markup = buttons.map((button, index) => dialogButton(button, index === safeIndex && !focusContent && !stacked, stacked && index === safeIndex));
  const heading = stacked
    ? html`<h2 class="dialog__title" id="${titleId}" tabindex="-1" autofocus>${title}</h2>`
    : html`<h2 class="dialog__title" id="${titleId}">${title}</h2>`;
  return html`<dialog class="${stacked ? 'dialog dialog--stacked' : 'dialog'}" id="${id}" aria-labelledby="${titleId}">
  ${heading}
  ${content && html`<div class="dialog__content">${content}</div>`}
  <div class="dialog__buttons">${markup}</div>
</dialog>`;
}

/** @param {DialogButton} button @param {boolean} focused @param {boolean} safe marked as the safe choice */
function dialogButton({ label, value, variant = 'plain', submit = false }, focused, safe) {
  // One template each, because a value in a tag can only be one bare attribute name (html.js).
  if (submit) return html`<button class="pill-button pill-button--${variant}" type="button" value="${value}" data-dialog-choice data-dialog-submit ${focused && 'autofocus'}>${label}</button>`;
  if (safe) return html`<button class="pill-button pill-button--${variant}" type="button" value="${value}" data-dialog-choice data-dialog-safe ${focused && 'autofocus'}>${label}</button>`;
  return html`<button class="pill-button pill-button--${variant}" type="button" value="${value}" data-dialog-choice ${focused && 'autofocus'}>${label}</button>`;
}
