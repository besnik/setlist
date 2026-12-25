// Language (product spec languages.md, "Choosing the language"): the values of the
// device's setting and which language Automatic means. The languages the app offers are
// passed in: their list is in ui/texts/languages.js. Pure logic, no browser APIs.

/** The value that follows the browser; any other value is the code of a language. */
export const AUTOMATIC = 'auto';

/** The language of the source texts, always there. */
const FALLBACK = 'en';

/**
 * The stored choice when it is still one of the values of the setting, else Automatic.
 * @param {string | null} stored
 * @param {readonly string[]} offered the codes of the offered languages
 * @returns {string}
 */
export const languageChoice = (stored, offered) => (stored !== null && offered.includes(stored) ? stored : AUTOMATIC);

/**
 * The language Automatic means: the first of the browser's preferred languages the app
 * offers ('sk-SK' counts as 'sk'), English when there is none.
 * @param {readonly string[]} preferred language tags, the most wanted first
 * @param {readonly string[]} offered the codes of the offered languages
 * @returns {string}
 */
export const automaticLanguage = (preferred, offered) =>
  preferred.map((tag) => tag.toLowerCase().split('-')[0]).find((code) => offered.includes(code)) ?? FALLBACK;
