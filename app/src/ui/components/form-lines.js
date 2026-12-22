// The two lines a form says (design guidelines): the error below a field, and the warning
// line that says why the action did not happen. Pure: a message in, HTML out.

import { html } from '../html.js';

/** The error below a field, or nothing. @param {string | null} message */
export const fieldMessage = (message) => (message ? html`<p class="field-message">${message}</p>` : html``);

/** The warning line, or nothing. @param {string | null} message */
export const warnLine = (message) => (message ? html`<p class="warn-line">${message}</p>` : html``);
