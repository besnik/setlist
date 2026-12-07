// Install (product spec install-offline.md, "Install"): the manifest, its icons and the
// iPhone tags are checked in tests/app/unit/manifest.test.js. Installing itself is
// tried by hand on the phones; this test asks the browser.

import { test, expect } from '@playwright/test';

// Rule (Install, Chrome and Edge): the browser can read the manifest. Chromium
// reports the problems it found in it through its debugging protocol.
test('Chromium reads the manifest without errors', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'the manifest report exists only in Chromium');
  await page.goto('./');
  const session = await page.context().newCDPSession(page);
  const { errors } = await session.send('Page.getAppManifest');
  expect(errors).toEqual([]);
});
