// Helpers of the e2e tests for the app's database on the device (IndexedDB `setlist`,
// data/database.js): read and write a store straight from the page, past the app, to
// set up stored data (also damaged records) and to check what an action saved, and
// create a database of an older dbVersion to test its upgrade.

/**
 * Runs one request on a store of the app's database from the page: 'getAll',
 * 'getAllKeys', 'get' (key), 'delete' (key), 'clear' or 'put' (a list of records).
 * Resolves with the request's result.
 * @param {import('@playwright/test').Page} page
 * @param {'songs' | 'setlists' | 'deleted' | 'syncBase' | 'guest'} store
 * @param {'getAll' | 'getAllKeys' | 'get' | 'delete' | 'clear' | 'put'} operation
 * @param {string | object[]} [argument] the key of 'get' and 'delete', the records of 'put'
 */
export function inStore(page, store, operation, argument) {
  return page.evaluate(
    ([name, op, arg]) => new Promise((resolve, reject) => {
      const open = indexedDB.open('setlist');
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        const transaction = db.transaction(name, 'readwrite');
        const objects = transaction.objectStore(name);
        const request = op === 'put' ? arg.map((record) => objects.put(record)).at(-1) : objects[op](arg);
        transaction.oncomplete = () => { db.close(); resolve(request.result); };
        transaction.onabort = () => reject(transaction.error);
      };
    }),
    [store, operation, argument],
  );
}

/**
 * Creates the app's database at an older dbVersion with the given records, as that
 * version of the app left it: the stores come from the app's own steps
 * (data/migrations.js) up to `version`, so no test builds an old database by hand.
 * Runs on a page of the app's site that does not start the app; open the app
 * afterwards to upgrade it.
 * @param {import('@playwright/test').Page} page
 * @param {number} version the dbVersion to create (1 … the app's DB_VERSION)
 * @param {Record<string, object[]>} records the records of each store, by store name
 */
export async function seedDatabase(page, version, records) {
  await page.goto('manifest.webmanifest');
  await page.evaluate(
    async ([wanted, stores]) => {
      const { STEPS } = await import(new URL('src/data/migrations.js', document.baseURI).href);
      await new Promise((resolve, reject) => {
        const open = indexedDB.open('setlist', wanted);
        open.onupgradeneeded = () => {
          STEPS.slice(0, wanted).forEach((step) => step(open.result, open.transaction));
          for (const [name, list] of Object.entries(stores)) list.forEach((record) => open.transaction.objectStore(name).put(record));
        };
        open.onerror = () => reject(open.error);
        open.onsuccess = () => { open.result.close(); resolve(); };
      });
    },
    [version, records],
  );
}

/**
 * The dbVersion of the app's database on the page's site.
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<number>}
 */
export function storedVersion(page) {
  return page.evaluate(async () => (await indexedDB.databases()).find((db) => db.name === 'setlist').version);
}
