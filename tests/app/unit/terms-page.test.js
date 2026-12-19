// The Terms and privacy page (product spec terms-and-privacy.md, M213): its head (language,
// title, canonical address, the guide's strict Content-Security-Policy, theme), the back
// link to the app, the privacy anchor and the contact; links to other sites say so with ↗.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FEEDBACK_ADDRESS, FEEDBACK_SUBJECT } from '../../../app/src/domain/feedback-mail.js';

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

test('the page starts with Back to Setlist and has the privacy anchor and the contact', () => {
  assert.match(terms.slice(terms.indexOf('<main')), /^<main class="guide">\s*<a class="guide-back" href="\.\.\/">.*Back to Setlist<\/a>/s);
  assert.match(terms, /<h2 id="privacy" class="guide-chapter">Privacy<\/h2>/);
  const link = attribute(terms, /<a href="(mailto:[^"]+)">/);
  assert.equal(link, ['mailto:', FEEDBACK_ADDRESS, '?subject=', encodeURIComponent(FEEDBACK_SUBJECT)].join(''), 'the contact address of the app');
  assert.ok(terms.includes(`>${FEEDBACK_ADDRESS}</a>`));
});

test('a link to another website opens in a new tab and says so with ↗', () => {
  const external = [...terms.matchAll(/<a\b[^>]*href="https?:[^>]*>.*?<\/a>/gs)].map((match) => match[0]);
  assert.ok(external.length >= 3, 'Cloudflare, Google and the licence');
  for (const link of external) {
    assert.match(link, /target="_blank" rel="noopener"/, link);
    assert.match(link, /↗/, link);
  }
});

test('the guide links the page and the service worker stores it', () => {
  assert.match(guide, /<a href="\.\.\/terms\/">Terms and privacy<\/a>/);
  assert.match(worker, /^ {2}'terms\/index\.html',$/m);
});
