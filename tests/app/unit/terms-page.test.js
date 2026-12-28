// Every page Terms and privacy, one per language (product spec terms-and-privacy.md, M213): its
// head (language, title, canonical address, the guide's strict Content-Security-Policy, theme),
// the back link to the app, the sections of the English page and no contact; links to other
// sites say so with ↗. What depends on the words is checked on the English page only.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { pageAddress } from '../../../app/src/domain/page-address.js';
import { pagesOf, readPage, textsOf } from '../static-pages.js';

const PAGES = pagesOf('terms');
const ENGLISH = readPage('terms/index.html');
const guide = readPage('guide/index.html');
const worker = readFileSync(new URL('../../../app/sw.js', import.meta.url), 'utf8');

const attribute = (html, pattern) => pattern.exec(html)?.[1];
const sectionsOf = (html) => [...html.matchAll(/<h2 id="([^"]+)" class="guide-chapter">/g)].map((match) => match[1]);

/** One test for each page of the folder: `check` gets the page's HTML and the page. */
const everyPage = (name, check) => {
  for (const page of PAGES) test(`${page.path}: ${name}`, () => check(page.html, page));
};

test('the English page is there, with its title and the heading of the privacy part', () => {
  assert.match(ENGLISH, /<title>Terms and privacy · Play Setlist<\/title>/);
  assert.match(ENGLISH, /<h2 id="privacy" class="guide-chapter">Privacy<\/h2>/);
});

everyPage('the page says its language and has a title, a description and the canonical address', (terms, { language, canonical }) => {
  assert.ok(terms.includes(`<html lang="${language}">`), `lang="${language}"`);
  assert.match(terms, /<title>[^<]+ · Play Setlist<\/title>/);
  const description = attribute(terms, /<meta name="description" content="([^"]+)">/);
  assert.ok(description && description.length > 20 && description.length <= 160, 'a description of up to 160 characters');
  assert.ok(terms.includes(`<link rel="canonical" href="${canonical}">`), 'the canonical address');
});

everyPage('the page has the same Content-Security-Policy and theme head as the guide, and no inline script', (terms) => {
  const head = (html, pattern) => pattern.exec(html)?.[0];
  assert.ok(head(terms, /<meta http-equiv="Content-Security-Policy"[^>]+>/));
  assert.equal(head(terms, /<meta http-equiv="Content-Security-Policy"[^>]+>/), head(guide, /<meta http-equiv="Content-Security-Policy"[^>]+>/));
  for (const scheme of ['light', 'dark']) {
    const meta = new RegExp(`<meta name="theme-color"[^>]+data-scheme="${scheme}">`);
    assert.equal(head(terms, meta), head(guide, meta), scheme);
  }
  assert.match(terms, /<script src="\.\.\/theme-start\.js"><\/script>/);
  assert.ok(terms.includes('<link rel="stylesheet" href="../guide/guide.css">'));
  assert.doesNotMatch(terms, /<script(?![^>]*\ssrc=)[^>]*>/);
});

everyPage('the page starts with Back and has the sections of the English one, no contact', async (terms, { language }) => {
  const back = attribute(terms.slice(terms.indexOf('<main')), /^<main class="guide">\s*(?:<div class="guide-top">\s*)?<a class="guide-back" href="\.\.\/"><svg.*?<\/svg>([^<]*)<\/a>/s);
  assert.equal(back, (await textsOf(language))['common.back']);
  assert.match(terms, /<script src="\.\.\/page-top\.js" defer><\/script>/);
  assert.deepEqual(sectionsOf(terms), sectionsOf(ENGLISH));
  // Plain rules only (CEO, 2026-12-19): no author line and no contact; those are elsewhere.
  assert.doesNotMatch(terms, /mailto:|Contact|Hudak|hobby/);
});

test('the privacy part says that sync reads the e-mail address of the Google account', () => {
  assert.match(ENGLISH, /<li>If you connect Google Drive,[^\n]*reads the e-mail address of your Google account/);
});

test('the page speaks in the third person', () => {
  const text = ENGLISH.slice(ENGLISH.indexOf('<main')).replace(/<[^>]*>/g, ' ');
  assert.doesNotMatch(text, /\b(I|me|my|mine|we|us|our|ours)\b/i);
});

everyPage('a link to another website opens in a new tab and says so with ↗', (terms) => {
  const external = [...terms.matchAll(/<a\b[^>]*href="https?:[^>]*>.*?<\/a>/gs)].map((match) => match[0]);
  assert.ok(external.length >= 2, 'Cloudflare and Google');
  for (const link of external) {
    assert.match(link, /target="_blank" rel="noopener"/, link);
    assert.match(link, /↗/, link);
  }
});

// Rule (Contents): the names of buttons are those of the app in the language of the page.
everyPage('every name in italics is a text of the app in the language of the page', async (terms, { language }) => {
  const shown = Object.values(await textsOf(language));
  const names = [...terms.matchAll(/<em>(.*?)<\/em>/gs)].map((match) => match[1]);
  assert.ok(names.length > 0);
  for (const name of names) assert.ok(shown.includes(name), name);
});

// Rule (Languages): one date for every version, written the way of its language.
everyPage('Last updated is the date of the English page', (terms, { language }) => {
  const line = (html) => attribute(html, /<p class="guide-lede">([^<]+)<\/p>/) ?? '';
  const english = /^Last updated (\d+ \w+ \d{4})$/.exec(line(ENGLISH))?.[1];
  assert.ok(english, 'the date of the English page');
  const written = new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : language, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${english} UTC`));
  assert.ok(line(terms).endsWith(` ${written}`), `${line(terms)}: ${written}`);
});

// Rule (user-guide.md, Languages): a link between the two pages keeps the language.
for (const { path, html, language } of pagesOf('guide')) {
  test(`${path} links the page in its language`, async () => {
    const link = `<a href="../${pageAddress('terms', language)}">${(await textsOf(language))['about.terms']}</a>`;
    assert.ok(html.includes(link), link);
  });
}

everyPage('the service worker stores the page', (_, { path }) => {
  assert.ok(worker.includes(`\n  '${path}',\n`), path);
});
