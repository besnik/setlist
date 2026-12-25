// Help button (product spec songs.md, "Help next to a field"; design guidelines,
// "Components (M5)", Help button): a small "?" next to a label and the dialog it
// opens. The screen gives the title and the content, so other screens can reuse it.
// Pure: the screen opens the dialog on the button's 'open-help' action with
// ui/dialogs.js; the button names its dialog in aria-controls. Place it next to the
// label element, never inside it: a tap in the dialog would also reach the label's field.

import { html } from '../html.js';
import { dialog } from './dialog.js';
import { t } from '../texts.js';

/**
 * @param {{ id: string, title: string, content: ReturnType<typeof html> }} help
 *   id: of the dialog, unique in the page; title: the dialog's title and the button's
 *   name ("Help: <title>"); content: the explanation and its examples
 */
export function helpButton({ id, title, content }) {
  const name = t('help.name', { title });
  return html`<button class="help-button" type="button" aria-label="${name}" title="${name}" aria-haspopup="dialog" aria-controls="${id}" data-action="open-help"><span class="help-button__circle" aria-hidden="true">?</span></button>
${dialog({ id, title, content, buttons: [{ label: t('common.close'), value: 'close' }] })}`;
}
