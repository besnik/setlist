// About screen view (product spec settings.md, "About and feedback"; UX "About
// screen", M101): the card with the name and the version (none when not known), the
// guide card, Feedback (the line, the address as a mailto link, Copy address), the Links
// section (the homepage in a new tab, the terms in the same window), and the note; no tab
// bar, no More button.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setLanguage } from '../../../app/src/ui/texts.js';
import { aboutView } from '../../../app/src/ui/views/about-view.js';

const ABOUT = {
  version: '2026.12.11',
  mailto: 'mailto:contact@halitestudios.dev?subject=Setlist%20feedback',
  address: 'contact@halitestudios.dev',
};
const view = (changes = {}) => String(aboutView({ ...ABOUT, ...changes }));

test('the screen shows the card, Feedback and the note', () => {
  const html = view();
  assert.match(html, /data-action="back" aria-label="Back"/);
  assert.match(html, /<h1 class="about-card__name"><span class="about-card__play">Play<\/span> Setlist<\/h1>/);
  assert.match(html, /Your songs and setlists, ready for the stage\./);
  assert.match(html, /<p class="about-card__author">Made by Slavomir Hudak · Halite Studios<\/p>/);
  assert.match(html, /<p class="about-card__version">Version 2026\.12\.11<\/p>/);
  assert.match(html, /<h2[^>]*>Feedback<\/h2>/);
  assert.match(html, /If something is missing or not working, write to me\.[^<]*<\/p>\s*<p class="about-contact__address"><a href="mailto:contact@halitestudios\.dev\?subject=Setlist%20feedback" id="about-address">contact@halitestudios\.dev<\/a>/);
  assert.doesNotMatch(html, /Or write to|Send feedback/);
  assert.match(html, /data-action="copy-address"><span class="about-copy__label">Copy address/);
  assert.match(html, /Play it wrong twice, it(?:'|&#39;)s jazz :-\)<br>Break a leg!<\/p>/);
  assert.doesNotMatch(html, /tab-bar|open-more/);
});

// Rule: the version is not shown while it is not known.
test('an unknown version is not shown', () => {
  assert.doesNotMatch(view({ version: null }), /about-card__version|Version/);
});

// Rule: the Homepage row opens the landing page in a new tab, and there is no link to the
// source code.
test('the Links section shows the homepage in a new tab and no source code', () => {
  const html = view();
  assert.match(html, /<h2[^>]*>Links<\/h2>/);
  assert.match(html, /<a class="link-row" href="https:\/\/halitestudios\.dev\/playsetlist\/" target="_blank" rel="noopener noreferrer">.*Homepage/s);
  assert.doesNotMatch(html, /internet connection/);
  assert.doesNotMatch(html, /Source code|github/i);
});

// Rule (M211): the guide card sits between the card of the app and Feedback; it opens the
// guide in the same window: a plain link to guide/, no target.
test('the User guide card opens the guide in the same window', () => {
  const html = view();
  const card = html.match(/<a class="guide-card" href="guide\/">.*?<\/a>/s)?.[0] ?? '';
  assert.match(card, /User guide/);
  assert.match(card, /New here\? Learn how to use Setlist\./);
  assert.doesNotMatch(card, /target=|rel=|internet/);
  assert.ok(html.indexOf('about-card__version') < html.indexOf('guide-card'));
  assert.ok(html.indexOf('guide-card') < html.indexOf('>Feedback<'));
  assert.doesNotMatch(html, /Help and feedback/);
});

// Rule (M213): the Terms and privacy row comes after Homepage and opens the page in the
// same window, with the same icon as Homepage.
test('the Terms and privacy row opens the page in the same window', () => {
  const html = view();
  const row = html.match(/<a class="link-row" href="terms\/">.*?<\/a>/s)?.[0] ?? '';
  assert.match(row, /Terms and privacy/);
  assert.doesNotMatch(row, /target=|rel=|internet/);
  assert.match(row, /link-row__icon/);
  assert.ok(html.indexOf('Homepage') < html.indexOf('Terms and privacy'));
  // CEO, 2026-12-19: Feedback is the last section, after Links.
  assert.ok(html.indexOf('>Links<') < html.indexOf('>Feedback<'));
  assert.ok(html.indexOf('>Feedback<') < html.indexOf('about-note'));
});

// Rules (user-guide.md, Languages; settings.md, About and feedback): the pages open in the
// language the app shows.
test('in Slovak the Homepage and Terms and privacy rows open the Slovak pages', async (context) => {
  context.after(() => setLanguage('en'));
  await setLanguage('sk');
  assert.match(view(), /<a class="link-row" href="https:\/\/halitestudios\.dev\/playsetlist\/sk\/" target="_blank"/);
  assert.match(view(), /<a class="link-row" href="terms\/sk">/);
});

// Rule (T-301): the card ends with the profiles on social networks, each an icon link that
// opens in a new tab and has a name in the language shown; also when the version is not known.
test('the card links the three profiles on social networks', async (context) => {
  context.after(() => setLanguage('en'));
  const links = (html) => [...html.matchAll(/<a class="social-link" href="([^"]+)" target="_blank" rel="noopener noreferrer" aria-label="([^"]+)" title="\2">/g)].map((match) => match.slice(1));
  const html = view({ version: null });
  assert.deepEqual(links(html), [
    ['https://www.youtube.com/@playsetlist', 'Play Setlist on YouTube'],
    ['https://www.instagram.com/playsetlist', 'Play Setlist on Instagram'],
    ['https://www.facebook.com/playsetlist', 'Play Setlist on Facebook'],
  ]);
  assert.ok(html.indexOf('social-links') < html.indexOf('</header>'));
  await setLanguage('sk');
  assert.deepEqual(links(view()).map(([, name]) => name), ['Play Setlist na YouTube', 'Play Setlist na Instagram', 'Play Setlist na Facebook']);
});
