// Helpers of the e2e tests for the app's database on the device (IndexedDB `setlist`,
// data/database.js): read and write a store straight from the page, past the app, to
// set up stored data (also damaged records) and to check what an action saved.

/**
 * Runs one request on a store of the app's database from the page: 'getAll',
 * 'getAllKeys', 'get' (key), 'delete' (key), 'clear' or 'put' (a list of records).
 * Resolves with the request's result.
 * @param {import('@playwright/test').Page} page
 * @param {'songs' | 'setlists' | 'deleted' | 'syncBase'} store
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
