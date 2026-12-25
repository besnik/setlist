// The check of a dictionary (product spec languages.md, "Checks"), used by
// tests/app/unit/dictionaries.test.js on every language of the app: what is wrong in it
// against the English one, each problem with the language and the key.

import { keysOf } from '../../tools/check-texts.js';

/** @typedef {import('../../app/src/ui/texts/languages.js').Dictionary} Dictionary */

const placeholdersOf = (text) => [...new Set([...text.matchAll(/\{(\w+)\}/g)].map(([, name]) => name))].sort().join(', ');

/** The plural forms a language uses for whole numbers from 0 to 200. */
export function pluralForms(code) {
  const rules = new Intl.PluralRules(code);
  return [...new Set(Array.from({ length: 201 }, (_, count) => rules.select(count)))].sort();
}

/**
 * @param {{ code: string, complete: boolean }} language a language not complete is checked only in the keys it has
 * @param {Dictionary} texts
 * @param {readonly string[]} keptInEnglish the keys left in English on purpose
 * @param {Dictionary} english
 * @returns {string[]}
 */
export function dictionaryProblems({ code, complete }, texts, keptInEnglish, english) {
  const problem = (key, what) => `${code}: '${key}' ${what}`;
  const missing = Object.keys(english).filter((key) => complete && !(key in texts) && !keptInEnglish.includes(key));
  return [
    ...missing.map((key) => problem(key, 'is missing. Translate it, or put it on the list keptInEnglish.')),
    ...keptInEnglish.filter((key) => key in texts).map((key) => problem(key, 'is translated and also on the list keptInEnglish. Keep one.')),
    ...[...new Set([...Object.keys(texts), ...keptInEnglish])].filter((key) => !(key in english)).map((key) => problem(key, 'is not a key of English. Remove it.')),
    ...Object.keys(texts).filter((key) => key in english).flatMap((key) => textProblems(code, texts[key], english[key]).map((what) => problem(key, what))),
  ];
}

/**
 * The keys a dictionary file has twice. Read from its text: an import keeps only the last of the two.
 * @param {string} code
 * @param {string} source the text of the file
 * @returns {string[]}
 */
export function repeatedKeys(code, source) {
  const keys = keysOf(source);
  const repeated = new Set(keys.filter((key, index) => keys.indexOf(key) !== index));
  return [...repeated].map((key) => `${code}: '${key}' is there twice; the last one hides the others. Remove or rename one.`);
}

/** What is wrong with one text; the English one against itself is checked for everything but being the same. */
function textProblems(code, text, english) {
  const problems = [];
  const texts = typeof text === 'string' ? [text] : Object.values(text);
  const englishTexts = typeof english === 'string' ? [english] : Object.values(english);
  if (texts.some((one) => one.trim() === '')) problems.push('has an empty text.');
  if (texts.some((one) => /<[a-z/!]|&#?\w+;/i.test(one))) problems.push('holds HTML. Use a placeholder and tParts.');
  // One form may be the same by chance ("1 setlist"), all of them are a forgotten translation.
  if (code !== 'en' && texts.every((one) => englishTexts.includes(one))) problems.push('is the same as in English. Translate it, or put the key on the list keptInEnglish instead.');

  if (typeof text === 'object' || typeof english === 'object') {
    const forms = typeof text === 'object' ? Object.keys(text).sort() : [];
    const wanted = pluralForms(code);
    if (forms.join() !== wanted.join()) problems.push(`has the plural forms ${forms.join(', ') || 'none'}; the language needs ${wanted.join(', ')}.`);
  }
  for (const [form, one] of typeof text === 'object' ? Object.entries(text) : [['', text]]) {
    const source = typeof english === 'object' ? english[form] ?? english.other : english;
    if (placeholdersOf(one) !== placeholdersOf(source)) problems.push(`has the placeholders [${placeholdersOf(one)}]${form && ` in the form ${form}`}, English has [${placeholdersOf(source)}].`);
  }
  return problems;
}
