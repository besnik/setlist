// The website root of GitHub Pages (site/index.html). site/ is published only to
// GitHub Pages, not by the dev server (environments.md, Addresses), so its page is
// read from the repository.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Rule (app-shell.md, Start and address): https://besnik.github.io/setlist/ redirects to the app.
test('the website root leads to the app', () => {
  const page = readFileSync(new URL('../../site/index.html', import.meta.url), 'utf8');
  assert.match(page, /<meta http-equiv="refresh" content="0; url=app\/">/);
  assert.match(page, /<a href="app\/">/);
});
