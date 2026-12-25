// The Language setting (product spec languages.md, "Choosing the language"; ARCHITECTURE.md,
// "Texts and languages"): shows the app in the stored choice, or in the browser's language
// with Automatic. main.js does so before the first screen; the Settings screen when the
// user chooses, and then draws itself again. The page's `lang` is the language shown.

import { getLanguageChoice, setLanguageChoice } from '../data/settings-repository.js';
import { AUTOMATIC, automaticLanguage, languageChoice } from '../domain/language.js';
import { setLanguage } from './texts.js';
import { LANGUAGES } from './texts/languages.js';

/**
 * What the Settings screen shows.
 * @typedef {object} LanguageSetting
 * @property {string} choice AUTOMATIC or the code of a language
 * @property {string} automatic the code of the language Automatic means now
 * @property {readonly { code: string, name: string }[]} languages the offered ones
 */

/**
 * The setting as it is now.
 * @returns {Promise<LanguageSetting>}
 */
export async function languageSetting() {
  const languages = LANGUAGES.filter(({ offered }) => offered);
  const codes = languages.map(({ code }) => code);
  return {
    choice: languageChoice(await getLanguageChoice(), codes),
    automatic: automaticLanguage(navigator.languages ?? [], codes),
    languages,
  };
}

/**
 * Shows the texts in the chosen language from now on.
 * @returns {Promise<void>}
 */
export async function startLanguage() {
  const { choice, automatic } = await languageSetting();
  document.documentElement.lang = await setLanguage(choice === AUTOMATIC ? automatic : choice);
}

/**
 * Saves the choice and shows it; what is already drawn is drawn again by the caller.
 * @param {string} choice AUTOMATIC or the code of an offered language
 * @returns {Promise<void>}
 */
export async function chooseLanguage(choice) {
  await setLanguageChoice(choice);
  await startLanguage();
}
