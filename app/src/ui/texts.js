// The texts of the app in the language shown (product spec languages.md, ADR P-0017):
// every text for the user is a key of ui/texts/en.js, asked for with `t`, or with `tParts`
// when a piece of the sentence is HTML (a link, bold text). A text missing in the language
// shown is in English. The language shown is the only state of this module.
//
// A text is asked for while something is drawn, never when a module loads: a constant would
// keep the language the app started with. The key is written out in the call, so the
// project check finds unknown and unused ones.

import { html } from './html.js';
import { log } from './log.js';
import english from './texts/en.js';
import { LANGUAGES } from './texts/languages.js';

/** @typedef {import('./texts/languages.js').Dictionary} Dictionary */

/** A dictionary with the plural rules of its language and the locale of its dates: English writes the day before the month, as in Britain. */
const shownAs = (/** @type {string} */ code, /** @type {Dictionary} */ texts) => ({ code, texts, plurals: new Intl.PluralRules(code), dates: code === 'en' ? 'en-GB' : code });

const ENGLISH = shownAs('en', english);
let shown = ENGLISH;
let lastRequest = 0;

/**
 * The text of a key, its placeholders filled in.
 * @param {string} key
 * @param {Record<string, string | number>} [values] by placeholder; `count` also chooses the plural form
 * @returns {string}
 */
export function t(key, values = {}) {
  return partsOf(key, values).join('');
}

/**
 * The same for a sentence with pieces of HTML: tParts('x.help', { link: html`<a …>…</a>` }).
 * The text and every value that is no `html` template are escaped.
 * @param {string} key
 * @param {Record<string, unknown>} pieces by placeholder
 */
export function tParts(key, pieces) {
  return html`${partsOf(key, pieces)}`;
}

/**
 * A date or a time as the language shown writes it, in the device's time zone. The lines
 * of the app are in ui/wording/day-time.js.
 * @param {Date} date
 * @param {Intl.DateTimeFormatOptions} options
 * @returns {string}
 */
export const dateText = (date, options) => new Intl.DateTimeFormat(shown.dates, options).format(date);

/**
 * Shows the app in a language from now on: loads its dictionary, or English when that fails.
 * What is already drawn stays; the caller draws it again. Of two quick calls the later one
 * wins, also when its dictionary comes first.
 * @param {string} code
 * @param {readonly import('./texts/languages.js').Language[]} [languages] a test passes its own
 * @returns {Promise<string>} the code of the language shown
 */
export async function setLanguage(code, languages = LANGUAGES) {
  const request = ++lastRequest;
  let next = ENGLISH;
  try {
    const language = languages.find((one) => one.code === code);
    if (!language) throw new Error(`No language '${code}'`);
    next = shownAs(code, (await language.load()).default);
  } catch (error) {
    // Any failure to load it: the app must start, in English at worst.
    log.warn(`Could not load the texts of '${code}', showing English`, error);
  }
  if (request === lastRequest) shown = next;
  return shown.code;
}

/** The code of the language shown. */
export const languageShown = () => shown.code;

/** The text of a key cut at its placeholders, with the values in their places. */
function partsOf(key, values) {
  const text = formOf(shown, key, values.count) ?? formOf(ENGLISH, key, values.count);
  if (text === undefined) {
    // A mistake the project check finds; the key is better than stopping in the middle of a gig.
    log.error(`No English text for '${key}'`);
    return [key];
  }
  // With the group in the pattern, split gives the names of the placeholders at the odd places.
  return text.split(/\{(\w+)\}/).map((part, index) => {
    if (index % 2 === 0) return part;
    if (values[part] !== undefined) return values[part];
    log.error(`No value for {${part}} of '${key}'`);
    return `{${part}}`;
  });
}

/** The text of a key in one dictionary, in the plural form of the count; undefined when it is missing. */
function formOf({ texts, plurals }, key, count) {
  const text = texts[key];
  return typeof text === 'object' ? text[plurals.select(count)] : text;
}
