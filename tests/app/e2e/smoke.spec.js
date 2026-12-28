// Smoke test: the app loads at the root of its address (Playwright's baseURL) and its
// JavaScript modules run (served with the right content types) and render the first screen.

import { test, expect } from '@playwright/test';

test('the app opens and shows the song list', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('./');

  await expect(page).toHaveTitle('Play Setlist');
  await expect(page.getByRole('heading', { name: 'Songs' })).toBeVisible();
  expect(errors).toEqual([]);
});
