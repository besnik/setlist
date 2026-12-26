// The languages of the app (product spec languages.md): one row each. A new language is
// its file next to this one and a row here; the unit test of the dictionaries
// (tests/app/unit/dictionaries.test.js) then checks it without any change.

/**
 * A dictionary: the text of each key; a text with a count has one text per plural form.
 * @typedef {Record<string, string | Record<string, string>>} Dictionary
 */

/**
 * @typedef {object} Language
 * @property {string} code its language tag, e.g. 'sk'; also the page's `lang`
 * @property {string} name its own name, the same in every language, e.g. 'Slovenčina'
 * @property {() => Promise<{ default: Dictionary, keptInEnglish?: readonly string[] }>} load
 *   its file; keptInEnglish: the keys whose text stays in English on purpose
 * @property {boolean} complete the whole translation is written, so the unit test wants every
 *   key; before that it checks only the keys that are there
 * @property {boolean} offered the user can choose it; only a complete language
 */

/** @type {readonly Language[]} */
export const LANGUAGES = Object.freeze([
  { code: 'en', name: 'English', load: () => import('./en.js'), complete: true, offered: true },
  { code: 'sk', name: 'Slovenčina', load: () => import('./sk.js'), complete: true, offered: true },
  { code: 'cs', name: 'Čeština', load: () => import('./cs.js'), complete: true, offered: true },
  { code: 'de', name: 'Deutsch', load: () => import('./de.js'), complete: true, offered: false },
]);
