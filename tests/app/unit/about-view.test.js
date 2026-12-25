// About screen view (product spec settings.md, "About and feedback"; UX "About
// screen", M101): the card with the name and the version (none when not known), the
// guide card, Feedback (the line, the address as a mailto link, Copy address), the Links
// section only with the pages that exist (opening in a new tab), and the note; no tab
// bar, no More button.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setLanguage } from '../../../app/src/ui/texts.js';
import { aboutView } from '../../../app/src/ui/views/about-view.js';

const ABOUT = {
  version: '2026.12.11',
  mailto: 'mailto:skippovic@gmail.com?subject=Setlist%20feedback',
  address: 'skippovic@gmail.com',
  homepage: '',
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
  assert.match(html, /Free and open source under the MIT license\. Your songs stay on this device unless you share or sync them\./);
  assert.doesNotMatch(html, /tab-bar|open-more/);
});

// Rule: the version is not shown while it is not known.
test('an unknown version is not shown', () => {
  assert.doesNotMatch(view({ version: null }), /about-card__version|Version/);
});

// Rule: the Homepage link shows only when its page exists, opens in a new tab, and there
// is no link to the source code; with no homepage, no Links section.
test('the Links section shows the homepage in a new tab and no source code', () => {
  assert.doesNotMatch(view(), /Homepage|Source code/);
  const one = view({ homepage: 'https://example.org/setlist/' });
  assert.match(one, /<h2[^>]*>Links<\/h2>/);
  assert.match(one, /<a class="link-row" href="https:\/\/example\.org\/setlist\/" target="_blank" rel="noopener noreferrer">.*Homepage/s);
  assert.doesNotMatch(one, /internet connection/);
  assert.doesNotMatch(one, /Source code|github/i);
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

// Rule (M213): the Terms and privacy row is always there, after Homepage, opens the page
// in the same window, with the same icon as Homepage.
test('the Terms and privacy row opens the page in the same window', () => {
  for (const homepage of ['', 'https://example.org/setlist/']) {
    const html = view({ homepage });
    assert.match(html, /<h2[^>]*>Links<\/h2>/);
    const row = html.match(/<a class="link-row" href="terms\/">.*?<\/a>/s)?.[0] ?? '';
    assert.match(row, /Terms and privacy/);
    assert.doesNotMatch(row, /target=|rel=|internet/);
    assert.match(row, /link-row__icon/);
    if (homepage) assert.ok(html.indexOf('Homepage') < html.indexOf('Terms and privacy'));
    // CEO, 2026-12-19: Feedback is the last section, after Links.
    assert.ok(html.indexOf('>Links<') < html.indexOf('>Feedback<'));
    assert.ok(html.indexOf('>Feedback<') < html.indexOf('about-note'));
  }
});

// Rule (user-guide.md, Languages): the pages open in the language the app shows.
test('in Slovak the Terms and privacy row opens the Slovak page', async (context) => {
  context.after(() => setLanguage('en'));
  await setLanguage('sk');
  assert.match(view(), /<a class="link-row" href="terms\/sk">/);
});
