// The band access key question (live-room.md, *Band access key*; look from T-220): what
// the key is for, its field and the button that keeps it, then how to get one with
// Request access, a link that opens the user's e-mail app with the request prepared.
// One dialog for Start a room and for Settings. A dialog with stacked buttons
// (components/dialog.js): its title gets the focus, so a phone's keyboard does not cover
// how to get a key; Cancel is the safe choice; Enter in the field chooses the confirm
// button. ui/band-key-flow.js opens it. Pure: HTML out.

import { accessMailto } from '../../domain/feedback-mail.js';
import { html } from '../html.js';
import { dialog } from './dialog.js';

/** The ids of the dialog and its parts; one such dialog on a screen. */
export const BAND_KEY_DIALOG_ID = 'band-key-dialog';
export const BAND_KEY_FIELD_ID = 'band-key-field';
export const BAND_KEY_MESSAGE_ID = 'band-key-message';

/** The line for every key that cannot be used, never saying why (CEO, 2026-12-22). */
export const INVALID_KEY = 'Invalid key.';

/** @param {{ confirm: string }} options confirm: the label of the button that keeps the key */
export function bandKeyDialog({ confirm }) {
  return dialog({
    id: BAND_KEY_DIALOG_ID,
    title: 'Band access key',
    stacked: true,
    content: html`
      <p class="band-key__text">Starting a room needs a band access key. Joining a room does not.</p>
      <label class="field-label" for="${BAND_KEY_FIELD_ID}">Band access key</label>
      <input class="text-field band-key__field" id="${BAND_KEY_FIELD_ID}" type="text" autocomplete="off" autocapitalize="characters"
        autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="XXXX-XXXX-XXXX" aria-invalid="false" aria-describedby="${BAND_KEY_MESSAGE_ID}">
      <div id="${BAND_KEY_MESSAGE_ID}" role="status"></div>
      <button class="pill-button pill-button--accent band-key__button" type="button" value="save" data-dialog-choice data-dialog-submit>${confirm}</button>
      <section class="band-key__help" aria-labelledby="band-key-help-heading">
        <h3 class="band-key__heading" id="band-key-help-heading">No key yet?</h3>
        <ol class="band-key__steps">
          <li>Ask for a key by e-mail. It is free for bands invited to try live rooms.</li>
          <li>You get one key for your band.</li>
          <li>Enter it here once. This device keeps it.</li>
        </ol>
        <a class="pill-button pill-button--plain-outline band-key__button" href="${accessMailto()}">Request access</a>
      </section>`,
    buttons: [{ label: 'Cancel', value: 'cancel' }],
  });
}

/**
 * The error below the field, or nothing.
 * @param {string | null} message
 */
export function bandKeyMessage(message) {
  return message ? html`<p class="field-message">${message}</p>` : html``;
}
