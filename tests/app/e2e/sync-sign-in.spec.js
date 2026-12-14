// Coming back from the sign-in (product spec sync.md, "Coming back from the sign-in"):
// the app opens with Google's answer in the address, takes it out of the address and
// the history before the first screen, and shows the Settings screen. A sign-in this
// tab started gives it a token; any other answer connects nothing. Google itself is
// not reached: the test puts the answer into the address as Google would. The Sync
// section that continues the connect or the sync comes with T-144.

import { test, expect } from '@playwright/test';

const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const TOKEN_KEY = 'setlist.sync.google-drive';
const PENDING_KEY = 'setlist.sync.google-drive.pending';
const answer = (params) => `./#${new URLSearchParams(params)}`;
const granted = { access_token: 'test-token', token_type: 'Bearer', expires_in: '3599', scope: SCOPE, state: 'tab-state' };
const tabStorage = (page) => page.evaluate(([token, pending]) => ({ token: sessionStorage.getItem(token), pending: sessionStorage.getItem(pending) }), [TOKEN_KEY, PENDING_KEY]);

async function expectSettingsWithoutAnswer(page) {
  await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible();
  expect(new URL(page.url()).hash).toBe('#/settings');
  expect(page.url()).not.toContain('access_token');
}

test('the answer of this tab\'s sign-in gives a token and leaves no trace in the address', async ({ page }) => {
  // The tab started a sign-in (signIn keeps the state), then left for Google.
  await page.goto('./');
  await page.evaluate(([key]) => sessionStorage.setItem(key, 'tab-state'), [PENDING_KEY]);
  await page.goto('about:blank');
  await page.goto(answer(granted));
  await expectSettingsWithoutAnswer(page);
  const stored = await tabStorage(page);
  expect(JSON.parse(stored.token).token).toBe('test-token');
  expect(stored.pending).toBeNull();
  // Back leaves the app: the answer is not in the history.
  await page.goBack();
  expect(page.url()).toBe('about:blank');
});

test('an answer this tab did not start, or a cancelled sign-in, connects nothing', async ({ page }) => {
  // Rule: e.g. the sign-in came back in another browser window.
  await page.goto(answer(granted));
  await expectSettingsWithoutAnswer(page);
  expect(await tabStorage(page)).toEqual({ token: null, pending: null });

  // Rule: the user cancelled at Google.
  await page.evaluate(([key]) => sessionStorage.setItem(key, 'tab-state'), [PENDING_KEY]);
  await page.goto('about:blank');
  await page.goto(answer({ error: 'access_denied', state: 'tab-state' }));
  await expectSettingsWithoutAnswer(page);
  expect(await tabStorage(page)).toEqual({ token: null, pending: null });
});
