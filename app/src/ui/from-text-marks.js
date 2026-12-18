// The "from text" marks of the New song form (product spec songs.md, "Bringing songs
// in (M11)": Autofill; UX "from text" mark): a field filled from the pasted text gets
// the marked wrapper and its "from text" words, which a screen reader hears as the
// field's description. The view draws the marks with the whole form
// (views/song-form-view.js); this module shows and hides them in place when the start
// block changes (ui/song-start.js), so typing redraws nothing.

import { AUTOFILL_FIELDS } from '../domain/song-autofill.js';
import { FIELD_IDS, fromTextId } from './views/song-form-view.js';

/** @typedef {import('../domain/song-autofill.js').AutofillField} AutofillField */

/**
 * Shows the "from text" mark of each field autofill fills: on for the filled
 * fields, off for the others.
 * @param {HTMLElement} root
 * @param {ReadonlySet<AutofillField>} filled
 */
export function markFilledFields(root, filled) {
  for (const field of AUTOFILL_FIELDS) markField(root, field, filled.has(field));
}

/**
 * Shows or hides a field's "from text" mark: the wrapper's class, the mark itself and
 * the field's description for a screen reader.
 * @param {HTMLElement} root
 * @param {AutofillField} field
 * @param {boolean} on
 */
function markField(root, field, on) {
  const element = root.querySelector(`#${FIELD_IDS[field]}`);
  const mark = root.querySelector(`#${fromTextId(FIELD_IDS[field])}`);
  if (!element || !mark) return;
  element.closest('.song-form__field')?.classList.toggle('song-form__field--filled', on);
  mark.hidden = !on;
  const ids = (element.getAttribute('aria-describedby') ?? '').split(' ').filter((id) => id && id !== mark.id);
  element.setAttribute('aria-describedby', (on ? [mark.id, ...ids] : ids).join(' '));
}
