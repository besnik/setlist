// Bottom action bar (design guidelines, "Bottom action bar"; product spec setlists.md,
// Choose songs): fixed at the bottom of the window, two pill buttons that share the
// column's width (Cancel and Done in the song picker, Cancel and Export in Export
// songs), so they are always visible. A button may be disabled (faded, a tap does
// nothing); the screen turns it on and off through its `disabled` attribute.
// The screen that shows it makes room for it below its content (components.css).
// Pure: the buttons in, HTML out.

import { html } from '../html.js';

/**
 * @param {{ label: string, action: string, variant: 'plain' | 'accent', disabled?: boolean }[]} buttons in order, left to right
 */
export function actionBar(buttons) {
  return html`
    <div class="action-bar">
      <div class="action-bar__buttons">
        ${buttons.map(({ label, action, variant, disabled = false }) => html`<button class="pill-button pill-button--${variant}" type="button" data-action="${action}" ${disabled && 'disabled'}>${label}</button>`)}
      </div>
    </div>
  `;
}
