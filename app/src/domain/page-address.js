// The addresses of the pages in a language: the app's static pages, the guide and Terms and
// privacy (product spec user-guide.md, "Languages"): English at <page>/, another language at
// <page>/<code>; and the homepage, the landing page on the studio website (landing-page.md,
// "Languages"): English at its address, another language in the folder <code>/ below it.
// Pure logic, no browser APIs.

/** The homepage in English: the Setlist landing page (M212). */
export const HOMEPAGE_URL = 'https://www.halitestudios.workers.dev/setlist/';

/** The languages each page is translated to, besides English (a unit test compares the app's own pages with the files; the homepage lives in the repository halite-studios). */
export const TRANSLATIONS = Object.freeze({
  guide: /** @type {readonly string[]} */ (['sk', 'cs', 'de']),
  terms: /** @type {readonly string[]} */ (['sk', 'cs', 'de']),
  homepage: /** @type {readonly string[]} */ (['sk', 'cs', 'de']),
});

/**
 * The code of the language in the address of a page; '' for English, also when the page is
 * not translated to the language.
 * @param {keyof typeof TRANSLATIONS} page
 * @param {string} language its code
 */
const codeInAddress = (page, language) => (TRANSLATIONS[page].includes(language) ? language : '');

/**
 * The address of a static page of the app in a language, relative to the app; in English
 * when the page is not translated to it.
 * @param {'guide' | 'terms'} page
 * @param {string} language its code
 * @returns {string}
 */
export const pageAddress = (page, language) => `${page}/${codeInAddress(page, language)}`;

/**
 * The full address of the homepage in a language, in English when it is not translated to it.
 * @param {string} language its code
 * @returns {string}
 */
export function homepageAddress(language) {
  const code = codeInAddress('homepage', language);
  return code ? `${HOMEPAGE_URL}${code}/` : HOMEPAGE_URL;
}
