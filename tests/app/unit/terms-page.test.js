// The Terms and privacy page (product spec terms-and-privacy.md, M213): its head (language,
// title, canonical address, the guide's strict Content-Security-Policy, theme), the back
// link to the app, the privacy anchor and no contact; links to other sites say so with ↗.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../../../app/${path}`, import.meta.url), 'utf8').replace(/<!--.*?-->/gs, '');
const terms = read('terms/index.html');
const guide = read('guide/index.html');
const worker = readFileSync(new URL('../../../app/sw.js', import.meta.url), 'utf8');

const attribute = (html, pattern) => pattern.exec(html)?.[1];

test('the page says its language and has a title, a description and the canonical address', () => {
  assert.match(terms, /<html lang="en">/);
  assert.match(terms, /<title>Terms and privacy · Setlist<\/title>/);
  const description = attribute(terms, /<meta name="description" content="([^"]+)">/);
  assert.ok(description && description.length > 20 && description.length <= 160, 'a description of up to 160 characters');
  assert.match(terms, /<link rel="canonical" href="https:\/\/setlist\.halitestudios\.workers\.dev\/terms\/">/);
});

test('the page has the same Content-Security-Policy and theme head as the guide, and no inline script', () => {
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

test('the page starts with Back and has the privacy anchor, no contact', () => {
  assert.match(terms.slice(terms.indexOf('<main')), /^<main class="guide">\s*<a class="guide-back" href="\.\.\/">.*Back<\/a>/s);
  assert.match(terms, /<script src="\.\.\/back-link\.js" defer><\/script>/);
  assert.match(terms, /<h2 id="privacy" class="guide-chapter">Privacy<\/h2>/);
  // Plain rules only (CEO, 2026-12-19): no author line and no contact; those are elsewhere.
  assert.doesNotMatch(terms, /mailto:|Contact|Hudak|hobby/);
});

test('the privacy part says that sync reads the e-mail address of the Google account', () => {
  assert.match(terms, /<li>If you connect Google Drive,[^\n]*reads the e-mail address of your Google account/);
});

test('the page speaks in the third person', () => {
  const text = terms.slice(terms.indexOf('<main')).replace(/<[^>]*>/g, ' ');
  assert.doesNotMatch(text, /\b(I|me|my|mine|we|us|our|ours)\b/i);
});

test('a link to another website opens in a new tab and says so with ↗', () => {
  const external = [...terms.matchAll(/<a\b[^>]*href="https?:[^>]*>.*?<\/a>/gs)].map((match) => match[0]);
  assert.ok(external.length >= 2, 'Cloudflare and Google');
  for (const link of external) {
    assert.match(link, /target="_blank" rel="noopener"/, link);
    assert.match(link, /↗/, link);
  }
});

test('the guide links the page and the service worker stores it', () => {
  assert.match(guide, /<a href="\.\.\/terms\/">Terms and privacy<\/a>/);
  assert.match(worker, /^ {2}'terms\/index\.html',$/m);
});
