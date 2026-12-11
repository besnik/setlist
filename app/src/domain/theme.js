// Theme (product spec settings.md, "Theme (M101)"): the values of the device's setting,
// its default and the check of a stored value. Automatic follows the system setting;
// Light and Dark win over it. Pure logic, no browser APIs.

/** @typedef {'auto' | 'light' | 'dark'} Theme */

/** The values in the order of the Settings screen. */
export const THEMES = /** @type {readonly Theme[]} */ (Object.freeze(['auto', 'light', 'dark']));

/** @type {Theme} */
export const DEFAULT_THEME = 'auto';

/**
 * True for a valid value of the setting.
 * @param {unknown} value
 * @returns {value is Theme}
 */
export function isTheme(value) {
  return THEMES.includes(/** @type {Theme} */ (value));
}
