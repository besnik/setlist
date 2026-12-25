// Every page of the user guide, one per language (product spec user-guide.md, M211): its head (language, the same
// strict Content-Security-Policy as the app, search engines, theme), the back link to the
// app, a contents list whose every link leads to a chapter heading on the page, and the
// contact and source code addresses of the app.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

import { FEEDBACK_ADDRESS, SOURCE_CODE_URL } from '../../../app/src/domain/feedback-mail.js';
import english from '../../../app/src/ui/texts/en.js';

const read = (path) => readFileSync(new URL(`../../../app/${path}`, import.meta.url), 'utf8').replace(/<!--.*?-->/gs, '');
const PAGES = readdirSync(new URL('../../../app/guide/', import.meta.url)).filter((name) => name.endsWith('.html'));
const app = read('index.html');

/** One test for each page of the guide: `check` gets the page's HTML and its file name. */
const everyPage = (name, check) => {
  for (const page of PAGES) test(`${page}: ${name}`, () => check(read(`guide/${page}`), page));
};

const attribute = (html, pattern) => pattern.exec(html)?.[1];
const csp = (html) => attribute(html, /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/);

test('the English guide is there, with its title', () => {
  assert.ok(PAGES.includes('index.html'));
  assert.match(read('guide/index.html'), /<title>Setlist user guide<\/title>/);
});

everyPage('the guide says its language and has a title, a description and the canonical address', (guide, page) => {
  // index.html is English at guide/; another language is <language>.html at guide/<language>.
  const language = page === 'index.html' ? 'en' : page.replace('.html', '');
  const address = page === 'index.html' ? '' : language;
  assert.ok(guide.includes(`<html lang="${language}">`), `lang="${language}"`);
  assert.match(guide, /<title>[^<]*Setlist[^<]*<\/title>/);
  const description = attribute(guide, /<meta name="description" content="([^"]+)">/);
  assert.ok(description && description.length > 20 && description.length <= 160, 'a description of up to 160 characters');
  assert.ok(guide.includes(`<link rel="canonical" href="https://setlist.halitestudios.workers.dev/guide/${address}">`), 'the canonical address');
});

everyPage('the guide has the strict Content-Security-Policy of the app, without its network and frames', (guide) => {
  const policy = csp(guide);
  assert.ok(policy, 'a CSP meta tag');
  const directives = (value) => new Map(value.split(';').map((part) => part.trim().split(/\s+/)).map(([name, ...values]) => [name, values.join(' ')]));
  const own = directives(policy);
  const ofApp = directives(csp(app));
  for (const name of ['default-src', 'script-src', 'style-src', 'img-src', 'object-src', 'base-uri', 'form-action']) {
    assert.equal(own.get(name), ofApp.get(name), name);
  }
  assert.ok(!own.has('connect-src') && !own.has('frame-src'), 'the guide talks to no other site and shows no frame');
  assert.ok(guide.indexOf('Content-Security-Policy') < guide.indexOf('<script'), 'the CSP comes before anything it governs');
  assert.doesNotMatch(guide, /<script(?![^>]*\ssrc=)[^>]*>/, 'no inline script');
});

everyPage('the guide follows the chosen theme like the app', (guide) => {
  assert.match(guide, /<meta name="color-scheme" content="light dark">/);
  for (const scheme of ['light', 'dark']) {
    const meta = new RegExp(`<meta name="theme-color" content="#[0-9a-f]+" media="\\(prefers-color-scheme: ${scheme}\\)" data-scheme="${scheme}">`);
    assert.equal(meta.exec(guide)?.[0], meta.exec(app)?.[0], `theme-color ${scheme} as in index.html`);
  }
  assert.match(guide, /<script src="\.\.\/theme-start\.js"><\/script>/);
  for (const sheet of ['../styles/fonts.css', '../styles/tokens.css', '../styles/base.css', 'guide.css']) {
    assert.ok(guide.includes(`<link rel="stylesheet" href="${sheet}">`), sheet);
  }
});

everyPage('the guide starts with Back, which opens the app without its script and goes back with it', (guide) => {
  const main = guide.slice(guide.indexOf('<main'));
  assert.match(main, /^<main class="guide">\s*<a class="guide-back" href="\.\.\/">.*Back<\/a>/s);
  assert.match(guide, /<script src="\.\.\/back-link\.js" defer><\/script>/);
});

everyPage('every contents link leads to a chapter heading of the page, in order', (guide) => {
  const contents = attribute(guide, /<ol class="guide-contents">([\s\S]*?)<\/ol>/);
  assert.ok(contents, 'a contents list');
  const links = [...contents.matchAll(/<a href="#([a-z-]+)">/g)].map((match) => match[1]);
  const chapters = [...guide.matchAll(/<h2 id="([a-z-]+)" class="guide-chapter">/g)].map((match) => match[1]);
  assert.ok(links.length > 0);
  assert.deepEqual(links, chapters, 'one link per chapter, in the order of the page');
  for (const id of chapters) assert.match(id, /^[a-z]+(-[a-z]+)*$/, `${id}: a short English anchor`);
});

// A static page cannot import feedback-mail.js, so it copies its values: this keeps them equal.
everyPage('the guide has the contact address, the e-mail subject and the source code address of the app', (guide) => {
  const mailto = `mailto:${FEEDBACK_ADDRESS}?subject=${encodeURIComponent(english['mail.feedback.subject'])}`;
  assert.ok(guide.includes(`<a href="${mailto}">${FEEDBACK_ADDRESS}</a>`), 'the contact address, with the subject');
  assert.ok(guide.includes(`href="${SOURCE_CODE_URL}/issues"`), 'the issues of the source code repository');
});

everyPage('the guide opens no link of the page in a new tab without saying so', (guide) => {
  for (const [link] of guide.matchAll(/<a\b[^>]*target="_blank"[^>]*>.*?<\/a>/gs)) {
    assert.match(link, /↗/, `${link}: a link to another website says so with ↗`);
  }
});
