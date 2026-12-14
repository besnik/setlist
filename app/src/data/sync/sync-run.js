// The run of Sync now (product spec sync.md, "Sync now", "Conflicts"; ADR P-0014):
// the steps between the user's tap and the line that says what happened. It knows
// the connector contract (connectors.js), never a provider.
//
// One try: read the cloud's sync file and check it (domain/sync-file.js) → read this
// device's side (library-repository.js) → merge (domain/sync-merge.js); given
// conflicts, ask the user, merge again with the choices and check that the cloud file
// did not change meanwhile → save on the device in one transaction → write the cloud
// file when it differs. A cloud file written by another device between the read and
// the write, or a change on the device in another tab between its read and the save,
// starts a new try; after three tries the run gives up. Only then is the time of the
// last sync saved. A failure at any step leaves the device either all merged or not
// changed, and never writes a damaged cloud file.
//
// Given this tab holds no valid sign-in, the run leaves for the provider's sign-in
// and ends; the connector brings the user back and the caller starts the run again.
// One run at a time across the tabs of the app (Web Locks; without them, the run
// goes on alone).
//
// Expected failures are returned, not thrown, as the reason the UI words; unexpected
// errors are returned as `unavailable` with the error, for the app's log.

import { syncErrorCode } from './connectors.js';
import { applySync, readSyncInput } from '../library-repository.js';
import { STORAGE_FAILURES } from '../database.js';
import { saveLastSync } from './sync-state.js';
import { mergeLibraries } from '../../domain/sync-merge.js';
import { readSyncFile, writeSyncFile } from '../../domain/sync-file.js';

/** How many times the run reads and merges again before it gives up. */
export const TRIES = 3;

/**
 * Why a sync failed (sync.md, "Sync now"):
 * - `offline`, `denied`, `cloud-full`, `too-big`, `unavailable`: as the connector's
 *   error (connectors.js); `unavailable` also for anything unexpected;
 * - `busy`: the cloud file or the device kept changing, three tries;
 * - `changed-meanwhile`: the cloud file or the device changed while the user decided
 *   the conflicts;
 * - `storage`: the device's storage is full or not available;
 * - `newer-version`: the cloud file was written by a newer version of the app;
 * - `damaged`: the cloud file cannot be read.
 * @typedef {'offline' | 'denied' | 'cloud-full' | 'too-big' | 'unavailable' | 'busy' | 'changed-meanwhile' | 'storage' | 'newer-version' | 'damaged'} SyncFailure
 */

/**
 * How a run ended.
 * - `synced`: both sides hold the merge; `received` and `sent` count the songs and
 *   setlists whose content changed on this device and in the cloud; `at` is the time
 *   of the last sync now saved.
 * - `signing-in`: the page is leaving for the provider's sign-in.
 * - `cancelled`: the user cancelled the conflicts; nothing was changed.
 * - `failed`: nothing more was changed (see SyncFailure); `error` is the cause for
 *   the app's log, when there is one.
 * @typedef {{ status: 'synced', received: number, sent: number, at: string }
 *   | { status: 'signing-in' }
 *   | { status: 'cancelled' }
 *   | { status: 'failed', reason: SyncFailure, error?: unknown }} SyncOutcome
 */

/**
 * Asks the user about the conflicts (sync.md, "Conflicts"): resolves with a choice
 * for each, by its key, or null when the user cancelled.
 * @typedef {(conflicts: import('../../domain/sync-merge.js').SyncConflict[]) => Promise<Map<string, import('../../domain/sync-merge.js').ConflictChoice> | null>} AskConflicts
 */

/**
 * What the run uses besides the connector; tests pass their own.
 * @typedef {object} SyncRunParts
 * @property {{ readSyncInput: typeof readSyncInput, applySync: typeof applySync }} library
 * @property {(time: string) => Promise<void>} saveLastSync
 * @property {() => boolean} online
 * @property {() => string} now an ISO date-time
 * @property {() => string} newId
 * @property {<T>(run: () => Promise<T>) => Promise<T>} lock one run at a time across tabs
 */

/** @type {SyncRunParts} */
const APP_PARTS = {
  library: { readSyncInput, applySync },
  saveLastSync,
  online: () => globalThis.navigator?.onLine !== false,
  now: () => new Date().toISOString(),
  newId: () => crypto.randomUUID(),
  lock: (run) => (globalThis.navigator?.locks ? globalThis.navigator.locks.request('setlist.sync', run) : run()),
};

/**
 * A step of a try that ends the run.
 * @param {SyncOutcome} outcome
 */
class RunEnd extends Error {
  constructor(outcome) {
    super('the run ends');
    this.outcome = outcome;
  }
}

const fail = (reason, error) => new RunEnd(error === undefined ? { status: 'failed', reason } : { status: 'failed', reason, error });
const STARTS_AGAIN = 'again';

/**
 * Runs Sync now with this provider (see the header).
 * @param {import('./connectors.js').SyncConnector} connector
 * @param {AskConflicts} ask
 * @param {Partial<SyncRunParts>} [parts]
 * @returns {Promise<SyncOutcome>}
 */
export async function syncNow(connector, ask, parts = {}) {
  const run = { ...APP_PARTS, ...parts };
  if (!run.online()) return { status: 'failed', reason: 'offline' };
  if (!connector.hasToken()) return leaveForSignIn(connector);
  return run.lock(() => tries(connector, ask, run));
}

/**
 * The tries of one run, inside the lock.
 * @param {import('./connectors.js').SyncConnector} connector
 * @param {AskConflicts} ask
 * @param {SyncRunParts} run
 * @returns {Promise<SyncOutcome>}
 */
async function tries(connector, ask, run) {
  let received = 0;
  try {
    for (let attempt = 1; attempt <= TRIES; attempt += 1) {
      const done = await oneTry(connector, ask, run);
      if (done === STARTS_AGAIN) continue;
      received += done.received;
      if (!done.finished) continue;
      const at = run.now();
      await run.saveLastSync(at);
      return { status: 'synced', received, sent: done.sent, at };
    }
    return { status: 'failed', reason: 'busy' };
  } catch (error) {
    // The sign-in expired mid-way: the next run after it sends what the cloud lacks.
    if (syncErrorCode(error) === 'sign-in-needed') return leaveForSignIn(connector);
    return failure(error);
  }
}

/**
 * One try. Resolves with STARTS_AGAIN when nothing was saved and the run should read
 * again; with `finished: false` when the device was saved but the cloud file changed
 * before the write (the next try sends again what the cloud lacks); throws RunEnd or
 * the error of a step to end the run.
 * @param {import('./connectors.js').SyncConnector} connector
 * @param {AskConflicts} ask
 * @param {SyncRunParts} run
 * @returns {Promise<typeof STARTS_AGAIN | { finished: boolean, received: number, sent: number }>}
 */
async function oneTry(connector, ask, run) {
  const remote = await connector.read();
  const cloud = checkedCloud(remote.text);
  const input = await run.library.readSyncInput();
  const merge = { device: input.device, cloud, base: input.base, now: run.now(), newId: run.newId };
  let { conflicts, result } = mergeLibraries(merge);
  const asked = conflicts.length > 0;
  if (asked) {
    const choices = await ask(conflicts);
    if (choices === null) throw new RunEnd({ status: 'cancelled' });
    ({ result } = mergeLibraries({ ...merge, choices }));
    if (result === null) throw new Error('syncNow: a conflict was left without a choice.');
    if ((await connector.read()).revision !== remote.revision) throw fail('changed-meanwhile');
  }
  const saved = await run.library.applySync(/** @type {import('../../domain/sync-merge.js').SyncResult} */ (result), input);
  if (!saved) {
    if (asked) throw fail('changed-meanwhile');
    return STARTS_AGAIN;
  }
  const { received, sent, cloud: library } = /** @type {import('../../domain/sync-merge.js').SyncResult} */ (result);
  if (library === null) return { finished: true, received, sent };
  try {
    await connector.write(writeSyncFile(library, run.now()), remote.revision);
  } catch (error) {
    if (syncErrorCode(error) !== 'remote-changed') throw error;
    return { finished: false, received, sent };
  }
  return { finished: true, received, sent };
}

/**
 * The checked library of the cloud's file text; null when there is no file yet.
 * Throws RunEnd when the file cannot be used: it is never overwritten.
 * @param {string | null} text
 * @returns {import('../../domain/sync-file.js').SyncLibrary | null}
 */
function checkedCloud(text) {
  if (text === null) return null;
  const read = readSyncFile(text);
  if (!read.ok) throw fail(read.error.code);
  return read.library;
}

/**
 * Leaves for the provider's sign-in.
 * @param {import('./connectors.js').SyncConnector} connector
 * @returns {Promise<SyncOutcome>}
 */
async function leaveForSignIn(connector) {
  try {
    await connector.signIn();
  } catch (error) {
    return failure(error);
  }
  return { status: 'signing-in' };
}

/**
 * The outcome of an error that ends the run.
 * @param {unknown} error
 * @returns {SyncOutcome}
 */
function failure(error) {
  if (error instanceof RunEnd) return error.outcome;
  const code = syncErrorCode(error);
  // A sign-in or a changed file reported where the run does not expect it: a bug of the connector.
  if (code === 'sign-in-needed' || code === 'sign-in-cancelled' || code === 'remote-changed') return { status: 'failed', reason: 'unavailable', error };
  if (code !== null) return { status: 'failed', reason: code, error };
  if (STORAGE_FAILURES.has(/** @type {{ name?: string }} */ (error)?.name)) return { status: 'failed', reason: 'storage', error };
  return { status: 'failed', reason: 'unavailable', error };
}
