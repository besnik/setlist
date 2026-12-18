// The connection of this device to a cloud (product spec sync.md, "Disconnect", "Reset
// data"): whether one is connected here, and forgetting it. The Sync section of Settings
// (ui/sync-flow.js) and Reset data (ui/screens/settings-screen.js) both use it.

import { CONNECTORS, worksAt } from './connectors.js';
import { forgetSyncState, getSyncState } from './sync-state.js';

/**
 * Forgets the connection of this device: the connection, and the sign-in of this tab
 * in every connector. The sync base is the caller's (Disconnect forgets it first,
 * Reset data clears it with the songs).
 * @param {readonly import('./connectors.js').SyncConnector[]} [connectors]
 * @returns {Promise<void>}
 */
export async function forgetSyncConnection(connectors = CONNECTORS) {
  await forgetSyncState();
  for (const connector of connectors) await connector.signOut();
}

/**
 * Whether a cloud is connected now, at this address (the Reset data question says so).
 * @param {string} origin the app's origin, e.g. location.origin
 * @param {readonly import('./connectors.js').SyncConnector[]} [connectors]
 * @returns {Promise<boolean>}
 */
export async function isSyncConnected(origin, connectors = CONNECTORS) {
  const state = await getSyncState();
  return connectors.some((connector) => worksAt(connector, origin) && connector.id === state.provider);
}
