// Playwright configuration for the app's end-to-end tests (tests/app/e2e).
// Starts the dev server on its own port; Chromium runs everywhere, WebKit only in
// CI because the agent environment has no WebKit (ADR P-0005).

import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;

export default defineConfig({
  testDir: 'tests/app/e2e',
  reporter: process.env.CI ? [['dot'], ['github']] : 'dot',
  forbidOnly: Boolean(process.env.CI),
  use: {
    // The app's address: the only place the e2e specs' base path is written (T-129).
    baseURL: `http://localhost:${PORT}/`,
    trace: 'off',
    // The app follows the browser's language; the specs read the English texts.
    locale: 'en-US',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    ...(process.env.CI ? [{ name: 'webkit', use: { ...devices['iPhone 13'] } }] : []),
  ],
  webServer: {
    command: 'node tools/serve.js',
    env: { PORT: String(PORT) },
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI,
  },
});
