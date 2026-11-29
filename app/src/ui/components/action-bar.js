// Bottom action bar (design guidelines, "Bottom action bar"; product spec setlists.md,
// Choose songs): fixed at the bottom of the window, two pill buttons that share the
// column's width (Cancel and Done in the song picker), so they are always visible.
// The screen that shows it makes room for it below its content (components.css).
// Pure: the buttons in, HTML out.

import { html } from '../html.js';

/**
 * @param {{ label: string, action: string, variant: 'plain' | 'accent' }[]} buttons in order, left to right
 */
export function actionBar(buttons) {
  return html`
    <div class="action-bar">
      <div class="action-bar__buttons">
        ${buttons.map(({ label, action, variant }) => html`<button class="pill-button pill-button--${variant}" type="button" data-action="${action}">${label}</button>`)}
      </div>
    </div>
  `;
}
