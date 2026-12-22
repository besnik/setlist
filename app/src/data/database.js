// The app's database on the device (ADR P-0009; product specs songs.md, "Manage songs
// (M5)", and setlists.md, Saved on the device): IndexedDB `setlist` with the object
// stores `songs` and `setlists`, and for sync (sync.md, ADR P-0014) `deleted` (the
// deletion marks) and `syncBase` (what was remembered at the last sync), and `guest` (the
// setlist received from a live room) and `rooms` (the rooms this device leads; both
// live-room.md, outside the library). The only
// code in the app that touches IndexedDB (with migrations.js, its upgrade steps). It
// opens the database at dbVersion and runs the steps, writes the sample
// songs and the sample setlist on the very first start, wraps IndexedDB's events in
// promises, and gives the repositories the fallback for refused storage
// (readOrSamples) and the request to keep the data (askToKeepData).
//
// Every saved write of songs and setlists (put, remove, and change() with a write)
// tells the backup reminder that the data changed (markDataChanged; import-export.md,
// "Backup reminder"): one place, so a new write cannot forget it. The samples of the
// first start are not a change; Reset data forgets the mark after its write.
//
// The deletion marks are kept here too, for the same reason (sync.md, "Merge"): every
// remove of a song or setlist that was stored leaves a mark `{ kind, id, deletedAt }`
// in the same transaction, its time later than the record's last change
// (domain/change-time.js); every put of a song or setlist drops the mark of its id. So
// an id is either a record or a mark, never both. Reset data clears the marks and the
// sync base (it writes no marks: clear() leaves none).
//
// Expected failures reach callers by their error.name (ADR P-0007), listed in
// STORAGE_FAILURES: storage refused or not there (StorageUnavailableError, made here
// when the database cannot be opened; SecurityError), storage full
// (QuotaExceededError), and the database closed because a newer app version opened
// it in another tab, or already holds data of a newer version when this app version
// opens it (InvalidStateError). Anything else is a bug and is not hidden.

import { markDataChanged } from './settings-repository.js';
import { SAMPLE_TIME, changeTime } from '../domain/change-time.js';
import { SAMPLE_SETLISTS } from './sample-setlists.js';
import { SAMPLE_SONGS } from './sample-songs.js';
import { DB_VERSION, migrate } from './migrations.js';

const NAME = 'setlist';

// dbVersion comes from the steps in migrations.js: a change of the stored shape adds
// a step there, never a change here.

export const SONGS = 'songs';
export const SETLISTS = 'setlists';
/** Deletion marks: `{ kind: 'song' | 'setlist', id, deletedAt }`, key [kind, id]. */
export const DELETED = 'deleted';
/** What was synced last: SyncBaseEntry records, key [kind, id]; written by sync. */
export const SYNC_BASE = 'syncBase';
/** The guest setlist of a live room with its songs: one GuestSetlist record. */
export const GUEST = 'guest';
/** The live rooms this device leads, each with its setlist: LedRoom records, key pin. */
export const ROOMS = 'rooms';

/**
 * A record of the sync base: the song or setlist with this id had `updatedAt` at the
 * last sync.
 * @typedef {object} SyncBaseEntry
 * @property {'song' | 'setlist'} kind
 * @property {string} id
 * @property {string} updatedAt an ISO date-time
 */

/** The kind of a deletion mark or a sync base entry, by the store of its record. */
const KINDS = Object.freeze({ [SONGS]: 'song', [SETLISTS]: 'setlist' });

/** The error names a caller may expect and handle (see the header). */
export const STORAGE_FAILURES = Object.freeze(new Set(['StorageUnavailableError', 'SecurityError', 'QuotaExceededError', 'InvalidStateError']));

/** @type {Promise<IDBDatabase> | null} opened once per app run */
let opening = null;

/** @type {Array<() => void>} */
const outdatedListeners = [];
let isOutdated = false;

/**
 * Calls back once when a newer app version took over the data: it opened the
 * database in another tab, or had already done so when this app version first opens
 * it. The database is closed by then (or never opened): every later read or write
 * fails with InvalidStateError.
 * @param {() => void} callback
 */
export function onOutdated(callback) {
  outdatedListeners.push(callback);
}

// Tells the listeners, once per app run.
function outdated() {
  if (isOutdated) return;
  isOutdated = true;
  outdatedListeners.forEach((callback) => callback());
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
 * write is on the device, so a failure (e.g. storage full) reaches the caller; marks
 * the data changed.
 * @param {string} store
 * @param {object} record
 * @returns {Promise<void>}
 */
export async function put(store, record) {
  await change([store], async (requests) => requests.put(store, record));
}

/**
 * Removes the record with this key (nothing happens when there is none) and, for a
 * song or setlist that was stored, leaves its deletion mark; marks the data changed.
 * @param {string} store
 * @param {IDBValidKey} key
 * @returns {Promise<void>}
 */
export async function remove(store, key) {
  await change([store], async (requests) => requests.remove(store, key));
}

/**
 * Reads and writes several stores in one transaction: all of the writes are saved,
 * or none (e.g. deleting a song and taking it out of every setlist). `work` gets the
 * requests of this transaction and must use only them, without waiting for anything
 * else, or the transaction ends early (IndexedDB commits a transaction with no
 * pending requests). A failure of `work` or of a write aborts the transaction and
 * rejects; otherwise it resolves with the result of `work` once the writes are on
 * the device, and marks the data changed when `work` wrote anything — unless the
 * caller says the writes are no change the user made or received (`quiet`: a sync
 * that received nothing, import-export.md, "Backup reminder"; the guest setlist, which is
 * in no backup). A change of songs or
 * setlists also covers the store of deletion marks (see the header).
 * @template T
 * @param {string[]} stores
 * @param {(requests: TransactionRequests) => Promise<T>} work
 * @param {{ quiet?: boolean }} [options]
 * @returns {Promise<T>}
 */
export async function change(stores, work, { quiet = false } = {}) {
  const marked = stores.some((store) => store in KINDS);
  const scope = marked && !stores.includes(DELETED) ? [...stores, DELETED] : stores;
  const transaction = (await database()).transaction(scope, 'readwrite');
  let wrote = false;
  /** @type {TransactionRequests} */
  const requests = {
    get: (store, key) => requestResult(transaction.objectStore(store).get(key)),
    getAll: (store) => requestResult(transaction.objectStore(store).getAll()),
    getAllKeys: (store) => requestResult(transaction.objectStore(store).getAllKeys()),
    put: (store, record) => {
      transaction.objectStore(store).put(record);
      if (store in KINDS) transaction.objectStore(DELETED).delete([KINDS[store], record.id]);
      wrote = true;
    },
    remove: (store, key, deletedAt) => {
      if (store in KINDS && deletedAt !== undefined) transaction.objectStore(DELETED).put({ kind: KINDS[store], id: key, deletedAt });
      else if (store in KINDS) leaveMark(transaction, store, key);
      transaction.objectStore(store).delete(key);
      wrote = true;
    },
    clear: (store) => { transaction.objectStore(store).clear(); wrote = true; },
  };
  const run = async () => {
    try {
      return await work(requests);
    } catch (error) {
      abort(transaction);
      throw error;
    }
  };
  // Both settle; the first failure wins (a failed write rejects both).
  const [result] = await Promise.all([run(), transactionDone(transaction)]);
  if (wrote && !quiet) markDataChanged();
  return result;
}

/**
 * The requests `work` of change() may make, all in its one transaction. Reads
 * resolve with their result; writes are queued and are done when the transaction is.
 * @typedef {object} TransactionRequests
 * @property {(store: string, key: IDBValidKey) => Promise<unknown>} get
 * @property {(store: string) => Promise<unknown[]>} getAll
 * @property {(store: string) => Promise<IDBValidKey[]>} getAllKeys
 * @property {(store: string, record: object) => void} put of a song or setlist also
 *   drops the deletion mark of its id
 * @property {(store: string, key: IDBValidKey, deletedAt?: string) => void} remove of a
 *   song or setlist that is stored also leaves its deletion mark; with `deletedAt`
 *   (a sync writes a mark of the cloud) the mark has that time and is written also
 *   when nothing is stored
 * @property {(store: string) => void} clear removes every record of the store and
 *   leaves no deletion marks
 */

// Queues, for the record of `store` with this key, its deletion mark: the record is
// read before its delete (queued right after this), and the mark is written when the
// read succeeds, still in the transaction. A record that is not stored leaves no mark.
// The time is later than the record's last change, even with the clock behind; a
// damaged record's time is left out. Because the mark is written after the read, a
// remove and then a put of the same id in one change() would leave the mark beside
// the record: no caller does that (a put is never needed after a remove).
function leaveMark(transaction, store, key) {
  const read = transaction.objectStore(store).get(key);
  read.onsuccess = () => {
    if (read.result === undefined) return;
    const deletedAt = changeTime(new Date().toISOString(), read.result?.updatedAt);
    transaction.objectStore(DELETED).put({ kind: KINDS[store], id: key, deletedAt });
  };
}

/**
 * Writes the sample songs and the sample setlist with `put`, added and last changed
 * at SAMPLE_TIME. The one place that makes the sample records, so the first start
 * (the upgrade from no database) and Reset data (settings.md) can never differ.
 * @param {(store: string, record: object) => void} put a write of one transaction
 */
export function writeSamples(put) {
  const { songs, setlists } = sampleRecords();
  for (const record of songs) put(SONGS, record);
  for (const record of setlists) put(SETLISTS, record);
}

/**
 * The sample songs and the sample setlist as writeSamples saves them, made fresh for
 * each call (callers get copies): also what the repositories show from memory when
 * storage is refused.
 * @returns {{ songs: import('../domain/songs.js').Song[], setlists: import('../domain/setlists.js').Setlist[] }}
 */
export function sampleRecords() {
  const times = { createdAt: SAMPLE_TIME, updatedAt: SAMPLE_TIME };
  return {
    songs: SAMPLE_SONGS.map((song) => ({ ...structuredClone(song), ...times })),
    setlists: SAMPLE_SETLISTS.map((setlist) => ({ ...structuredClone(setlist), ...times })),
  };
}

// Aborts a transaction that is still running; one that already ended (a failed
// request aborts it by itself) has nothing left to undo.
function abort(transaction) {
  try {
    transaction.abort();
  } catch (error) {
    if (error?.name !== 'InvalidStateError') throw error;
  }
}

// The failures of a browser that refuses storage or has none (see the header).
const STORAGE_REFUSED = new Set(['StorageUnavailableError', 'SecurityError']);

/**
 * Reads from storage; when storage is refused or not there, returns the fallback
 * instead (the samples in memory), so the app still works for reading. Any other
 * failure (also a database closed by a newer app version) is rethrown: the samples
 * never show in place of the user's data.
 * @template T
 * @param {() => Promise<T>} read
 * @param {() => T} fallback
 * @returns {Promise<T>}
 */
export async function readOrSamples(read, fallback) {
  try {
    return await read();
  } catch (error) {
    if (!STORAGE_REFUSED.has(error?.name)) throw error;
    return fallback();
  }
}

/**
 * Asks the browser to keep the app's data under storage pressure (persistent
 * storage); called after a save. The answer changes nothing visible, so it is not
 * awaited; a failure is unexpected and reaches the app's log of uncaught errors.
 * Missing outside a secure context and in old browsers.
 */
export function askToKeepData() {
  const storage = globalThis.navigator?.storage;
  if (!storage?.persisted || !storage.persist) return;
  storage.persisted().then((persisted) => persisted || storage.persist());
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
      request = globalThis.indexedDB.open(NAME, DB_VERSION);
    } catch (error) {
      if (error?.name !== 'SecurityError') throw error;
      return unavailable(error);
    }
    request.onupgradeneeded = (event) => upgrade(request.result, request.transaction, event.oldVersion);
    request.onerror = () => {
      // The data are of a newer version than this app knows: a newer app version
      // opened them (in another tab, before this one). Like a closed database, not
      // refused storage, so the sample songs never show in place of the user's.
      if (request.error?.name === 'VersionError') {
        outdated();
        return reject(Object.assign(new Error('The data belong to a newer app version', { cause: request.error }), { name: 'InvalidStateError' }));
      }
      // Any other refused open (private mode, a broken profile) means this app
      // version cannot use storage now.
      unavailable(request.error);
    };
    request.onsuccess = () => {
      const db = request.result;
      // A newer app version wants to upgrade the data: let go, so it is not blocked,
      // and tell the app (it asks the user to reload).
      db.onversionchange = () => {
        db.close();
        outdated();
      };
      resolve(db);
    };
  });
}

/**
 * Brings the database from `oldVersion` to DB_VERSION inside the upgrade transaction
 * (all of it is written or nothing): the steps of migrations.js, one after another.
 * Only a new install (no database, 0) then gets the sample songs and the sample
 * setlist — the only time they are written by themselves, so a deleted one never
 * comes back (Reset data writes them again, when the user asks).
 * @param {IDBDatabase} db
 * @param {IDBTransaction} transaction
 * @param {number} oldVersion
 */
function upgrade(db, transaction, oldVersion) {
  migrate(db, transaction, oldVersion);
  if (oldVersion === 0) writeSamples((store, record) => transaction.objectStore(store).put(record));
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
