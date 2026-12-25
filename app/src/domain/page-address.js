// The addresses of the app's static pages, the guide and Terms and privacy (product spec
// user-guide.md, "Languages"): English at <page>/, another language at <page>/<code>.
// Pure logic, no browser APIs.

/** The languages each page is translated to, besides English (a unit test compares them with the files). */
export const TRANSLATIONS = Object.freeze({
  guide: /** @type {readonly string[]} */ (['sk', 'cs']),
  terms: /** @type {readonly string[]} */ (['sk', 'cs']),
});

/**
 * The address of a page in a language, relative to the app; in English when the page is
 * not translated to it.
 * @param {keyof typeof TRANSLATIONS} page
 * @param {string} language its code
 * @returns {string}
 */
export const pageAddress = (page, language) => `${page}/${TRANSLATIONS[page].includes(language) ? language : ''}`;
