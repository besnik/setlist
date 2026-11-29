// Plus icon (design guidelines, "Add button"): the plus of the Add buttons (Songs and
// Setlists screens) and of Add songs on the Setlist screen; a 20 px line icon in the
// text color of its button, hidden from screen readers (the button has the name).

import { html } from '../html.js';

export const PLUS_ICON = html`<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M10 3v14M3 10h14"/></svg>`;
