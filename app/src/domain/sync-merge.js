// The merge of a sync (product spec sync.md, "Merge" and "Conflicts"; ADR P-0014):
// joins the library on this device with the library in the cloud, using what was
// remembered at the last sync (the base), and says what to write on each side. Pure
// logic, no browser APIs and no cloud: the run of Sync now reads both sides and the
// base, calls the merge, asks the user about the conflicts, calls it again with the
// choices, and saves what it returns (T-141).
//
// Every song and every setlist is an *entry* on each side, found by its kind and id:
// a record, a deletion mark, or nothing. The time of an entry is the record's last
// change or the mark's time of the delete. The base remembers, per kind and id, the
// time of the entry as it was synced last.
//
// The rules for one entry, in this order:
// 1. On one side only: that side's entry (also when the cloud's copy is older and
//    lacks it: it is sent again).
// 2. With a remembered time, a side changed the entry when its time is later. The
//    cloud's time may be earlier (Drive can return an older copy for a few seconds):
//    then the cloud did not change it. Only one side changed: that side's entry.
//    Neither: this device's entry (the same as the cloud's, or the cloud is behind).
// 3. Both changed, or nothing remembered (the first sync of the entry):
//    - two marks: the later delete;
//    - a mark and a record: with a remembered time the record wins (a change beats a
//      delete); on a first sync the later of the two;
//    - two records of the same content: the later one, no question;
//    - on a first sync, an untouched sample (its time is SAMPLE_TIME) on one side
//      gives way to the other side's record;
//    - else a conflict: the user's choice decides.
//
// Songs are merged first. Then every setlist, on both sides, loses the songs that end
// up deleted, before the setlists are compared, so taking a song out of a setlist is
// never a change of it and never a conflict (setlists.md, "Deleting a song"). Song ids
// that name no song on either side stay: such a song may be a damaged record.
//
// A song or setlist whose record on this device is damaged is left out of the merge:
// it is never overwritten on the device, the cloud's entry for its id stays as it is
// in the cloud, and its remembered time does not change.
//
// Repeating a sync with the result saved on both sides changes nothing (a unit test
// guards it).
//
// The merge runs in three phases, one function each: decideAll (every entry, and the
// conflicts with their choices), keepBothCopies (this device's versions of Keep both
// under new ids), buildResult (the writes on both sides, the base and the counts).

import { changeTime, SAMPLE_TIME } from './change-time.js';
import { numberedName, songNameKey } from './import-plan.js';
import { setlistEntry, songEntry } from './library-file.js';
import { validateDeletionMark } from './sync-file.js';
import { SETLIST_LIMITS } from './setlists.js';
import { SONG_FIELD_LIMITS } from './song-fields.js';
import { foldText } from './song-search.js';

/** @typedef {import('./songs.js').Song} Song */
/** @typedef {import('./setlists.js').Setlist} Setlist */
/** @typedef {import('./sync-file.js').DeletionMark} DeletionMark */
/** @typedef {import('./sync-file.js').SyncLibrary} SyncLibrary */
/** @typedef {'song' | 'setlist'} Kind */

/**
 * The library on this device as the repository read it: the good records, the
 * deletion marks, and the ids of the damaged stored records (never overwritten).
 * @typedef {object} DeviceSyncLibrary
 * @property {Song[]} songs
 * @property {Setlist[]} setlists
 * @property {DeletionMark[]} deleted
 * @property {{ songs: string[], setlists: string[] }} damaged
 */

/**
 * What was remembered at the last sync for one song or setlist: the time of its
 * entry as synced — a record's `updatedAt` or a mark's `deletedAt`.
 * @typedef {{ kind: Kind, id: string, updatedAt: string }} BaseEntry
 */

/**
 * Checks one base entry read from storage; null when it cannot be used (it is then
 * left out: the entry counts as not synced yet).
 * @param {unknown} record
 * @returns {BaseEntry | null}
 */
export function validateBaseEntry(record) {
  if (typeof record !== 'object' || record === null) return null;
  const { kind, id, updatedAt } = /** @type {Record<string, unknown>} */ (record);
  // The same fields as a deletion mark, with the time under another name.
  const mark = validateDeletionMark({ kind, id, deletedAt: updatedAt });
  return mark === null ? null : { kind: mark.kind, id: mark.id, updatedAt: mark.deletedAt };
}

/**
 * The user's choice for one conflict (sync.md, "Conflicts").
 * - `keep-both`: the cloud's version keeps the id; this device's version is added
 *   with a new id and " (2)" (or the next free number) after its title or name.
 * - `keep-mine`: this device's version, sent to the cloud with a new change time.
 * - `keep-cloud`: the cloud's version replaces this device's.
 * @typedef {'keep-both' | 'keep-mine' | 'keep-cloud'} ConflictChoice
 */

/** @type {readonly ConflictChoice[]} */
export const CONFLICT_CHOICES = Object.freeze(['keep-both', 'keep-mine', 'keep-cloud']);

/**
 * A song or setlist changed on both sides with different content.
 * @typedef {{ key: string, kind: 'song', mine: Song, cloud: Song }
 *   | { key: string, kind: 'setlist', mine: Setlist, cloud: Setlist }} SyncConflict
 */

/**
 * What a merge with every conflict decided writes.
 * @typedef {object} SyncResult
 * @property {{ songs: Song[], setlists: Setlist[], deleted: DeletionMark[] }} device
 *   the writes on this device, in one transaction: records to put (a new record or
 *   a new version), and marks to write (each removes the record of its kind and id,
 *   with the mark's own time); nothing else changes
 * @property {SyncLibrary | null} cloud the whole library to write to the cloud;
 *   null when the cloud already holds exactly it
 * @property {BaseEntry[]} base the whole base to remember (replaces the stored one)
 * @property {number} received songs and setlists whose content changed on this device
 *   (a new or changed record, or a delete)
 * @property {number} sent songs and setlists whose content changed in the cloud
 */

/**
 * The merge: its conflicts (empty when there are none), and the result once every
 * conflict has a choice (null before that: nothing may be saved).
 * @typedef {{ conflicts: SyncConflict[], result: SyncResult | null }} SyncMerge
 */

/**
 * One side's entry for a kind and id.
 * @typedef {{ type: 'record', record: Song | Setlist } | { type: 'mark', mark: DeletionMark }} Entry
 */

const keyOf = (kind, id) => `${kind}:${id}`;
const timeOf = (entry) => Date.parse(entry.type === 'record' ? entry.record.updatedAt : entry.mark.deletedAt);
const timeText = (entry) => (entry.type === 'record' ? entry.record.updatedAt : entry.mark.deletedAt);
const recordEntry = (kind, record) => (kind === 'song' ? songEntry(record) : setlistEntry(record));

// The synced fields of a record without its times, as JSON: "the same content".
const contentOf = (kind, record) => {
  const { createdAt, updatedAt, ...content } = recordEntry(kind, record);
  return JSON.stringify(content);
};
const sameEntry = (kind, a, b) => {
  if (a === undefined || b === undefined) return a === b;
  if (a.type !== b.type) return false;
  if (a.type === 'mark') return a.mark.deletedAt === b.mark.deletedAt;
  return JSON.stringify(recordEntry(kind, a.record)) === JSON.stringify(recordEntry(kind, b.record));
};
// The same content: not a change for the counts. Two marks are the same delete, and
// a mark for a record the side never had changes nothing it shows.
const sameContent = (kind, a, b) => {
  if (a?.type === 'mark' && b === undefined) return true;
  if (a === undefined || b === undefined) return a === b;
  if (a.type !== b.type) return false;
  return a.type === 'mark' || contentOf(kind, a.record) === contentOf(kind, b.record);
};
// The later of two entries; the cloud's on a tie (nothing to send then).
const later = (mine, cloud) => (timeOf(mine) > timeOf(cloud) ? mine : cloud);
const isUntouchedSample = (entry) => entry.type === 'record' && entry.record.updatedAt === SAMPLE_TIME;

/**
 * The entries of one kind on one side, by id.
 * @param {Kind} kind
 * @param {Array<Song | Setlist>} records
 * @param {DeletionMark[]} marks
 * @returns {Map<string, Entry>}
 */
function entriesOf(kind, records, marks) {
  const entries = new Map(records.map((record) => [record.id, /** @type {Entry} */ ({ type: 'record', record })]));
  for (const mark of marks) if (mark.kind === kind) entries.set(mark.id, { type: 'mark', mark });
  return entries;
}

/**
 * Decides one entry by the rules of the header.
 * @param {Kind} kind
 * @param {Entry | undefined} mine
 * @param {Entry | undefined} cloud
 * @param {string | undefined} remembered the base's time
 * @returns {{ entry: Entry } | { conflict: true }}
 */
function decide(kind, mine, cloud, remembered) {
  if (cloud === undefined) return { entry: /** @type {Entry} */ (mine) };
  if (mine === undefined) return { entry: cloud };
  const base = remembered === undefined ? Number.NaN : Date.parse(remembered);
  const first = Number.isNaN(base);
  if (!first) {
    const mineChanged = timeOf(mine) > base;
    const cloudChanged = timeOf(cloud) > base;
    if (!cloudChanged) return { entry: mine };
    if (!mineChanged) return { entry: cloud };
  }
  if (mine.type === 'mark' && cloud.type === 'mark') return { entry: later(mine, cloud) };
  if (mine.type !== cloud.type) {
    if (!first) return { entry: mine.type === 'record' ? mine : cloud };
    const record = mine.type === 'record' ? mine : cloud;
    const mark = mine.type === 'mark' ? mine : cloud;
    return { entry: timeOf(record) > timeOf(mark) ? record : mark };
  }
  if (sameContent(kind, mine, cloud)) return { entry: later(mine, cloud) };
  if (first && isUntouchedSample(mine)) return { entry: cloud };
  if (first && isUntouchedSample(cloud)) return { entry: mine };
  return { conflict: true };
}

/**
 * Takes the deleted songs out of a setlist entry; the setlist keeps its times.
 * @param {Entry | undefined} entry
 * @param {Set<string>} deletedSongs
 * @returns {Entry | undefined}
 */
function withoutDeletedSongs(entry, deletedSongs) {
  if (entry?.type !== 'record') return entry;
  const setlist = /** @type {Setlist} */ (entry.record);
  if (!setlist.songIds.some((id) => deletedSongs.has(id))) return entry;
  return { type: 'record', record: { ...setlist, songIds: setlist.songIds.filter((id) => !deletedSongs.has(id)) } };
}

// The collation of the song list (songs.js), for the order of the conflicts.
const collator = new Intl.Collator('en', { usage: 'sort' });

/**
 * One decided song or setlist: its entries on both sides as read, the entries as
 * compared (a setlist without the deleted songs), and the merged entry.
 * @typedef {object} Decided
 * @property {Kind} kind
 * @property {string} id
 * @property {Entry | undefined} mine
 * @property {Entry | undefined} cloud
 * @property {{ mine: Entry | undefined, cloud: Entry | undefined }} counted
 * @property {Entry} merged
 */

/**
 * What the decisions of every entry give (phase 1 of the merge).
 * @typedef {object} Decisions
 * @property {SyncConflict[]} songConflicts
 * @property {SyncConflict[]} setlistConflicts
 * @property {Decided[]} decided the decided entries, songs first, each kind by id
 * @property {Array<{ kind: Kind, mine: Song | Setlist }>} copies this device's versions
 *   of the conflicts decided by Keep both, to add under new ids
 * @property {Array<{ kind: Kind, id: string, entry: Entry }>} keptInCloud the cloud's
 *   entries left as they are (damaged on this device)
 * @property {boolean} undecided a conflict has no choice yet
 */

/**
 * Phase 1: decides every song, then every setlist without the songs that end up
 * deleted; a conflict is decided by its choice, if it has one.
 * @param {DeviceSyncLibrary} device
 * @param {SyncLibrary} remote
 * @param {Map<string, string>} remembered the base's times by key
 * @param {Map<string, ConflictChoice>} choices
 * @param {string} now
 * @returns {Decisions}
 */
function decideAll(device, remote, remembered, choices, now) {
  /** @type {Decisions} */
  const decisions = { songConflicts: [], setlistConflicts: [], decided: [], copies: [], keptInCloud: [], undecided: false };
  const context = { decisions, remembered, choices, now };
  decideKind(
    context,
    'song',
    entriesOf('song', device.songs, device.deleted),
    entriesOf('song', remote.songs, remote.deleted),
    new Set(device.damaged.songs),
    (entry) => entry,
  );
  const deletedSongs = new Set(decisions.decided.filter((item) => item.merged.type === 'mark').map((item) => item.id));
  decideKind(
    context,
    'setlist',
    entriesOf('setlist', device.setlists, device.deleted),
    entriesOf('setlist', remote.setlists, remote.deleted),
    new Set(device.damaged.setlists),
    (entry) => withoutDeletedSongs(entry, deletedSongs),
  );
  return decisions;
}

/**
 * Decides every entry of one kind, in the order of the ids, into `context.decisions`.
 * @param {{ decisions: Decisions, remembered: Map<string, string>, choices: Map<string, ConflictChoice>, now: string }} context
 * @param {Kind} kind
 * @param {Map<string, Entry>} mineEntries
 * @param {Map<string, Entry>} cloudEntries
 * @param {Set<string>} damaged
 * @param {(entry: Entry | undefined) => Entry | undefined} clean the change made before the comparison
 */
function decideKind({ decisions, remembered, choices, now }, kind, mineEntries, cloudEntries, damaged, clean) {
  const ids = [...new Set([...mineEntries.keys(), ...cloudEntries.keys(), ...damaged])].sort();
  for (const id of ids) {
    const key = keyOf(kind, id);
    if (damaged.has(id)) {
      const entry = cloudEntries.get(id);
      if (entry !== undefined) decisions.keptInCloud.push({ kind, id, entry });
      continue;
    }
    const mine = mineEntries.get(id);
    const theirs = cloudEntries.get(id);
    const counted = { mine: clean(mine), cloud: clean(theirs) };
    const outcome = decide(kind, counted.mine, counted.cloud, remembered.get(key));
    if ('entry' in outcome) {
      decisions.decided.push({ kind, id, mine, cloud: theirs, counted, merged: outcome.entry });
      continue;
    }
    const mineRecord = /** @type {any} */ (/** @type {{ record: Song | Setlist }} */ (counted.mine).record);
    const cloudRecord = /** @type {any} */ (/** @type {{ record: Song | Setlist }} */ (counted.cloud).record);
    (kind === 'song' ? decisions.songConflicts : decisions.setlistConflicts).push({ key, kind, mine: mineRecord, cloud: cloudRecord });
    const choice = choices.get(key);
    if (!CONFLICT_CHOICES.includes(/** @type {ConflictChoice} */ (choice))) {
      decisions.undecided = true;
      continue;
    }
    /** @type {Entry} */
    let merged = { type: 'record', record: cloudRecord };
    if (choice === 'keep-mine') {
      merged = { type: 'record', record: { ...mineRecord, updatedAt: changeTime(now, mineRecord.updatedAt, cloudRecord.updatedAt) } };
    } else if (choice === 'keep-both') {
      decisions.copies.push({ kind, mine: mineRecord });
    }
    decisions.decided.push({ kind, id, mine, cloud: theirs, counted, merged });
  }
}

/**
 * Phase 2, Keep both: this device's versions become new songs and setlists under new
 * ids, with a number after the title or name that no song or setlist of the merged
 * library has. A copy is new on both sides; it holds this device's content, so it
 * counts as sent only.
 * @param {Decided[]} decided the decided entries
 * @param {Array<{ kind: Kind, mine: Song | Setlist }>} copies
 * @param {() => string} newId
 * @returns {Decided[]} the copies, in the order of `copies`
 */
function keepBothCopies(decided, copies, newId) {
  const songNames = new Set();
  const setlistNames = new Set();
  for (const { kind, merged } of decided) {
    if (merged.type !== 'record') continue;
    if (kind === 'song') {
      const song = /** @type {Song} */ (merged.record);
      songNames.add(songNameKey(song.title, song.artist));
    }
    else setlistNames.add(foldText(/** @type {Setlist} */ (merged.record).name));
  }
  /** @type {Decided[]} */
  const added = [];
  const addCopy = (kind, id, record) => {
    /** @type {Entry} */
    const merged = { type: 'record', record };
    added.push({ kind, id, mine: undefined, cloud: undefined, counted: { mine: merged, cloud: undefined }, merged });
  };
  for (const { kind, mine } of copies) {
    const id = newId();
    if (kind === 'song') {
      const song = /** @type {Song} */ (mine);
      const title = numberedName(song.title, SONG_FIELD_LIMITS.title, (name) => songNames.has(songNameKey(name, song.artist)));
      songNames.add(songNameKey(title, song.artist));
      addCopy(kind, id, { ...song, id, title });
    } else {
      const setlist = /** @type {Setlist} */ (mine);
      const name = numberedName(setlist.name, SETLIST_LIMITS.name, (other) => setlistNames.has(foldText(other)));
      setlistNames.add(foldText(name));
      addCopy(kind, id, { ...setlist, id, name });
    }
  }
  return added;
}

/**
 * Phase 3: the writes on both sides, the base and the counts of a merge with every
 * entry decided.
 * @param {Decided[]} decided every decided entry, the copies of Keep both included
 * @param {Array<{ kind: Kind, id: string, entry: Entry }>} keptInCloud
 * @param {DeviceSyncLibrary} device
 * @param {SyncLibrary | null} cloud the cloud's file as read
 * @param {BaseEntry[]} base the stored base
 * @returns {SyncResult}
 */
function buildResult(decided, keptInCloud, device, cloud, base) {
  /** @type {SyncResult} */
  const result = {
    device: { songs: [], setlists: [], deleted: [] },
    cloud: null,
    base: base.filter((entry) => (entry.kind === 'song' ? device.damaged.songs : device.damaged.setlists).includes(entry.id)),
    received: 0,
    sent: 0,
  };
  /** @type {SyncLibrary} */
  const library = { songs: [], setlists: [], deleted: [] };
  let cloudChanged = cloud === null;
  for (const { kind, id, mine, cloud: theirs, counted, merged } of decided) {
    if (merged.type === 'record') {
      (kind === 'song' ? library.songs : library.setlists).push(/** @type {any} */ (merged.record));
    } else {
      library.deleted.push({ kind, id, deletedAt: merged.mark.deletedAt });
    }
    result.base.push({ kind, id, updatedAt: timeText(merged) });
    if (!sameEntry(kind, merged, mine)) {
      if (merged.type === 'record') (kind === 'song' ? result.device.songs : result.device.setlists).push(/** @type {any} */ (merged.record));
      else result.device.deleted.push({ kind, id, deletedAt: merged.mark.deletedAt });
    }
    if (!sameEntry(kind, merged, theirs)) cloudChanged = true;
    if (!sameContent(kind, merged, counted.mine)) result.received += 1;
    if (!sameContent(kind, merged, counted.cloud)) result.sent += 1;
  }
  for (const { kind, id, entry } of keptInCloud) {
    if (entry.type === 'record') (kind === 'song' ? library.songs : library.setlists).push(/** @type {any} */ (entry.record));
    else library.deleted.push({ kind, id, deletedAt: entry.mark.deletedAt });
  }
  if (cloudChanged) result.cloud = library;
  return result;
}

/**
 * Merges the library on this device with the library in the cloud (sync.md, "Merge").
 * Without a choice for every conflict, `result` is null and only the conflicts are
 * returned; called again with the choices (by the conflicts' `key`), it returns the
 * result. Choices for keys that are not conflicts are ignored.
 * @param {object} input
 * @param {DeviceSyncLibrary} input.device
 * @param {SyncLibrary | null} input.cloud the checked cloud file (sync-file.js); null
 *   when the cloud has no file yet
 * @param {BaseEntry[]} input.base what was remembered at the last sync; empty on the
 *   first sync of the device
 * @param {Map<string, ConflictChoice>} [input.choices] the user's choices by conflict key
 * @param {string} input.now the time of the sync, an ISO date-time (Keep mine gives the
 *   kept version a change time later than both versions: domain/change-time.js)
 * @param {() => string} input.newId makes a new random id (Keep both)
 * @returns {SyncMerge}
 */
export function mergeLibraries({ device, cloud, base, choices = new Map(), now, newId }) {
  const remote = cloud ?? { songs: [], setlists: [], deleted: [] };
  const remembered = new Map(base.map((entry) => [keyOf(entry.kind, entry.id), entry.updatedAt]));
  const { songConflicts, setlistConflicts, decided, copies, keptInCloud, undecided } = decideAll(device, remote, remembered, choices, now);

  // Songs by title (as the song list), then setlists by name.
  const conflicts = [
    ...songConflicts.sort((a, b) => collator.compare(a.mine.title, b.mine.title) || collator.compare(a.mine.artist, b.mine.artist) || collator.compare(a.key, b.key)),
    ...setlistConflicts.sort((a, b) => collator.compare(a.mine.name, b.mine.name) || collator.compare(a.key, b.key)),
  ];
  if (undecided) return { conflicts, result: null };

  const all = [...decided, ...keepBothCopies(decided, copies, newId)];
  return { conflicts, result: buildResult(all, keptInCloud, device, cloud, base) };
}
