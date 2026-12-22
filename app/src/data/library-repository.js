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
// and the save checks that no write lands on it. A record saved under the id of a
// deletion mark gets a new change time, later than the mark (sync.md, "Other features
// with sync"), so the next sync keeps it instead of deleting it again.
//
// A reset clears both stores — damaged records too — together with the deletion marks
// and the sync base (sync.md, "Reset data and samples": a later sync brings the cloud
// copy back whole), and writes the samples as the first start does (writeSamples in
// data/database.js), in one transaction: all of it or nothing.
//
// A sync (sync.md, "Sync now"; data/sync/sync-run.js) reads the device's side of the
// merge — records, deletion marks, the ids of damaged records and the sync base — in
// one transaction (readSyncInput), and saves the merge's result in one transaction
// (applySync): the records, the marks and the new base, all of it or nothing. The
// merge runs between the two, and the user may decide conflicts meanwhile, so the
// save first checks that nothing stored changed since the read (an edit in another
// tab): then it saves nothing and the run starts again. Disconnect forgets the sync
// base alone (forgetSyncBase), so the next sync is a first sync.

import { DELETED, GUEST, ROOMS, SETLISTS, SONGS, SYNC_BASE, askToKeepData, change, getAll, writeSamples } from './database.js';
import { forgetResumesOf } from './settings-repository.js';
import { changeTime } from '../domain/change-time.js';
import { planImport } from '../domain/import-plan.js';
import { validateSong } from '../domain/song-fields.js';
import { validateSetlist } from '../domain/setlists.js';
import { validateDeletionMark } from '../domain/sync-file.js';
import { validateBaseEntry } from '../domain/sync-merge.js';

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
    const [device, marks] = await Promise.all([readDevice(requests), requests.getAll(DELETED)]);
    const planned = laterThanMarks(planImport({ file, device, choice, now, newId: () => crypto.randomUUID() }), marks, now);
    writeChecked(requests, SONGS, planned.writes.songs, validateSong, damagedIds(device.songKeys, device.songs));
    writeChecked(requests, SETLISTS, planned.writes.setlists, validateSetlist, damagedIds(device.setlistKeys, device.setlists));
    return planned;
  });
  if (plan.writes.songs.length + plan.writes.setlists.length > 0) askToKeepData();
  return plan;
}

/**
 * The plan with a new change time for each record it writes under the id of a
 * deletion mark: `now`, or later than the mark (sync.md, "Other features with sync").
 * Marks that cannot be used are left out. The other records keep their times.
 * @param {import('../domain/import-plan.js').ImportPlan} plan
 * @param {unknown[]} markRecords the stored deletion marks
 * @param {string} now the time of the import
 * @returns {import('../domain/import-plan.js').ImportPlan}
 */
function laterThanMarks(plan, markRecords, now) {
  const marks = new Map(markRecords.map(validateDeletionMark).filter((mark) => mark !== null).map((mark) => [`${mark.kind}:${mark.id}`, mark.deletedAt]));
  const retimed = (kind) => (record) => {
    const deletedAt = marks.get(`${kind}:${record.id}`);
    return deletedAt === undefined ? record : { ...record, updatedAt: changeTime(now, record.updatedAt, deletedAt) };
  };
  return { ...plan, writes: { songs: plan.writes.songs.map(retimed('song')), setlists: plan.writes.setlists.map(retimed('setlist')) } };
}

/**
 * Forgets what was remembered at the last sync (Disconnect, sync.md): the next sync
 * is a first sync. Not a change of the data (the backup reminder). Rejects with the
 * failure's name when storage is refused or closed.
 * @returns {Promise<void>}
 */
export async function forgetSyncBase() {
  await change([SYNC_BASE], async (requests) => requests.clear(SYNC_BASE), { quiet: true });
}

/**
 * Deletes every stored song and setlist (also damaged records), every deletion mark,
 * the sync base, the guest setlist and the rooms this device leads (live-room.md), and saves the sample songs and the sample setlist again, as on
 * the very first start (at the fixed old time), in one transaction: all of it or
 * nothing. Rejects with the failure's name
 * when storage is refused, full or closed (nothing is changed then); it never falls
 * back to the samples in memory.
 * @returns {Promise<void>}
 */
export async function resetLibrary() {
  const stores = [SONGS, SETLISTS, DELETED, SYNC_BASE, GUEST, ROOMS];
  await change(stores, async (requests) => {
    for (const store of stores) requests.clear(store);
    writeSamples(requests.put);
  });
  askToKeepData();
}

/**
 * The device's side of a sync, read in one transaction.
 * @typedef {object} SyncInput
 * @property {import('../domain/sync-merge.js').DeviceSyncLibrary} device
 * @property {import('../domain/sync-merge.js').BaseEntry[]} base what was remembered
 *   at the last sync (entries that cannot be used are left out)
 * @property {string} stamp everything stored, as read: applySync saves only while it
 *   is the same
 */

const SYNC_STORES = [SONGS, SETLISTS, DELETED, SYNC_BASE];

/**
 * Reads the device's side of a sync in one transaction. Rejects with the failure's
 * name when storage is refused or closed.
 * @returns {Promise<SyncInput>}
 */
export async function readSyncInput() {
  return change(SYNC_STORES, readSyncStores);
}

/**
 * Saves the result of a sync's merge in one transaction, all of it or nothing: puts
 * its records (a put drops the deletion mark of the id: a change beats a delete),
 * writes its marks with their own time (each removes the record of its id) and
 * replaces the sync base. Saves nothing and resolves with false when anything stored
 * changed since `input` was read. A sync that received no change is no change for
 * the backup reminder. Afterwards play mode forgets its places in the deleted
 * setlists. Rejects with the failure's name when storage is refused, full or closed
 * (nothing is saved then).
 * @param {import('../domain/sync-merge.js').SyncResult} result
 * @param {SyncInput} input what the merge was made from
 * @returns {Promise<boolean>} whether it was saved
 */
export async function applySync(result, input) {
  const { songs, setlists, deleted } = result.device;
  const saved = await change(SYNC_STORES, async (requests) => {
    const stored = await readSyncStores(requests);
    if (stored.stamp !== input.stamp) return false;
    const { damaged } = stored.device;
    writeChecked(requests, SONGS, songs, validateSong, new Set(damaged.songs));
    writeChecked(requests, SETLISTS, setlists, validateSetlist, new Set(damaged.setlists));
    for (const mark of deleted) {
      if ((mark.kind === 'song' ? damaged.songs : damaged.setlists).includes(mark.id)) throw new Error('applySync: a deletion mark over a damaged record.');
      requests.remove(mark.kind === 'song' ? SONGS : SETLISTS, mark.id, mark.deletedAt);
    }
    requests.clear(SYNC_BASE);
    for (const entry of result.base) requests.put(SYNC_BASE, entry);
    return true;
  }, { quiet: result.received === 0 });
  if (!saved) return false;
  if (songs.length + setlists.length > 0) askToKeepData();
  const deletedSetlists = deleted.filter((mark) => mark.kind === 'setlist').map((mark) => mark.id);
  if (deletedSetlists.length > 0) await forgetResumesOf(deletedSetlists);
  return true;
}

/**
 * Reads the device's side of a sync in the transaction of `requests`.
 * @param {import('./database.js').TransactionRequests} requests
 * @returns {Promise<SyncInput>}
 */
async function readSyncStores(requests) {
  const [songRecords, setlistRecords, songKeys, setlistKeys, marks, base] = await Promise.all([
    requests.getAll(SONGS), requests.getAll(SETLISTS), requests.getAllKeys(SONGS), requests.getAllKeys(SETLISTS),
    requests.getAll(DELETED), requests.getAll(SYNC_BASE),
  ]);
  const songs = songRecords.map(validateSong).filter((song) => song !== null);
  const setlists = setlistRecords.map(validateSetlist).filter((setlist) => setlist !== null);
  return {
    device: {
      songs,
      setlists,
      deleted: marks.map(validateDeletionMark).filter((mark) => mark !== null),
      damaged: {
        songs: [...damagedIds(songKeys.map(String), songs)],
        setlists: [...damagedIds(setlistKeys.map(String), setlists)],
      },
    },
    base: base.map(validateBaseEntry).filter((entry) => entry !== null),
    stamp: JSON.stringify([songRecords, setlistRecords, marks, base]),
  };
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
    if (validate(record) === null) throw new Error(`An invalid record for '${store}'.`);
    if (damaged.has(record.id)) throw new Error(`A write over a damaged record in '${store}'.`);
    requests.put(store, record);
  }
}
