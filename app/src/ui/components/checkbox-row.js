// Checkbox row (design guidelines, "Checkbox row"; product spec setlists.md, Choose
// songs): a native checkbox in front of the row's content, all inside one label, so a
// tap anywhere on the row checks or unchecks it (the browser does it, no code). The
// view gives the content (a song's title, artist and key chip; a setlist's name and
// count). A disabled box cannot be changed (Add to setlist: a full setlist). The
// checkbox names its item with data-item, so the screen knows which one it is. A
// checked row is tinted (components.css). Pure: the item in, HTML out.

import { html } from '../html.js';

/**
 * One list item with the row.
 * @param {{ action: string, item: string, checked: boolean, disabled?: boolean, content: unknown }} row
 *   action: the checkbox's data-action (its `change` event); item: the id of the row's
 *   item; checked: whether the box is checked; disabled: the box cannot be changed;
 *   content: html of the row's text
 */
export function checkboxRow({ action, item, checked, disabled = false, content }) {
  return html`
    <li>
      <label class="checkbox-row">
        <input class="checkbox-row__box" type="checkbox" data-action="${action}" data-item="${item}" ${checked && 'checked'} ${disabled && 'disabled'}>
        ${content}
      </label>
    </li>
  `;
}
