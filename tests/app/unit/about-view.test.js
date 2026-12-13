// About screen view (product spec settings.md, "About and feedback"; UX "About
// screen", M101): the card with the name and the version (none when not known), Help
// and feedback (the line, the address as a mailto link, Copy address), the Links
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
  documentation: '',
  sourceCode: '',
};
const view = (changes = {}) => String(aboutView({ ...ABOUT, ...changes }));

test('the screen shows the card, Help and feedback and the note', () => {
  const html = view();
  assert.match(html, /data-action="back" aria-label="Back"/);
  assert.match(html, /<h1 class="about-card__name">Setlist<\/h1>/);
  assert.match(html, /Your songs and setlists, ready for the stage\./);
  assert.match(html, /<p class="about-card__author">Made by Slavomir Hudak · Halite Studios<\/p>/);
  assert.match(html, /<p class="about-card__version">Version 2026\.12\.11<\/p>/);
  assert.match(html, /<h2[^>]*>Help and feedback<\/h2>/);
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

// Rule: a link shows only when its page exists, in the order Homepage, Documentation,
// Source code; with none, no Links section.
test('the Links section shows only the pages that exist, each opening in a new tab', () => {
  assert.doesNotMatch(view(), /Links|Homepage|Documentation|Source code/);
  const one = view({ sourceCode: 'https://github.com/besnik/setlist' });
  assert.match(one, /<h2[^>]*>Links<\/h2>/);
  assert.doesNotMatch(one, /Homepage|Documentation/);
  assert.match(one, /<a class="link-row" href="https:\/\/github\.com\/besnik\/setlist" target="_blank" rel="noopener noreferrer">.*Source code.*Needs an internet connection/s);
  const all = view({ homepage: 'https://example.org/', documentation: 'https://example.org/guide', sourceCode: 'https://example.org/code' });
  assert.ok(all.indexOf('Homepage') < all.indexOf('Documentation'));
  assert.ok(all.indexOf('Documentation') < all.indexOf('Source code'));
});
