// Search engines (product spec environments.md, "Search engines (M103)"): index.html says what
// the app is and names its official address, so the same app at another address is not listed
// twice. Until the switch of prod (T-133) the official address is the GitHub Pages one.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../../../app/index.html', import.meta.url), 'utf8')
  .replace(/<!--.*?-->/gs, '');

test('index.html has a description', () => {
  const match = /<meta name="description" content="([^"]+)">/.exec(html);
  assert.ok(match, 'no <meta name="description">');
  assert.ok(match[1].length > 20 && match[1].length <= 160, 'description should be a sentence of up to 160 characters');
});

test('index.html names the official address as canonical', () => {
  assert.match(html, /<link rel="canonical" href="https:\/\/besnik\.github\.io\/setlist\/app\/">/);
});
