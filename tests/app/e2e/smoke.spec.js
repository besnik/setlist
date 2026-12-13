// Smoke test: the app loads at the root of its address (Playwright's baseURL) and its
// JavaScript modules run (served with the right content types) and render the first screen.

import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

test('the app opens and shows the song list', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('./');

  await expect(page).toHaveTitle('Setlist');
  await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
  expect(errors).toEqual([]);
});

// Rule (app-shell.md, Start and address): https://besnik.github.io/setlist/ redirects to
// the app. site/ is published only to GitHub Pages (the dev server serves app/ alone),
// so its page is read from the repository.
test('the website root of GitHub Pages leads to the app', () => {
  const page = readFileSync(new URL('../../../site/index.html', import.meta.url), 'utf8');
  expect(page).toContain('<meta http-equiv="refresh" content="0; url=app/">');
  expect(page).toContain('<a href="app/">');
});
