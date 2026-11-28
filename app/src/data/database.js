// The app's database on the device (ADR 0009; product spec songs.md, "Manage songs
// (M5)", Saved on the device): IndexedDB `setlist` with one object store `songs`.
// The only code in the app that touches IndexedDB. It owns the data version (the
// database version) and its upgrades, writes the sample songs on the very first
// start, and wraps IndexedDB's events in promises.
//
// Expected failures reach callers by their error.name (ADR 0007), listed in
// STORAGE_FAILURES: storage refused or not there (StorageUnavailableError, made here
// when the database cannot be opened; SecurityError), storage full
// (QuotaExceededError), and the database closed because a newer app version opened
// it in another tab (InvalidStateError). Anything else is a bug and is not hidden.

import { SAMPLE_SONGS } from './sample-songs.js';

const NAME = 'setlist';

// The data version. Raise it when the shape of the stored data changes, and add an
// upgrade step in upgrade() that converts the old records in the same transaction.
const VERSION = 1;

export const SONGS = 'songs';

/** The error names a caller may expect and handle (see the header). */
export const STORAGE_FAILURES = Object.freeze(new Set(['StorageUnavailableError', 'SecurityError', 'QuotaExceededError', 'InvalidStateError']));

/** @type {Promise<IDBDatabase> | null} opened once per app run */
let opening = null;

/** @type {Array<() => void>} */
const outdatedListeners = [];

/**
 * Calls back once when a newer app version opened the database in another tab. The
 * database is closed by then: every later read or write fails with InvalidStateError.
 * @param {() => void} callback
 */
export function onOutdated(callback) {
  outdatedListeners.push(callback);
}

/**
 * Reads every record of a store.
 * @param {string} store
 * @returns {Promise<unknown[]>}
 */
export async function getAll(store) {
  const transaction = (await database()).transaction(store, 'readonly');
  return requestResult(transaction.objectStore(store).getAll());
}

/**
 * Reads the record with this key, or undefined when there is none.
 * @param {string} store
 * @param {IDBValidKey} key
 * @returns {Promise<unknown>}
 */
export async function get(store, key) {
  const transaction = (await database()).transaction(store, 'readonly');
  return requestResult(transaction.objectStore(store).get(key));
}

/**
 * Writes a record (adds it or replaces the one with its key). Resolves when the
 * write is on the device, so a failure (e.g. storage full) reaches the caller.
 * @param {string} store
 * @param {object} record
 * @returns {Promise<void>}
 */
export async function put(store, record) {
  const transaction = (await database()).transaction(store, 'readwrite');
  transaction.objectStore(store).put(record);
  return transactionDone(transaction);
}

/**
 * Removes the record with this key (nothing happens when there is none).
 * @param {string} store
 * @param {IDBValidKey} key
 * @returns {Promise<void>}
 */
export async function remove(store, key) {
  const transaction = (await database()).transaction(store, 'readwrite');
  transaction.objectStore(store).delete(key);
  return transactionDone(transaction);
}

// Opens the database once. A failed open is not kept, so the next call tries again
// (e.g. after the user allowed storage).
function database() {
  opening ??= open().catch((error) => {
    opening = null;
    throw error;
  });
  return opening;
}

/** @returns {Promise<IDBDatabase>} */
function open() {
  return new Promise((resolve, reject) => {
    const unavailable = (cause) => reject(Object.assign(new Error('Storage not available', { cause }), { name: 'StorageUnavailableError' }));
    let request;
    try {
      // The getter itself throws SecurityError where the browser refuses storage;
      // indexedDB is missing in very old browsers.
      if (!globalThis.indexedDB) return unavailable(undefined);
      request = globalThis.indexedDB.open(NAME, VERSION);
    } catch (error) {
      if (error?.name !== 'SecurityError') throw error;
      return unavailable(error);
    }
    request.onupgradeneeded = (event) => upgrade(request.result, event.oldVersion);
    // Any refused open (private mode, a database of a newer version, a broken
    // profile) means this app version cannot use storage now.
    request.onerror = () => unavailable(request.error);
    request.onsuccess = () => {
      const db = request.result;
      // A newer app version wants to upgrade the data: let go, so it is not blocked,
      // and tell the app (it asks the user to reload).
      db.onversionchange = () => {
        db.close();
        outdatedListeners.forEach((callback) => callback());
      };
      resolve(db);
    };
  });
}

/**
 * Brings the database from `oldVersion` to VERSION, inside the upgrade transaction
 * (all of it is written or nothing). From no database (0): the store and the sample
 * songs — the only time they are written, so a deleted sample song never comes back.
 * @param {IDBDatabase} db
 * @param {number} oldVersion
 */
function upgrade(db, oldVersion) {
  if (oldVersion < 1) {
    const songs = db.createObjectStore(SONGS, { keyPath: 'id' });
    const now = new Date().toISOString();
    for (const song of SAMPLE_SONGS) songs.put({ ...song, createdAt: now, updatedAt: now });
  }
}

/** @param {IDBRequest} request */
function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// A write is done when its transaction completes; a failed write aborts it, with the
// cause (e.g. QuotaExceededError) on transaction.error.
/** @param {IDBTransaction} transaction */
function transactionDone(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new DOMException('The write was aborted', 'AbortError'));
  });
}
