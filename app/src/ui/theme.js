// Theme (product spec settings.md, "Theme (M101)"; ARCHITECTURE.md, "Theme"): puts the
// chosen theme on the page. Light or Dark: data-theme on <html>, which wins over the
// system setting in styles/tokens.css, and only that theme's
// <meta name="theme-color"> applies, so the browser's own bar follows the app.
// Automatic: no data-theme, and each theme-color meta applies with the system setting
// again (its media query), so both switch with the system while the app is open.
// The first picture gets the stored choice from theme-start.js (same rule, kept in
// sync); startTheme applies it again once the app runs, for when that script could not.
// The accent colour (settings.md, "Accent colour (M201)") goes the same way: data-accent
// on <html> picks its colours in styles/tokens.css, for the light and the dark theme;
// Orange, the default, needs none.

import { getAccent, getTheme } from '../data/settings-repository.js';
import { DEFAULT_ACCENT } from '../domain/accent.js';

/**
 * Puts the theme on the page at once; every screen takes its colors (no reload).
 * @param {import('../domain/theme.js').Theme} theme
 */
export function applyTheme(theme) {
  const root = document.documentElement;
  if (theme === 'light' || theme === 'dark') root.dataset.theme = theme;
  else delete root.dataset.theme;
  for (const meta of document.querySelectorAll('meta[name="theme-color"][data-scheme]')) {
    const scheme = /** @type {HTMLMetaElement} */ (meta).dataset.scheme;
    /** @type {HTMLMetaElement} */ (meta).media =
      theme === 'light' || theme === 'dark' ? (scheme === theme ? 'all' : 'not all') : `(prefers-color-scheme: ${scheme})`;
  }
}

/**
 * Puts the accent colour on the page at once; every screen takes it (no reload), in the
 * shade of the theme shown.
 * @param {import('../domain/accent.js').Accent} accent
 */
export function applyAccent(accent) {
  const root = document.documentElement;
  if (accent === DEFAULT_ACCENT) delete root.dataset.accent;
  else root.dataset.accent = accent;
}

/**
 * Applies the stored theme and accent colour (the defaults when none is stored or it is not valid).
 * @returns {Promise<void>}
 */
export async function startTheme() {
  applyTheme(await getTheme());
  applyAccent(await getAccent());
}
