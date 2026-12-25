// Asks for the band access key (live-room.md, *Band access key*): opens the question
// (components/band-key-dialog.js, rendered by the screen) and keeps a key of the right
// form on the device; anything else shows "Invalid key." and the question stays open.
// The field shows capitals and dashes by itself while the user types.
// Whether the server takes the key shows only when a room is created: the Start a room
// screen then asks again with "Invalid key." (T-222).

import { getBandKey, setBandKey } from '../data/settings-repository.js';
import { groupKey, normalizeKey } from '../domain/band-key.js';
import { fieldMessage } from './components/form-lines.js';
import { BAND_KEY_DIALOG_ID, BAND_KEY_FIELD_ID, BAND_KEY_MESSAGE_ID } from './components/band-key-dialog.js';
import { openDialog } from './dialogs.js';
import { render } from './html.js';
import { t } from './texts.js';

/**
 * @param {Element} opener the button that asks; gets the focus back
 * @param {string | null} [message] shown at once: `bandKey.invalid` when the server refused the
 *   kept key, which stays kept until another is entered
 * @returns {Promise<string>} the key entered, now kept on the device; '' when cancelled
 */
export async function askBandKey(opener, message = null) {
  const dialog = /** @type {HTMLDialogElement} */ (document.getElementById(BAND_KEY_DIALOG_ID));
  const field = /** @type {HTMLInputElement} */ (document.getElementById(BAND_KEY_FIELD_ID));
  const show = (line) => {
    render(/** @type {HTMLElement} */ (document.getElementById(BAND_KEY_MESSAGE_ID)), fieldMessage(line));
    field.setAttribute('aria-invalid', String(line !== null));
  };
  if (dialog.open) return ''; // a second tap before the question showed
  field.value = '';
  show(message);
  // Typed at the end of the field only, so the cursor never jumps; while a keyboard still
  // composes the text (Android), the dashes wait until it is done or the field is left.
  const group = () => {
    if (field.selectionStart === field.value.length) field.value = groupKey(field.value);
  };
  field.oninput = (event) => {
    show(null);
    if (!(/** @type {InputEvent} */ (event).isComposing)) group();
  };
  field.addEventListener('compositionend', group);
  field.onchange = () => { field.value = groupKey(field.value); };

  const choice = await openDialog(dialog, opener, {
    check: async () => {
      const key = normalizeKey(field.value);
      if (key === null) {
        show(t('bandKey.invalid'));
        field.focus();
        return false;
      }
      await setBandKey(key);
      return true;
    },
  });
  field.removeEventListener('compositionend', group);
  field.value = ''; // the key stays nowhere in the page
  return choice === 'save' ? getBandKey() : '';
}
