// The sync connectors (product spec sync.md; ADR P-0014; M104, "Providers are
// replaceable"): the one narrow contract every cloud provider implements, its errors,
// and the registry the Sync section lists the providers from. A connector knows only
// its own cloud's sign-in and file API; the merge, the sync file and the run of Sync
// now (sync-run.js) know only this contract. Adding a provider means one new module
// or folder named after it (ARCHITECTURE.md, "Layers of the app") and its entry here.

import { GOOGLE_DRIVE } from './google-drive.js';

export { SYNC_ERROR_CODES, syncError, syncErrorCode } from './sync-error.js';

/**
 * A cloud provider the library can be synced with. Every method that talks to the
 * cloud fails with a SyncError (see sync-error.js) for the failures the user is told
 * about; anything else is a bug.
 * @typedef {object} SyncConnector
 * @property {string} id stable, stored in the sync state (sync-state.js)
 * @property {string} name the provider's name the UI shows, e.g. "Google Drive"
 * @property {readonly string[]} origins the addresses of the app the provider's
 *   sign-in is registered for; the first is the app's own address (prod), named by
 *   the Sync section elsewhere ("Sync works only in the app at …")
 * @property {{ account: string, url: string }} accessPage the provider's page where the
 *   user removes the app's access, and the name of the account it belongs to (e.g.
 *   "Google"), for its link in the line after Disconnect
 * @property {() => Promise<void>} signIn leaves the page for the provider's sign-in;
 *   the answer comes back to the app's address (finishSignIn)
 * @property {(url: string) => Promise<boolean>} finishSignIn reads the answer of a
 *   sign-in this tab started from the address and removes it from there; false when
 *   the address holds no answer; fails with `sign-in-cancelled` or `sign-in-needed`
 *   (an answer that does not belong to this tab)
 * @property {() => boolean} hasToken whether this tab holds a valid sign-in
 * @property {() => Promise<string>} account the account the provider reports (an
 *   e-mail address)
 * @property {() => Promise<void>} signOut forgets the sign-in of this tab
 * @property {() => Promise<CloudFile>} read the one sync file
 * @property {(text: string, revision: string | null) => Promise<{ revision: string }>} write
 *   replaces the sync file (creates it when `revision` is null); fails with
 *   `remote-changed` when the file is no longer at `revision`
 */

/**
 * The sync file as the cloud holds it: its text and an opaque revision that changes
 * with every write; both null when the cloud has no file yet.
 * @typedef {{ text: string, revision: string } | { text: null, revision: null }} CloudFile
 */

/**
 * The providers of the app, in the order the Sync section lists them.
 * @type {readonly SyncConnector[]}
 */
export const CONNECTORS = Object.freeze([GOOGLE_DRIVE]);

/**
 * The connector with this id, or null (e.g. a stored id of a provider the app no
 * longer has).
 * @param {string | null} id
 * @param {readonly SyncConnector[]} [connectors] the registry (tests pass their own)
 * @returns {SyncConnector | null}
 */
export function findConnector(id, connectors = CONNECTORS) {
  return connectors.find((connector) => connector.id === id) ?? null;
}

/**
 * Whether the provider's sign-in works at this address of the app: only at the
 * addresses it is registered for (not on previews; sync.md, "Where sync is offered").
 * @param {SyncConnector} connector
 * @param {string} origin the app's origin, e.g. location.origin
 * @returns {boolean}
 */
export function worksAt(connector, origin) {
  return connector.origins.includes(origin);
}
