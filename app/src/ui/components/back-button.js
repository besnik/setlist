// Back button (design guidelines, "Components (M6)", Back button; product spec
// setlists.md, Setlist): a round button with an arrow ← at the top of a browse screen,
// above its heading. Its action is `back`; the screen decides where it leads. Pure:
// its name in, HTML out.

import { html } from '../html.js';

// The arrow: 20 px, 2 px stroke in the button's text color.
const ARROW_ICON = html`<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 10H4M9 5l-5 5 5 5"/></svg>`;

/**
 * @param {string} label its name, e.g. 'Back to setlists' (also the tooltip)
 */
export function backButton(label) {
  return html`<button class="back-button" type="button" data-action="back" aria-label="${label}" title="${label}">${ARROW_ICON}</button>`;
}
