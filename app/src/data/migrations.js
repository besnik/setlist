// The steps that bring the app's database from one dbVersion to the next (the
// IndexedDB version; ADR P-0009, ARCHITECTURE.md "Stored data and dbVersion"). Used
// only by database.js, in its one upgrade transaction, and by the tests that build a
// database of an older version.
//
// Rules (golden principle "Stored data never get lost"):
// - Any change of the stored shape (a store, a key, an index, a field of a stored
//   record — also an optional one) adds one step here: `toVersionN`, appended to STEPS.
//   dbVersion is STEPS.length, so a version without a step cannot exist. The project
//   check compares the shape with tools/stored-shape.json and fails when the shape
//   changed but dbVersion did not.
// - A step is history: once released it never changes, and it names stores and
//   fields literally (not through constants that may be renamed later).
// - A step converts the old records in place and loses nothing; a missing value
//   gets a reasonable default. It may only use the transaction's own requests.

/**
 * One step: converts the database from version N − 1 to N inside the upgrade
 * transaction.
 * @typedef {(db: IDBDatabase, transaction: IDBTransaction) => void} Step
 */

/** @type {Step} 0 → 1 (M5): the store of songs. */
function toVersion1(db) {
  db.createObjectStore('songs', { keyPath: 'id' });
}

/** @type {Step} 1 → 2 (M6): the store of setlists; the songs stay as they are. */
function toVersion2(db) {
  db.createObjectStore('setlists', { keyPath: 'id' });
}

/**
 * @type {Step} 2 → 3 (M104): empty stores of deletion marks and of the sync base;
 * the records and their times stay as they are (nothing was deleted or synced as far
 * as sync knows).
 */
function toVersion3(db) {
  db.createObjectStore('deleted', { keyPath: ['kind', 'id'] });
  db.createObjectStore('syncBase', { keyPath: ['kind', 'id'] });
}

/**
 * @type {Step} 3 → 4 (M203): songs get the optional field `tags`; no record changes (a
 * song without `tags` has no tags), no store changes.
 */
function toVersion4() {}

/**
 * @type {Step} 4 → 5 (M300): an empty store of the guest setlist (live-room.md); every
 * other store and record stays as it is.
 */
function toVersion5(db) {
  db.createObjectStore('guest', { keyPath: 'id' });
}

/**
 * @type {Step} 5 → 6 (M300): an empty store of the rooms this device leads (live-room.md);
 * every other store and record stays as it is.
 */
function toVersion6(db) {
  db.createObjectStore('rooms', { keyPath: 'pin' });
}

/**
 * @type {Step} 6 → 7 (T-232): songs get the optional field `privateNote`; no record changes
 * (a song without it has no note), no store changes.
 */
function toVersion7() {}

/** The steps in order: STEPS[i] brings version i to i + 1. */
export const STEPS = Object.freeze([toVersion1, toVersion2, toVersion3, toVersion4, toVersion5, toVersion6, toVersion7]);

/** The dbVersion of this app: the version after the last step. */
export const DB_VERSION = STEPS.length;

/**
 * Runs the steps from `oldVersion` to DB_VERSION one after another in the given
 * upgrade transaction (0 for a new install, which runs them all).
 * @param {IDBDatabase} db
 * @param {IDBTransaction} transaction
 * @param {number} oldVersion
 */
export function migrate(db, transaction, oldVersion) {
  for (const step of STEPS.slice(oldVersion)) step(db, transaction);
}
