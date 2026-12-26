// The icons at the section headings of the Settings screen (product spec settings.md, UX
// "Settings screen", T-270): one line style for all, 20 px with a 2 px line, muted by the
// heading's style. Decoration, hidden from screen readers: the heading has the name.

import { html } from '../html.js';
import { LIVE_SIGNAL_PATH } from './live-signal.js';

// The drawing of each section, by its id, on a 24 px grid.
const PATHS = Object.freeze({
  // A globe, the same in every language.
  language: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M3 12h18M12 3c3 3 3.8 6 3.8 9s-.8 6-3.8 9c-3-3-3.8-6-3.8-9s.8-6 3.8-9z',
  // A guitar pick.
  chords: 'M12 21C8 18 3.5 11.5 3.5 7.5 3.5 4.5 7.5 3 12 3s8.5 1.5 8.5 4.5C20.5 11.5 16 18 12 21z',
  // The triangle of Play.
  'play-mode': 'M7 4v16l13-8z',
  // A palette.
  theme: 'M12 3a9 9 0 1 0 0 18c1.5 0 2.2-1 1.9-2.2-.4-1.5.5-2.8 2.1-2.8h2c1.9 0 3-1.4 3-3.5C21 7 17 3 12 3zM7.5 12.5v.01M9.5 8v.01M14.5 7.5v.01',
  // Two arrows in a circle.
  sync: 'M4 11a8 8 0 0 1 14-4.5L20 9M20 4v5h-5M20 13a8 8 0 0 1-14 4.5L4 15M4 20v-5h5',
  'live-room': LIVE_SIGNAL_PATH,
  // A storage cylinder.
  data: 'M4 6a8 3 0 1 0 16 0a8 3 0 1 0-16 0M4 6v12c0 1.66 3.6 3 8 3s8-1.34 8-3V6M4 12c0 1.66 3.6 3 8 3s8-1.34 8-3',
});

/** @typedef {keyof typeof PATHS} SettingsSection */

/** @param {SettingsSection} section */
export const sectionIcon = (section) => html`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PATHS[section]}"/></svg>`;
