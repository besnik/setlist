// About screen view (product spec settings.md, "About and feedback"; UX "About
// screen", M101): the card with the name and the version (none when not known), the
// guide card, Feedback (the line, the address as a mailto link, Copy address), the Links
// section only with the pages that exist (opening in a new tab), and the note; no tab
// bar, no More button.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aboutView } from '../../../app/src/ui/views/about-view.js';

const ABOUT = {
  version: '2026.12.11',
  mailto: 'mailto:skippovic@gmail.com?subject=Setlist%20feedback',
  address: 'skippovic@gmail.com',
  homepage: '',
  sourceCode: '',
};
const view = (changes = {}) => String(aboutView({ ...ABOUT, ...changes }));

test('the screen shows the card, Feedback and the note', () => {
  const html = view();
  assert.match(html, /data-action="back" aria-label="Back"/);
  assert.match(html, /<h1 class="about-card__name">Setlist<\/h1>/);
  assert.match(html, /Your songs and setlists, ready for the stage\./);
  assert.match(html, /<p class="about-card__author">Made by Slavomir Hudak · Halite Studios<\/p>/);
  assert.match(html, /<p class="about-card__version">Version 2026\.12\.11<\/p>/);
  assert.match(html, /<h2[^>]*>Feedback<\/h2>/);
  assert.match(html, /A problem, a question or an idea:<\/p>\s*<p class="about-contact__address"><a href="mailto:skippovic@gmail\.com\?subject=Setlist%20feedback" id="about-address">skippovic@gmail\.com<\/a>/);
  assert.doesNotMatch(html, /Or write to|Send feedback/);
  assert.match(html, /data-action="copy-address"><span class="about-copy__label">Copy address/);
  assert.match(html, /Free and open source under the MIT license\. No account and no tracking: your songs stay on this device\./);
  assert.doesNotMatch(html, /tab-bar|open-more/);
});

// Rule: the version is not shown while it is not known.
test('an unknown version is not shown', () => {
  assert.doesNotMatch(view({ version: null }), /about-card__version|Version/);
});

// Rule: a link shows only when its page exists, in the order Homepage, Source code;
// with none, no Links section.
test('the Links section shows only the pages that exist, each opening in a new tab', () => {
  assert.doesNotMatch(view(), /Links|Homepage|Source code/);
  const one = view({ sourceCode: 'https://github.com/besnik/setlist' });
  assert.match(one, /<h2[^>]*>Links<\/h2>/);
  assert.doesNotMatch(one, /Homepage|Documentation/);
  assert.match(one, /<a class="link-row" href="https:\/\/github\.com\/besnik\/setlist" target="_blank" rel="noopener noreferrer">.*Source code.*Needs an internet connection/s);
  const all = view({ homepage: 'https://example.org/', sourceCode: 'https://example.org/code' });
  assert.ok(all.indexOf('Homepage') < all.indexOf('Source code'));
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
