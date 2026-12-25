// Dialog (design guidelines, "Components (M5)", Dialog): the markup of a native
// <dialog> with a title, optional content and its buttons, used by the help, the
// delete questions (song, setlist), the discard question, the name question, the
// Add to setlist question, the import messages and the import conflict question.
// Pure: ui/dialogs.js opens and closes it.
//
// The first button is the safe choice: it gets the focus on open (unless the content
// takes it, e.g. a text field), and Escape, a tap outside and Back count as choosing
// it (ui/dialogs.js). A question whose safe choice is also the recommended one (the
// accent button, e.g. Continue editing) puts it last, on the right (safeLast): it is
// marked, so ui/dialogs.js finds it, and gets the focus the same way. Each button's value is what the question resolves with; the
// submit button is the one Enter in a text field of the dialog chooses.
//
// A dialog with stacked buttons (guidelines, "Dialog with stacked buttons"; a question
// with more than two answers): the buttons stack in the given order, the recommended
// one first and the safe one last; the last button is the safe choice (marked, so
// ui/dialogs.js finds it). The whole dialog scrolls, the buttons with its content.
// A button with an action (e.g. Copy to clipboard in the AI prompt window) does not
// answer the question: it carries data-action for the screen and the dialog stays open.
//
// Its title gets the focus (autofocus; it is at the top, so the dialog opens at its
// top): a focus on the safe button would scroll the dialog to its end — WebKit does
// so even after opening and with preventScroll — and browsers do not all honor an
// autofocus on the <dialog> itself.

import { html } from '../html.js';
import { t } from '../texts.js';

/**
 * @typedef {object} DialogButton
 * @property {string | ReturnType<typeof html>} label e.g. 'Cancel'
 * @property {string} [value] what the question resolves with, e.g. 'cancel'; not with action
 * @property {string} [action] the button does not answer the question: the screen does
 *   this action (data-action) and the dialog stays open; never the safe choice (not first)
 * @property {string} [className] a class added to the button, with action
 * @property {'plain' | 'plain-outline' | 'accent' | 'danger'} [variant] the pill button's look; 'plain' by default
 * @property {boolean} [submit] Enter in a text field of the dialog chooses this button
 */

/**
 * @param {{ id: string, title: string, content?: ReturnType<typeof html>, buttons: DialogButton[], focusContent?: boolean, stacked?: boolean, safeLast?: boolean }} dialog
 *   id: unique in the page (names the title for screen readers and links an opening
 *   button to it); content: the text below the title; buttons: the safe choice first
 *   (last when stacked or safeLast); focusContent: an element of the content has
 *   autofocus, so the safe button has not; stacked: the buttons stack, full width;
 *   safeLast: the safe choice is the last button of the row (the recommended one)
 */
export function dialog({ id, title, content, buttons, focusContent = false, stacked = false, safeLast = false }) {
  const titleId = `${id}-title`;
  const lastIsSafe = stacked || safeLast;
  const safeIndex = lastIsSafe ? buttons.length - 1 : 0;
  const markup = buttons.map((button, index) => dialogButton(button, index === safeIndex && !focusContent && !stacked, lastIsSafe && index === safeIndex));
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
function dialogButton({ label, value, variant = 'plain', submit = false, action, className = '' }, focused, safe) {
  if (action) return html`<button class="pill-button pill-button--${variant} ${className}" type="button" data-action="${action}">${label}</button>`;
  // One template each, because a value in a tag can only be one bare attribute name (html.js).
  if (submit) return html`<button class="pill-button pill-button--${variant}" type="button" value="${value}" data-dialog-choice data-dialog-submit ${focused && 'autofocus'}>${label}</button>`;
  if (safe) return html`<button class="pill-button pill-button--${variant}" type="button" value="${value}" data-dialog-choice data-dialog-safe ${focused && 'autofocus'}>${label}</button>`;
  return html`<button class="pill-button pill-button--${variant}" type="button" value="${value}" data-dialog-choice ${focused && 'autofocus'}>${label}</button>`;
}

/**
 * A message with one button, Close: what `dialog` takes, without its id.
 * @param {string} title
 * @param {string[]} lines one paragraph each
 * @returns {Omit<Parameters<typeof dialog>[0], 'id'>}
 */
export const messageDialog = (title, lines) => ({
  title,
  content: html`${lines.map((line) => html`<p>${line}</p>`)}`,
  buttons: [{ label: t('common.close'), value: 'close' }],
});
