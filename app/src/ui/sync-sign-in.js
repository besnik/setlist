// Coming back from a cloud's sign-in (product spec sync.md, "Coming back from the
// sign-in"): at the start of the app, before the router reads the address, each
// connector of the registry (data/sync/connectors.js) looks for the answer of its
// sign-in in the address and removes it from there. Given there was one, the app
// opens on the Settings screen, and the answer waits for the Sync section, which
// continues the connect or the sync that started the sign-in (T-144) or says that
// the sign-in did not finish.

import { CONNECTORS, syncErrorCode } from '../data/sync/connectors.js';
import { log } from './log.js';
import { SETTINGS_HASH } from './routes.js';

/**
 * The answer of a sign-in the app came back with:
 * - `finished`: this tab holds a valid sign-in now;
 * - `cancelled`: the user cancelled or did not allow the app's folder;
 * - `not-finished`: the answer does not belong to a sign-in this tab started (the
 *   tab or the app was closed meanwhile, the answer was altered, or it came back in
 *   another browser window), or the provider answered with an error.
 * @typedef {{ provider: string, result: 'finished' | 'cancelled' | 'not-finished' }} SignInAnswer
 */

/** @type {SignInAnswer | null} */
let answer = null;

/**
 * Finishes a sign-in the address answers (see the header). Never throws: the app
 * starts also when a connector fails here (the error is logged).
 * @returns {Promise<void>}
 */
export async function finishSyncSignIn() {
  for (const connector of CONNECTORS) {
    const result = await finishOne(connector);
    if (result === null) continue;
    answer = { provider: connector.id, result };
    history.replaceState(null, '', SETTINGS_HASH);
    return;
  }
}

/**
 * The answer of one connector's sign-in in the address, null when there is none.
 * @param {import('../data/sync/connectors.js').SyncConnector} connector
 * @returns {Promise<SignInAnswer['result'] | null>}
 */
async function finishOne(connector) {
  try {
    if (!(await connector.finishSignIn(location.href))) return null;
    log.info(`Signed in to ${connector.name}`);
    return 'finished';
  } catch (error) {
    const code = syncErrorCode(error);
    if (code === 'sign-in-cancelled') {
      log.info(`Sign-in to ${connector.name} cancelled`);
      return 'cancelled';
    }
    // Anything else, also a bug of the connector: the sign-in did not finish, the app starts.
    log[code === 'sign-in-needed' ? 'warn' : 'error'](`Sign-in to ${connector.name} did not finish`, error);
    return 'not-finished';
  }
}

/**
 * The answer of the sign-in the app came back with, once; null when there was none.
 * @returns {SignInAnswer | null}
 */
export function takeSyncSignIn() {
  const taken = answer;
  answer = null;
  return taken;
}
