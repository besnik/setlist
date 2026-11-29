// Play icon (play-mode.md, UX "Setlist screen"): the drawn triangle of the Play pill; a
// 20 px filled icon in the text color of its button, hidden from screen readers (the
// pill has the name).

import { html } from '../html.js';

export const PLAY_ICON = html`<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"
  aria-hidden="true"><path d="M6 3.5v13l11-6.5z"/></svg>`;
