// The sync state of this device (product spec sync.md, "Sync now", "Disconnect"):
// which provider is connected, the account it reported and the time of the last
// sync. Kept in localStorage under one key, read afresh each time (another tab may
// have synced), and never synced itself. What is read is checked; text that cannot be
// used means not connected. When storage is refused, the state is kept in memory
// while the app is open (sharedText of settings-repository.js).

import { sharedText } from '../settings-repository.js';
import { parseJson } from '../../domain/library-file.js';
import { isDateTime } from '../../domain/song-fields.js';

const KEY = 'setlist.sync';

/**
 * @typedef {object} SyncState
 * @property {string | null} provider the id of the connected provider
 *   (connectors.js), null when none is connected
 * @property {string} account the account the provider reported ('' when unknown)
 * @property {string | null} lastSync the time of the last sync that finished, an
 *   ISO date-time; null when not synced yet
 */

/** @type {SyncState} */
export const NOT_CONNECTED = Object.freeze({ provider: null, account: '', lastSync: null });

/**
 * The sync state of a stored text: NOT_CONNECTED when there is none or it cannot be
 * used; a time that is not a date is left out.
 * @param {string | null} text
 * @returns {SyncState}
 */
export function readSyncState(text) {
  const data = text === null ? null : parseJson(text);
  if (typeof data !== 'object' || data === null || typeof data.provider !== 'string' || data.provider === '') return NOT_CONNECTED;
  return {
    provider: data.provider,
    account: typeof data.account === 'string' ? data.account : '',
    lastSync: isDateTime(data.lastSync) ? data.lastSync : null,
  };
}

const stored = sharedText(KEY);
const save = (state) => stored.write(JSON.stringify(state));

/**
 * The sync state as it is now.
 * @returns {Promise<SyncState>}
 */
export async function getSyncState() {
  return readSyncState(stored.read());
}

/**
 * Remembers that this provider is connected with this account, not synced yet.
 * @param {string} provider
 * @param {string} account
 * @returns {Promise<void>}
 */
export async function saveConnection(provider, account) {
  save({ provider, account, lastSync: null });
}

/**
 * Remembers the time of a sync that finished; nothing when no provider is connected
 * (disconnected in another tab meanwhile).
 * @param {string} time an ISO date-time
 * @returns {Promise<void>}
 */
export async function saveLastSync(time) {
  const state = readSyncState(stored.read());
  if (state.provider !== null) save({ ...state, lastSync: time });
}

/**
 * Forgets the connection (Disconnect, Reset data). Never throws when storage is refused.
 * @returns {Promise<void>}
 */
export async function forgetSyncState() {
  stored.remove(JSON.stringify(NOT_CONNECTED));
}
