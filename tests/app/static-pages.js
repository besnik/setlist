// The static pages of the app, the guide and Terms and privacy (product specs user-guide.md,
// "Languages", and terms-and-privacy.md, "Language"): one file per language in a folder, read
// for their unit tests. A page of a new language joins them without any change here.

import { readdirSync, readFileSync } from 'node:fs';

import english from '../../app/src/ui/texts/en.js';
import { LANGUAGES } from '../../app/src/ui/texts/languages.js';

/** The text of a file of app/, without its HTML comments. */
export const readPage = (/** @type {string} */ path) => readFileSync(new URL(`../../app/${path}`, import.meta.url), 'utf8').replace(/<!--.*?-->/gs, '');

/**
 * The pages of a folder: index.html is English at <folder>/, another language is <code>.html at <folder>/<code>.
 * @param {string} folder
 * @returns {{ path: string, html: string, language: string, canonical: string }[]}
 */
export const pagesOf = (folder) => readdirSync(new URL(`../../app/${folder}/`, import.meta.url)).filter((name) => name.endsWith('.html')).map((name) => {
  const path = `${folder}/${name}`;
  const code = name === 'index.html' ? '' : name.replace('.html', '');
  return { path, html: readPage(path), language: code || 'en', canonical: `https://setlist.halitestudios.workers.dev/${folder}/${code}` };
});

/**
 * The texts the app shows in a language: its dictionary, English where a text is missing.
 * @param {string} code
 * @returns {Promise<import('../../app/src/ui/texts/languages.js').Dictionary>}
 */
export async function textsOf(code) {
  const language = LANGUAGES.find((one) => one.code === code);
  if (!language) throw new Error(`A page is in '${code}', which is no language of the app (app/src/ui/texts/languages.js)`);
  return { ...english, ...(await language.load()).default };
}
