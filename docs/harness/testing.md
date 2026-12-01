# Testing details

Details for [golden principle 11](golden-principles.md); the commands are in [ARCHITECTURE.md](../../ARCHITECTURE.md#parts-and-tests).

## Pixel checks in e2e tests

A test must not fail because a browser rounds a number differently. Pick the check by who decides the value:

| The value is… | Check | Examples |
|---|---|---|
| Set by our CSS or code as a fixed number | Exact (`toBe`) | a width of 56 px, a 720 px column, a gap of 8 px, `scrollY` 0 |
| A limit, not a number | A bound (`toBeGreaterThanOrEqual`, `toBeLessThanOrEqual`, `toBeLessThan`) | a touch target of at least 44 px, no horizontal overflow |
| Decided by the browser (a scroll position, an offset or height after layout, anything that can be fractional) | `expectNear(actual, expected, 'what')` from [tests/app/pixels.js](../../tests/app/pixels.js) | `scrollY` after a re-render, the bottom of a fixed bar, a sticky bar's top offset |

- The tolerance is the constant `PIXEL_TOLERANCE` in `tests/app/pixels.js` (2 px for now). Change it there, never inline in a test.
- A test that waits for a position to settle uses `expect.poll`, not a fixed delay.
- Do not widen the tolerance to hide a real change of layout: a difference of a whole row or more is a bug, not rounding.
- A new pixel check picks its row in the table above while it is written.

## Browsers of the e2e tests

- Locally the tests run in Chromium only; CI runs them in WebKit too, emulating an iPhone (`playwright.config.js`): a touch device with a coarse pointer and no mouse wheel. So a test scrolls the page with `page.evaluate(() => window.scrollBy(…))`, never with `page.mouse.wheel`, and does not rely on anything else a phone lacks.

## Files, downloads and the share menu

E2e tests of import and export catch a download with `page.waitForEvent('download')`, choose a file with `setInputFiles` on the file chooser, and stub `navigator.share` in an `addInitScript` (WebKit in CI emulates an iPhone that cannot share files).
