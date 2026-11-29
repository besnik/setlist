// Failure message (product specs songs.md and setlists.md, Save fails): the alert at
// the top of a screen or question after a change could not be saved. One place for
// its look (class failure-message), its role="alert" and the shared text of a failed
// change, so the screens never drift apart. Pure: text in, HTML out.

import { html } from '../html.js';

/** The message of a change that could not be saved (the storage is full or not allowed). */
export const SAVE_FAILURE = "Could not save the change. The device's storage is full or not available.";

/**
 * @param {string} text what failed, e.g. SAVE_FAILURE
 * @param {string} className the place's own class, e.g. 'edit-failure'
 */
export function failureMessage(text, className) {
  return html`<p class="failure-message ${className}" role="alert">${text}</p>`;
}
