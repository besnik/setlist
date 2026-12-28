// Every page of the user guide, one per language (product spec user-guide.md, M211): its head (language, the same
// strict Content-Security-Policy as the app, search engines, theme), the back link to the
// app, a contents list whose every link leads to a chapter heading on the page, the same
// chapters as in English, the names of buttons and screens as the app shows them, and the
// contact and source code addresses of the app.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { FEEDBACK_ADDRESS, SOURCE_CODE_URL } from '../../../app/src/domain/feedback-mail.js';
import { pagesOf, readPage, textsOf } from '../static-pages.js';

const PAGES = pagesOf('guide');
const ENGLISH = readPage('guide/index.html');
const app = readPage('index.html');
const worker = readFileSync(new URL('../../../app/sw.js', import.meta.url), 'utf8');

// The names in <em> that are in no dictionary: what the app writes the same in every language,
// and the names of the browser and the phone, by the language of the guide.
const SAME_EVERYWHERE = ['ChordPro', 'A−', 'A+'];
const NAMES_OUTSIDE_APP = {
  en: ['Install and create shortcut', 'Install', 'Share', 'Add to Home Screen', 'Open as Web App', 'Next', 'Install Play Setlist'],
  sk: ['Inštalovať a vytvoriť odkaz', 'Inštalovať', 'Zdieľať', 'Pridať na plochu', 'Otvoriť ako webovú apku', 'Ďalej'],
  cs: ['Nainstalovat a vytvořit zástupce', 'Nainstalovat', 'Sdílet', 'Přidat na plochu', 'Otevřít jako webovou aplikaci', 'Další'],
  de: ['Installieren und Verknüpfung erstellen', 'Installieren', 'Teilen', 'Zu Home-Bildschirm hinzufügen', 'Als Web-App öffnen'],
};

/** One test for each page of the guide: `check` gets the page's HTML and the page. */
const everyPage = (name, check) => {
  for (const page of PAGES) test(`${page.path}: ${name}`, () => check(page.html, page));
};

const attribute = (html, pattern) => pattern.exec(html)?.[1];
const csp = (html) => attribute(html, /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/);

test('the English guide is there, with its title', () => {
  assert.match(ENGLISH, /<title>Play Setlist user guide<\/title>/);
});

everyPage('the guide says its language and has a title, a description and the canonical address', (guide, { language, canonical }) => {
  assert.ok(guide.includes(`<html lang="${language}">`), `lang="${language}"`);
  assert.match(guide, /<title>[^<]*Play Setlist[^<]*<\/title>/);
  const description = attribute(guide, /<meta name="description" content="([^"]+)">/);
  assert.ok(description && description.length > 20 && description.length <= 160, 'a description of up to 160 characters');
  assert.ok(guide.includes(`<link rel="canonical" href="${canonical}">`), 'the canonical address');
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

everyPage('the guide starts with Back, which opens the app without its script and goes back with it', async (guide, { language }) => {
  const main = guide.slice(guide.indexOf('<main'));
  const back = attribute(main, /^<main class="guide">\s*(?:<div class="guide-top">\s*)?<a class="guide-back" href="\.\.\/"><svg.*?<\/svg>([^<]*)<\/a>/s);
  assert.equal(back, (await textsOf(language))['common.back']);
  assert.match(guide, /<script src="\.\.\/page-top\.js" defer><\/script>/);
});

/** The anchors of the chapters, in the order of the page. */
const chaptersOf = (html) => [...html.matchAll(/<h2 id="([^"]+)" class="guide-chapter">/g)].map((match) => match[1]);

everyPage('every contents link leads to a chapter heading of the page, in order', (guide) => {
  const contents = attribute(guide, /<ol class="guide-contents">([\s\S]*?)<\/ol>/);
  assert.ok(contents, 'a contents list');
  const links = [...contents.matchAll(/<a href="#([a-z-]+)">/g)].map((match) => match[1]);
  const chapters = chaptersOf(guide);
  assert.ok(links.length > 0);
  assert.deepEqual(links, chapters, 'one link per chapter, in the order of the page');
  for (const id of chapters) assert.match(id, /^[a-z]+(-[a-z]+)*$/, `${id}: a short English anchor`);
});

// Rule (Contents): the anchors stay the same in every language, so a link to a chapter works in each.
everyPage('the guide has the chapters of the English one, in the same order', (guide) => {
  assert.deepEqual(chaptersOf(guide), chaptersOf(ENGLISH));
});

// Rule (Look): a picture is the same drawing in every language; only its text is translated.
everyPage('the pictures are those of the English guide, with the names from the steps', (guide) => {
  const pictures = (html) => html.match(/<svg class="guide-picture"[\s\S]*?<\/svg>/g) ?? [];
  const drawing = (picture) => picture.replace(/(<text[^>]*>)[^<]*/g, '$1');
  assert.ok(pictures(guide).length > 0);
  assert.deepEqual(pictures(guide).map(drawing), pictures(ENGLISH).map(drawing));
  const names = new Set([...guide.matchAll(/<em>(.*?)<\/em>/g)].map((match) => match[1]));
  for (const [, text] of pictures(guide).join('').matchAll(/<text[^>]*>([^<]*)/g)) {
    assert.ok(names.has(text) || /^(?:play ?)?setlist/i.test(text), `${text}: a name in a picture is written in its step too`);
  }
});

// Rule (Contents): the guide names buttons and screens exactly as the app shows them.
everyPage('every name in italics is a text of the app in the language of the guide', async (guide, { language }) => {
  const texts = Object.values(await textsOf(language)).flatMap((text) => (typeof text === 'string' ? [text] : Object.values(text)));
  const shown = new Set(texts.map(asShown));
  const names = [...guide.matchAll(/<em>(.*?)<\/em>/gs)].flatMap(([, name]) => name.split(' → '));
  const unknown = [...new Set(names)].filter((name) => !shown.has(name.replace(/\d+/g, '#')));
  assert.deepEqual(unknown.sort(), [...SAME_EVERYWHERE, ...(NAMES_OUTSIDE_APP[language] ?? [])].sort(),
    'write the name as the app shows it; a name of the browser or the phone goes to NAMES_OUTSIDE_APP');
});

/** A text of the app as the guide may write it: with the cloud's name, any numbers (#), and without a place at its end ("Follow · 3/12"). */
const asShown = (text) => text.split(' · {')[0].replaceAll('{cloud}', 'Google Drive').replace(/\{\w+\}/g, '#');

// A static page cannot import feedback-mail.js, so it copies its values: this keeps them equal.
everyPage('the guide has the contact address, the e-mail subject and the source code address of the app', async (guide, { language }) => {
  const mailto = `mailto:${FEEDBACK_ADDRESS}?subject=${encodeURIComponent(String((await textsOf(language))['mail.feedback.subject']))}`;
  assert.ok(guide.includes(`<a href="${mailto}">${FEEDBACK_ADDRESS}</a>`), 'the contact address, with the subject');
  assert.ok(guide.includes(`href="${SOURCE_CODE_URL}/issues"`), 'the issues of the source code repository');
});

everyPage('the guide opens no link of the page in a new tab without saying so', (guide) => {
  for (const [link] of guide.matchAll(/<a\b[^>]*target="_blank"[^>]*>.*?<\/a>/gs)) {
    assert.match(link, /↗/, `${link}: a link to another website says so with ↗`);
  }
});

everyPage('the service worker stores the page', (_, { path }) => {
  assert.ok(worker.includes(`\n  '${path}',\n`), path);
});
