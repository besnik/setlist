// The messages and questions of the More menu's items (ui/library-actions.js,
// ui/import-flow.js): a dialog rendered into the place next to the menu
// (components/menu.js, LIBRARY_MESSAGE_ID) and opened there. One at a time: each
// replaces the one before, which is closed by then.

import { openDialog } from './dialogs.js';
import { html, render } from './html.js';
import { dialog } from './components/dialog.js';
import { LIBRARY_MESSAGE_ID } from './components/menu.js';

const DIALOG_ID = 'library-message-dialog';

/** The message when the songs cannot be read for an export (Export all, Export songs). */
export const READ_FAILURE = "Could not read your songs. The device's storage is not available.";

/**
 * Shows a dialog in the place next to the menu and waits for a choice. Resolves
 * null when the screen with the menu is gone meanwhile (nothing shows then).
 * @param {Omit<Parameters<typeof dialog>[0], 'id'>} question
 * @param {Element} opener gets the focus back
 * @returns {Promise<string | null>} the value of the chosen button
 */
export async function askInLibrary(question, opener) {
  const place = document.getElementById(LIBRARY_MESSAGE_ID);
  if (!place) return null;
  render(place, dialog({ id: DIALOG_ID, ...question }));
  return openDialog(/** @type {HTMLDialogElement} */ (document.getElementById(DIALOG_ID)), opener);
}

/**
 * Shows a message with one button, Close, and waits until it is closed.
 * @param {string} title
 * @param {string[]} lines one paragraph each
 * @param {Element} opener gets the focus back
 */
export async function showMessage(title, lines, opener) {
  const content = html`${lines.map((line) => html`<p>${line}</p>`)}`;
  await askInLibrary({ title, content, buttons: [{ label: 'Close', value: 'close' }] }, opener);
}
