// The languages of the static pages, the guide and Terms and privacy (product spec
// user-guide.md, "Languages" and "Search engines"): the address of a page in a language, the
// language switch and the links for search engines. A page of a new language joins without
// any change here. What the switch does to Back: e2e/about.spec.js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { HOMEPAGE_URL, TRANSLATIONS, homepageAddress, pageAddress } from '../../../app/src/domain/page-address.js';
import { flag } from '../../../app/src/ui/components/flag.js';
import { LANGUAGES } from '../../../app/src/ui/texts/languages.js';
import { pagesOf, textsOf } from '../static-pages.js';

const FOLDERS = /** @type {const} */ (['guide', 'terms']);
const ORDER = LANGUAGES.map(({ code }) => code);
const nameOf = (code) => LANGUAGES.find((one) => one.code === code)?.name;
/** The pages of a folder in the order of the languages of the app. */
const orderedPagesOf = (folder) => pagesOf(folder).sort((one, other) => ORDER.indexOf(one.language) - ORDER.indexOf(other.language));

// `xx` is a code no language has, so a new language of the app never breaks these two tests.
test('the address of a page is that of its language, English when it is not translated', () => {
  assert.equal(pageAddress('terms', 'sk'), 'terms/sk');
  assert.equal(pageAddress('terms', 'en'), 'terms/');
  assert.equal(pageAddress('terms', 'xx'), 'terms/');
});

// Rule (settings.md, About and feedback; landing-page.md, Languages): the homepage is the
// landing page in the language shown, each language in its own folder (with the final slash,
// so no redirect).
test('the address of the homepage is that of its language, English when it is not translated', () => {
  assert.equal(homepageAddress('en'), 'https://halitestudios.dev/playsetlist/');
  assert.equal(homepageAddress('sk'), 'https://halitestudios.dev/playsetlist/sk/');
  assert.equal(homepageAddress('cs'), 'https://halitestudios.dev/playsetlist/cs/');
  assert.equal(homepageAddress('de'), 'https://halitestudios.dev/playsetlist/de/');
  assert.equal(homepageAddress('xx'), 'https://halitestudios.dev/playsetlist/');
});

// page-top.js is a classic script and cannot import the address; without the same host, Back
// on a page opened from the landing page would open the app.
test('page-top.js knows the host of the homepage', () => {
  const script = readFileSync(new URL('../../../app/page-top.js', import.meta.url), 'utf8');
  assert.ok(script.includes(`hostname === '${new URL(HOMEPAGE_URL).hostname}'`));
});

for (const folder of FOLDERS) {
  const pages = orderedPagesOf(folder);
  const languages = pages.map(({ language }) => language);

  test(`${folder}/: the app knows every translation that has a file, and no other`, () => {
    assert.deepEqual(['en', ...TRANSLATIONS[folder]], languages);
  });

  for (const { path, html, language } of pages) {
    test(`${path}: the switch has every language of the page, the one shown marked`, async () => {
      if (pages.length === 1) return assert.doesNotMatch(html, /guide-languages/, 'one language: no switch');
      const shown = nameOf(language);
      const links = languages.map((code) => `<li><a href="${code === 'en' ? './' : code}" hreflang="${code}" lang="${code}"${code === language ? ' aria-current="page"' : ''}>${flag(code)}${nameOf(code)}</a></li>`);
      const expected = `<details class="guide-languages"><summary aria-label="${(await textsOf(language))['settings.language']}: ${shown}">${flag(language)}${shown}</summary><ul>${links.join('')}</ul></details>`;
      const found = /<details class="guide-languages">.*?<\/details>/s.exec(html)?.[0].replace(/\n\s*/g, '');
      assert.equal(found, expected);
    });

    test(`${path}: names every language of the page for search engines`, () => {
      const links = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)].map(([, code, href]) => [code, href]);
      const expected = pages.map((page) => [page.language, page.canonical]);
      assert.deepEqual(links, pages.length === 1 ? [] : [...expected, ['x-default', pages[0].canonical]]);
    });
  }
}
