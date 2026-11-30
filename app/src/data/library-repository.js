// Library repository: the songbook as a whole, for import and export (product spec
// import-export.md; ARCHITECTURE.md, "Import and export"). Reads all songs and all
// setlists for an export, and saves an import. Every record read is checked as the
// song and setlist repositories check it (validateSong, validateSetlist), so damaged
// records are left out of every file and are never matched by an import. Unlike those
// repositories it never falls back to the sample songs: when storage is refused or
// closed it rejects with the failure's name (STORAGE_FAILURES in data/database.js), so
// a backup never holds the samples in place of the user's songs, and an import is
// never matched against them.
//
// An import is saved in one transaction over both stores (all of it or nothing): it
// reads the stored data again, plans the import with the user's choice
// (domain/import-plan.js) and writes the plan's records. A stored record that is
// damaged is never written over: the plan gives a file's record with its id a new id,
// and the save checks that no write lands on it.

import { SETLISTS, SONGS, askToKeepData, change, getAll } from './database.js';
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
    const [songRecords, setlistRecords, songKeys, setlistKeys] = await Promise.all([
      requests.getAll(SONGS), requests.getAll(SETLISTS), requests.getAllKeys(SONGS), requests.getAllKeys(SETLISTS),
    ]);
    const songs = songRecords.map(validateSong).filter((song) => song !== null);
    const setlists = setlistRecords.map(validateSetlist).filter((setlist) => setlist !== null);
    const device = { songs, setlists, songKeys: songKeys.map(String), setlistKeys: setlistKeys.map(String) };
    const planned = planImport({ file, device, choice, now, newId: () => crypto.randomUUID() });
    writeChecked(requests, SONGS, planned.writes.songs, validateSong, damagedIds(device.songKeys, songs));
    writeChecked(requests, SETLISTS, planned.writes.setlists, validateSetlist, damagedIds(device.setlistKeys, setlists));
    return planned;
  });
  if (plan.writes.songs.length + plan.writes.setlists.length > 0) askToKeepData();
  return plan;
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
