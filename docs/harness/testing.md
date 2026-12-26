# Testing details

Details for the golden principle [*A lean test base in the repository*](golden-principles.md); the commands are in [ARCHITECTURE.md](../../ARCHITECTURE.md#parts-and-tests).

## Which kind of test

E2e tests are slow and break easily, so they stay few; unit tests carry the detail.

| What is checked | Kind of test |
|---|---|
| A user flow works end to end (open, edit, save, play…) | **One e2e test per flow** — its happy path. A new flow adds one; a new variant of an existing flow adds none |
| A variant of logic: another input, an edge case, a branch of a rule, a format detail | **Unit test** only — never another e2e test |
| A bug whose cause is in logic | Unit test |
| A bug a unit test cannot catch (the cause is in the UI, the wiring between parts, or the browser) | E2e test — extend the flow's test with a check if it fits, otherwise one new e2e test |
| A spec rule without a test | By the same rows: logic → unit test; visible only in the UI → a check in the flow's e2e test |

- Before adding an e2e test, ask: *could a unit test catch this?* If yes, write the unit test. If the logic sits inside UI code where a unit test cannot reach it, that is a structure problem — move the logic out (golden principle *Keep the structure clean as you go*) rather than test it through the browser.
- An e2e test may check a few things along its flow; it does not loop over many inputs.

### What stays e2e besides a happy path

Only what a unit test cannot reach stays e2e. Besides the happy path of a flow, these are legitimate e2e tests:

- **Security and escaping** (CSP, user text shown as text, never as HTML).
- **Offline and updates** (the service worker, the app shell without a network, an update).
- **Stored data in a real IndexedDB** (a save survives a reload, a failed save, storage missing or blocked).
- **Browser APIs** (clipboard, share, wake lock, `beforeunload`, downloads).
- **Browser layout** a unit test cannot measure (see the layout sweep below).
- **A bug a unit test cannot catch** (last table above).

A check outside this list is a unit test.

### One e2e test per shared mechanism, not per screen

A mechanism that many screens share is tested once, in the screen where it is simplest, not again in every screen that uses it: closing a dialog, the ways of leaving a screen (× and Escape), *Save fails*, *without storage*, *changed in another tab*, the More menu, sharing a file. The other screens call the same code; where they must pass the right arguments (e.g. where × leads), a unit test of the shared function covers it.

### New e2e tests in a pull request

Every review checks this — light and full QA, and the GM's structure questions for a small task without QA ([Reviews](operating-model.md#reviews)). In T-121 five new e2e tests went through a light QA where one was enough.

1. **Count** the e2e tests the change adds against `origin/main`, and list them:

   ```bash
   P='^\s*test(\.(only|skip|fixme))?\('
   echo "$(git grep -hE "$P" origin/main -- tests/app/e2e | wc -l) -> $(git grep -hE "$P" -- tests/app/e2e | wc -l)"
   git diff origin/main -- tests/app/e2e | grep -E "^\+$P"
   ```

2. **Give a reason for each new test** by the table above: a new flow, or a case from *What stays e2e* — and why it cannot be a unit test, a `test.step` in the flow's existing test, or part of the one test of a shared mechanism.
3. **Proportionate, not a fixed number.** The count matches what the change adds: usually one new e2e test per new flow, none for a new variant. A test without a good reason is merged into the flow's test, turned into a unit test or dropped — in QA a **should-fix** finding.

The PR names the count and the reasons under *How it was verified* (`open-pr` skill).

### Wait for the new screen

After a change of address (`page.goto('./#/…')`, a tapped link, Back) the old screen stays on the page until the data of the new one are loaded. A check that the old screen passes too is no wait: the test then taps or measures the old screen and fails now and then, mostly on WebKit in CI.

- First wait for something **only the new screen has**: its heading, the song's title, the setlist's name. Not a count of rows, a *More* button or a key chip that both screens have.
- Read the address with a retrying assertion (`toHaveURL`, `expect.poll`), not once with `page.evaluate`, unless the test has already waited for the new screen.
- To reproduce such a failure, put a delay before `screen.load` in `app/src/ui/router.js` of a scratch copy; never commit it.

### Screen sizes

- **One layout sweep** (`tests/app/e2e/layout.spec.js`) opens every screen at 320 px in every offered language, and on a wide screen, and checks that nothing overflows, no label of a button is cut and the touch targets are large enough. It names the texts by their keys (`t('common.play')`), so a new language joins it once it is offered.
- A screen's own e2e test does not repeat a size check, and an e2e test does not check exact design pixels (a CSS value is not a behavior). A new screen is added to the sweep.

### Merged checks

When one flow test checks several things, wrap each in `test.step('what is checked', …)`. The test stays one flow (one browser start, one page), and a failure still names the check that broke.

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
