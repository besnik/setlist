// About screen view (product spec settings.md, "About and feedback"; UX "About
// screen", M101): the card with the name and the version (none when not known), Send
// feedback as a mailto link row, the address with Copy address, the Links section only
// with the pages that exist (opening in a new tab), and the note; no tab bar, no More button.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aboutView } from '../../../app/src/ui/views/about-view.js';

const ABOUT = { version: '2026.12.11', mailto: 'mailto:feedback@example.com?subject=Setlist%20feedback', address: 'feedback@example.com', homepage: '', documentation: '' };
const view = (changes = {}) => String(aboutView({ ...ABOUT, ...changes }));

test('the screen shows the card, Send feedback, the address and the note', () => {
  const html = view();
  assert.match(html, /data-action="back" aria-label="Back"/);
  assert.match(html, /<h1 class="about-card__name">Setlist<\/h1>/);
  assert.match(html, /Your songs and setlists, ready for the stage\./);
  assert.match(html, /<p class="about-card__version">Version 2026\.12\.11<\/p>/);
  assert.match(html, /<h2[^>]*>Help and feedback<\/h2>/);
  assert.match(html, /<a class="link-row" href="mailto:feedback@example\.com\?subject=Setlist%20feedback">/);
  assert.match(html, /Send feedback<\/span><span class="link-row__note">A problem, a question or an idea\./);
  assert.match(html, /Or write to/);
  assert.match(html, /id="about-address">feedback@example\.com</);
  assert.match(html, /data-action="copy-address"><span class="about-copy__label">Copy address/);
  assert.match(html, /Free and open source under the MIT license\. No account and no tracking: your songs stay on this device\./);
  assert.doesNotMatch(html, /tab-bar|open-more/);
});

// Rule: the version is not shown while it is not known.
test('an unknown version is not shown', () => {
  assert.doesNotMatch(view({ version: null }), /about-card__version|Version/);
});

// Rule: a link shows only when its page exists; with none, no Links section.
test('the Links section shows only the pages that exist, each opening in a new tab', () => {
  assert.doesNotMatch(view(), /Links|Homepage|Documentation/);
  const one = view({ documentation: 'https://example.org/guide' });
  assert.match(one, /<h2[^>]*>Links<\/h2>/);
  assert.doesNotMatch(one, /Homepage/);
  assert.match(one, /<a class="link-row" href="https:\/\/example\.org\/guide" target="_blank" rel="noopener noreferrer">.*Documentation.*Needs an internet connection/s);
  const both = view({ homepage: 'https://example.org/', documentation: 'https://example.org/guide' });
  assert.ok(both.indexOf('Homepage') < both.indexOf('Documentation'));
});
