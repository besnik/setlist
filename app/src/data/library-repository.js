// Library repository: the songbook as a whole, for import and export (product spec
// import-export.md; ARCHITECTURE.md, "Import and export") and for Reset data (product
// spec settings.md). Reads all songs and all setlists for an export, saves an import,
// and resets the songbook to the sample data. Every record read is checked as the
// song and setlist repositories check it (validateSong, validateSetlist), so damaged
// records are left out of every file and are never matched by an import. Unlike those
// repositories it never falls back to the sample songs: when storage is refused or
// closed it rejects with the failure's name (STORAGE_FAILURES in data/database.js), so
// a backup never holds the samples in place of the user's songs, and an import is
// never matched against them.
//
// An import is planned twice. First, before the conflict question, against the
// stored data as they are (previewImport): the question shows its conflicts. The
// question cannot stay open inside a transaction (IndexedDB commits it), so the
// import is then saved in one transaction over both stores (all of it or nothing):
// it reads the stored data again, plans the import with the user's choice
// (domain/import-plan.js) and writes the plan's records — changes made in another
// tab while the question was open are matched with the choice already made. A stored record that is
// damaged is never written over: the plan gives a file's record with its id a new id,
// and the save checks that no write lands on it.
//
// A reset clears both stores — damaged records too — together with the deletion marks
// and the sync base (sync.md, "Reset data and samples": a later sync brings the cloud
// copy back whole), and writes the samples as the first start does (writeSamples in
// data/database.js), in one transaction: all of it or nothing.

import { DELETED, SETLISTS, SONGS, SYNC_BASE, askToKeepData, change, getAll, writeSamples } from './database.js';
import { planImport } from '../domain/import-plan.js';
import { validateSong } from '../domain/song-fields.js';
import { validateSetlist } from '../domain/setlists.js';

/**
 * Returns all good songs and setlists of the device, in no particular order.
 * Callers get copies they may change.
 * @returns {Promise<{ songs: import('../domain/songs.js').Song[], setlists: import('../domain/setlists.js').Setlist[] }>}
 */
export async function readLibrary() {
  const [songRecords, setlistRecords] = await Promise.all([getAll(SONGS), getAll(SETLISTS)]);
  return {
    songs: songRecords.map(validateSong).filter((song) => song !== null),
    setlists: setlistRecords.map(validateSetlist).filter((setlist) => setlist !== null),
  };
}

/**
 * Plans an import of a checked file against the device's data as they are, without
 * saving anything: its conflicts and summary are what the conflict question shows
 * (the same for every choice). Rejects with the failure's name when storage is
 * refused or closed.
 * @param {import('../domain/library-file.js').LibraryFile} file
 * @returns {Promise<import('../domain/import-plan.js').ImportPlan>}
 */
export async function previewImport(file) {
  // A transaction of change() with reads only: the four reads see one state of the data.
  return change([SONGS, SETLISTS], async (requests) => {
    const device = await readDevice(requests);
    return planImport({ file, device, choice: 'skip', now: new Date().toISOString(), newId: () => crypto.randomUUID() });
  });
}

/**
 * Saves an import of a checked file: in one transaction, reads the device's data,
 * plans the import with `choice` and writes its records. Changes made in another tab
 * since the file was checked are taken into account. Rejects with the failure's name
 * when storage is refused, full or closed (nothing is saved then).
 * @param {import('../domain/library-file.js').LibraryFile} file
 * @param {import('../domain/import-plan.js').ImportChoice} choice
 * @returns {Promise<import('../domain/import-plan.js').ImportPlan>} the plan that was saved
 */
export async function saveImport(file, choice) {
  const now = new Date().toISOString();
  const plan = await change([SONGS, SETLISTS], async (requests) => {
    const device = await readDevice(requests);
    const planned = planImport({ file, device, choice, now, newId: () => crypto.randomUUID() });
    writeChecked(requests, SONGS, planned.writes.songs, validateSong, damagedIds(device.songKeys, device.songs));
    writeChecked(requests, SETLISTS, planned.writes.setlists, validateSetlist, damagedIds(device.setlistKeys, device.setlists));
    return planned;
  });
  if (plan.writes.songs.length + plan.writes.setlists.length > 0) askToKeepData();
  return plan;
}

/**
 * Deletes every stored song and setlist (also damaged records), every deletion mark
 * and the sync base, and saves the sample songs and the sample setlist again, as on
 * the very first start (at the fixed old time), in one transaction: all of it or
 * nothing. Rejects with the failure's name
 * when storage is refused, full or closed (nothing is changed then); it never falls
 * back to the samples in memory.
 * @returns {Promise<void>}
 */
export async function resetLibrary() {
  const stores = [SONGS, SETLISTS, DELETED, SYNC_BASE];
  await change(stores, async (requests) => {
    for (const store of stores) requests.clear(store);
    writeSamples(requests.put);
  });
  askToKeepData();
}

/**
 * Reads the device's data for an import plan, in the transaction of `requests`: the
 * good songs and setlists, and the ids of every stored record.
 * @param {import('./database.js').TransactionRequests} requests
 * @returns {Promise<import('../domain/import-plan.js').DeviceLibrary>}
 */
async function readDevice(requests) {
  const [songRecords, setlistRecords, songKeys, setlistKeys] = await Promise.all([
    requests.getAll(SONGS), requests.getAll(SETLISTS), requests.getAllKeys(SONGS), requests.getAllKeys(SETLISTS),
  ]);
  return {
    songs: songRecords.map(validateSong).filter((song) => song !== null),
    setlists: setlistRecords.map(validateSetlist).filter((setlist) => setlist !== null),
    songKeys: songKeys.map(String),
    setlistKeys: setlistKeys.map(String),
  };
}

/**
 * The ids of the damaged stored records: stored, but not among the good ones.
 * @param {string[]} keys every stored id
 * @param {Array<{ id: string }>} good
 * @returns {Set<string>}
 */
function damagedIds(keys, good) {
  const goodIds = new Set(good.map((record) => record.id));
  return new Set(keys.filter((key) => !goodIds.has(key)));
}

/**
 * Queues the writes of one store. Each record is checked like every write; a record
 * that is not valid, or whose id is a damaged stored record's, is a bug: it throws,
 * so the whole transaction is aborted and nothing is saved.
 * @param {import('./database.js').TransactionRequests} requests
 * @param {string} store
 * @param {Array<{ id: string }>} records
 * @param {(record: unknown) => unknown} validate
 * @param {Set<string>} damaged the ids of the store's damaged records
 */
function writeChecked(requests, store, records, validate, damaged) {
  for (const record of records) {
    if (validate(record) === null) throw new Error(`saveImport: an invalid record for '${store}'.`);
    if (damaged.has(record.id)) throw new Error(`saveImport: a write over a damaged record in '${store}'.`);
    requests.put(store, record);
  }
}
