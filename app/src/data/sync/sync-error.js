// The errors of the sync connectors (product spec sync.md, "Sync now"; ADR P-0014):
// why a connector failed, as a code the UI words. Its own module so that a provider's
// connector (e.g. google-drive.js) and the registry (connectors.js) both use it
// without importing each other; connectors.js re-exports it.

/**
 * Why a connector failed, as the UI words it (sync.md, "Sync now"):
 * - `sign-in-needed`: no valid sign-in in this tab (none yet, or it expired);
 * - `sign-in-cancelled`: the user cancelled or refused the sign-in;
 * - `remote-changed`: the file changed since it was read (another device synced);
 * - `offline`: no connection;
 * - `denied`: the provider refuses access (the user removed the app's access);
 * - `cloud-full`: no space left in the cloud;
 * - `too-big`: the file is too big for the app to send;
 * - `unavailable`: the provider is not available, or anything else it reports.
 * @typedef {'sign-in-needed' | 'sign-in-cancelled' | 'remote-changed' | 'offline' | 'denied' | 'cloud-full' | 'too-big' | 'unavailable'} SyncErrorCode
 */

/** @type {readonly SyncErrorCode[]} */
export const SYNC_ERROR_CODES = Object.freeze(['sign-in-needed', 'sign-in-cancelled', 'remote-changed', 'offline', 'denied', 'cloud-full', 'too-big', 'unavailable']);

/**
 * Makes the error a connector fails with: `name` is 'SyncError', `code` says why.
 * @param {SyncErrorCode} code
 * @param {string} message details for the app's log, never shown to the user
 * @param {{ cause?: unknown }} [options]
 * @returns {Error & { code: SyncErrorCode }}
 */
export function syncError(code, message, options) {
  if (!SYNC_ERROR_CODES.includes(code)) throw new TypeError(`syncError: unknown code '${code}'`);
  return Object.assign(new Error(message, options), { name: 'SyncError', code });
}

/**
 * The code of a connector's error, or null for any other error.
 * @param {unknown} error
 * @returns {SyncErrorCode | null}
 */
export function syncErrorCode(error) {
  const { name, code } = /** @type {{ name?: unknown, code?: unknown }} */ (error ?? {});
  return name === 'SyncError' && SYNC_ERROR_CODES.includes(/** @type {SyncErrorCode} */ (code)) ? /** @type {SyncErrorCode} */ (code) : null;
}
