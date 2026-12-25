// Slovak offered in an e2e test before it is offered in the app (product spec languages.md,
// "Choosing the language"): the list of languages is served with it switched on. The test
// blocks the service worker, whose copy of the list would come without the change.

import { readFile } from 'node:fs/promises';

const LIST = new URL('../../app/src/ui/texts/languages.js', import.meta.url);

/** @param {import('@playwright/test').Page} page */
export async function offerSlovak(page) {
  const body = (await readFile(LIST, 'utf8')).replace(/(code: 'sk',.*offered: )false/, '$1true');
  await page.route('**/src/ui/texts/languages.js', (route) => route.fulfill({ contentType: 'text/javascript', body }));
}
