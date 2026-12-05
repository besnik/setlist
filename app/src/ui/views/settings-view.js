// The Settings screen (product spec settings.md, "Settings screen" and "Reset data";
// UX "Settings screen" and "Reset question and failure message"): the back button,
// the header "Settings" and the settings grouped in sections, each with a section
// heading and a card. In M9 there is one section, Data: a short text and Reset data…,
// with its question and its failure message. No tab bar, no More button, no Save or
// Cancel (a setting is saved as soon as it is changed). A pure view: HTML out.

import { html } from '../html.js';
import { backButton } from '../components/back-button.js';
import { dialog } from '../components/dialog.js';

/** The ids of the dialogs, so the screen can open them. */
export const RESET_DIALOG_ID = 'reset-data-dialog';
export const RESET_FAILURE_DIALOG_ID = 'reset-failure-dialog';

/** The whole screen. */
export function settingsView() {
  return html`
    ${backButton('Back')}
    <header class="page-header settings-header">
      <div class="page-header__text">
        <h1>Settings</h1>
      </div>
    </header>
    ${section('data', 'Data', dataContent())}
    ${resetQuestion()}
    ${resetFailure()}
  `;
}

// The Data section: the text and Reset data… (a danger outline, the full card width).
function dataContent() {
  return html`
    <p class="settings-section__text">Delete all songs and setlists on this device and start again with the sample songs.</p>
    <button class="pill-button pill-button--danger-outline settings-section__button" type="button" data-action="reset-data"
      aria-haspopup="dialog" aria-controls="${RESET_DIALOG_ID}">Reset data…</button>
  `;
}

/** The question before a reset: Cancel (safe, focused) and Reset (danger). */
export function resetQuestion() {
  return dialog({
    id: RESET_DIALOG_ID,
    title: 'Reset data?',
    content: html`
      <p>All songs and setlists on this device will be deleted, and the sample songs and the sample setlist come back, as on the first start. There is no undo.</p>
      <p>To keep a copy, choose Back up everything in the ⋯ menu of the Songs screen first.</p>
    `,
    buttons: [
      { label: 'Cancel', value: 'cancel' },
      { label: 'Reset', value: 'reset', variant: 'danger' },
    ],
  });
}

/** The message when the reset could not be saved: one button, Close. */
export function resetFailure() {
  return dialog({
    id: RESET_FAILURE_DIALOG_ID,
    title: 'Reset data',
    content: html`<p>Could not reset the data. The device's storage is full or not available. Nothing was changed.</p>`,
    buttons: [{ label: 'Close', value: 'close' }],
  });
}

/**
 * One section: its heading and a card with its content.
 * @param {string} id unique in the page, names the heading
 * @param {string} title the section heading
 * @param {ReturnType<typeof html>} content
 */
function section(id, title, content) {
  const headingId = `settings-${id}-heading`;
  return html`
    <section class="settings-section" aria-labelledby="${headingId}">
      <h2 class="settings-section__heading" id="${headingId}">${title}</h2>
      <div class="settings-section__card" id="settings-${id}">${content}</div>
    </section>
  `;
}
