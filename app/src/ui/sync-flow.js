// What the Sync section of the Settings screen does (product spec sync.md, "Connect",
// "Coming back from the sign-in", "Sync now", "Disconnect"; UX "Sync section"). The
// Settings screen renders the card and starts this on it; the card is rendered again
// (components/sync-section.js) after each step, and its message line is filled after
// the card, so a screen reader reads it as a status. The line belongs to the screen:
// leaving Settings forgets it.
//
// - Connect: leaves for the provider's sign-in (connectors.js); offline, it says so.
// - Coming back from the sign-in (ui/sync-sign-in.js): with no provider connected, a
//   finished sign-in is the connect — the account is asked, the connection saved, and
//   a first sync runs; with this provider connected, it is the sync that left for the
//   sign-in, which continues on its own. A cancelled or unfinished sign-in only says so.
// - Sync now: data/sync/sync-run.js, while the button shows that it works and both
//   buttons are disabled (one sync across tabs is the run's lock). A sync that leaves
//   for the sign-in keeps the card as it is until the page leaves. Refused access
//   (`denied`) disconnects, so the card offers Connect again.
// - Disconnect: forgets the sync base (the next sync is a first sync), the connection
//   and the sign-in of this tab; the songs and the cloud's copy stay.
//
// The conflict questions come with T-145: until then a sync that finds conflicts is
// cancelled (nothing is changed) and the count goes to the log.

import { CONNECTORS, findConnector, syncErrorCode, worksAt } from '../data/sync/connectors.js';
import { syncNow } from '../data/sync/sync-run.js';
import { NOT_CONNECTED, forgetSyncState, getSyncState, saveConnection } from '../data/sync/sync-state.js';
import { forgetSyncBase } from '../data/library-repository.js';
import { STORAGE_FAILURES } from '../data/database.js';
import { delegate } from './events.js';
import { render } from './html.js';
import { log } from './log.js';
import { takeSyncSignIn } from './sync-sign-in.js';
import {
  SYNC_ACTIONS, SYNC_MESSAGES, SYNC_MESSAGE_CLASS, disconnectedMessage, failureMessage, syncMessage, syncSection, syncedMessage,
} from './components/sync-section.js';

/**
 * The connectors whose sign-in works at this address; none on a preview.
 * @param {string} origin
 * @param {readonly import('../data/sync/connectors.js').SyncConnector[]} [connectors]
 */
const availableAt = (origin, connectors = CONNECTORS) => connectors.filter((connector) => worksAt(connector, origin));

/**
 * The first content of the card, for the Settings screen's view.
 * @param {import('../data/sync/sync-state.js').SyncState} state
 * @returns {import('./components/sync-section.js').SyncCard}
 */
export function syncCard(state) {
  return cardOf(state, false);
}

/**
 * What the card shows for this sync state.
 * @param {import('../data/sync/sync-state.js').SyncState} state
 * @param {boolean} syncing
 * @returns {import('./components/sync-section.js').SyncCard}
 */
function cardOf(state, syncing) {
  const available = availableAt(location.origin);
  if (available.length === 0) return { state: 'preview', address: CONNECTORS[0].origins[0] };
  const connected = available.find((connector) => connector.id === state.provider);
  if (connected === undefined) return { state: 'not-connected', providers: available.map(({ id, name }) => ({ id, name })) };
  return { state: 'connected', provider: connected.name, account: state.account, lastSync: state.lastSync, now: new Date(), syncing };
}

/**
 * Forgets the connection of this device: the connection, and the sign-in of this tab
 * in every connector. The sync base is the caller's (Disconnect forgets it first,
 * Reset data clears it with the songs).
 * @returns {Promise<void>}
 */
export async function forgetSyncConnection() {
  await forgetSyncState();
  for (const connector of CONNECTORS) await connector.signOut();
}

/**
 * Whether a cloud is connected now (the Reset data question says so).
 * @returns {Promise<boolean>}
 */
export async function isSyncConnected() {
  const state = await getSyncState();
  return availableAt(location.origin).some((connector) => connector.id === state.provider);
}

/**
 * Starts the Sync section on its card: its actions, and the answer of a sign-in the
 * app came back with. Returns a function that stops it (the screen is left; a sync
 * that runs goes on, without a line).
 * @param {HTMLElement} card the section's card, rendered with syncCard
 * @param {import('../data/sync/sync-state.js').SyncState} loaded the state the card was rendered with
 * @returns {() => void}
 */
export function startSyncFlow(card, loaded) {
  let state = loaded;
  let syncing = false;
  let shown = true;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let lineTimer;

  // Renders the card, then puts the line into its status region.
  const show = (/** @type {import('./components/sync-section.js').SyncMessage | null} */ message, { focus = false } = {}) => {
    if (!shown) return;
    const hadFocus = card.contains(document.activeElement) || document.activeElement === document.body;
    render(card, syncSection(cardOf(state, syncing)));
    clearTimeout(lineTimer);
    if (message !== null) {
      lineTimer = setTimeout(() => {
        const line = card.querySelector(`.${SYNC_MESSAGE_CLASS}`);
        if (line === null) return;
        line.classList.toggle(`${SYNC_MESSAGE_CLASS}--failure`, message.failure);
        render(line, syncMessage(message));
      });
    }
    if (focus && hadFocus) /** @type {HTMLElement | null} */ (card.querySelector('button:not(:disabled)'))?.focus({ preventScroll: true });
  };

  const connectorOf = (id) => findConnector(id, availableAt(location.origin));

  // Sync now with the connected provider, from a tap or after the sign-in.
  const runSync = async (/** @type {import('../data/sync/connectors.js').SyncConnector} */ connector) => {
    if (syncing) return;
    syncing = true;
    show(null);
    const outcome = await syncNow(connector, askConflicts);
    if (outcome.status === 'signing-in') return; // the page leaves; the card stays as it is
    syncing = false;
    state = await getSyncState();
    show(await messageOf(outcome, connector), { focus: true });
  };

  // The line of a run that ended; refused access disconnects.
  const messageOf = async (/** @type {import('../data/sync/sync-run.js').SyncOutcome} */ outcome, connector) => {
    if (outcome.status === 'synced') return syncedMessage(outcome.received, outcome.sent);
    if (outcome.status !== 'failed') return SYNC_MESSAGES.cancelled;
    logFailure(outcome);
    if (outcome.reason === 'denied') state = await disconnect();
    return failureMessage(outcome.reason, connector.name);
  };

  const connect = async (_event, button) => {
    const connector = connectorOf(button.dataset.provider ?? null);
    if (connector === null || syncing) return;
    if (navigator.onLine === false) {
      show(failureMessage('offline', connector.name), { focus: true });
      return;
    }
    try {
      await connector.signIn();
    } catch (error) {
      log.error(`Could not start the sign-in to ${connector.name}`, error);
      show(failureMessage('unavailable', connector.name), { focus: true });
    }
  };

  const tapSyncNow = () => {
    const connector = connectorOf(state.provider);
    if (connector !== null) return runSync(connector);
    return undefined;
  };

  const tapDisconnect = async () => {
    const connector = connectorOf(state.provider);
    if (connector === null || syncing) return;
    try {
      state = await disconnect();
    } catch (error) {
      if (!STORAGE_FAILURES.has(error?.name)) throw error;
      log.warn('Could not forget the sync base', error);
      show(failureMessage('storage', connector.name), { focus: true });
      return;
    }
    show(disconnectedMessage(connector), { focus: true });
  };

  // The connect that finished its sign-in: the account, the connection, a first sync.
  const finishConnect = async (/** @type {import('../data/sync/connectors.js').SyncConnector} */ connector) => {
    let account;
    try {
      account = await connector.account();
    } catch (error) {
      const code = syncErrorCode(error);
      if (code === null) throw error;
      log.warn(`Could not read the account of ${connector.name}`, error);
      show(code === 'sign-in-needed' || code === 'sign-in-cancelled' || code === 'remote-changed' ? SYNC_MESSAGES.signInNotFinished : failureMessage(code, connector.name));
      return;
    }
    await saveConnection(connector.id, account);
    state = await getSyncState();
    await runSync(connector);
  };

  // The answer of the sign-in the app came back with, when there is one.
  const continueSignIn = async () => {
    const answer = takeSyncSignIn();
    if (answer === null) return;
    card.scrollIntoView({ block: 'nearest' });
    const connector = connectorOf(answer.provider);
    if (connector === null) return;
    const connectedHere = state.provider === connector.id;
    if (answer.result === 'cancelled') show(connectedHere ? SYNC_MESSAGES.cancelled : SYNC_MESSAGES.signInCancelled);
    else if (answer.result === 'not-finished' || (state.provider !== null && !connectedHere)) show(SYNC_MESSAGES.signInNotFinished);
    else if (connectedHere) await runSync(connector);
    else await finishConnect(connector);
  };

  const stop = delegate(card, 'click', {
    [SYNC_ACTIONS.connect]: connect,
    [SYNC_ACTIONS.now]: tapSyncNow,
    [SYNC_ACTIONS.disconnect]: tapDisconnect,
  });
  continueSignIn();
  return () => {
    shown = false;
    clearTimeout(lineTimer);
    stop();
  };
}

/**
 * Disconnects this device: the sync base first (it may fail: then nothing is
 * forgotten), then the connection and the sign-in.
 * @returns {Promise<import('../data/sync/sync-state.js').SyncState>} the state now
 */
async function disconnect() {
  await forgetSyncBase();
  await forgetSyncConnection();
  return NOT_CONNECTED;
}

/**
 * Asks the user about the conflicts of a sync. Until the conflict questions are
 * built (T-145) the sync is cancelled: nothing is changed.
 * @type {import('../data/sync/sync-run.js').AskConflicts}
 */
async function askConflicts(conflicts) {
  log.info(`Sync cancelled: ${conflicts.length} changed on both sides`);
  return null;
}

/**
 * Logs why a sync failed: a bug or an unexpected answer as an error, an expected
 * failure (offline, a full cloud) as a warning.
 * @param {Extract<import('../data/sync/sync-run.js').SyncOutcome, { status: 'failed' }>} outcome
 */
function logFailure(outcome) {
  const unexpected = outcome.reason === 'unavailable' && syncErrorCode(outcome.error) === null;
  log[unexpected ? 'error' : 'warn'](`Sync failed: ${outcome.reason}`, ...(outcome.error === undefined ? [] : [outcome.error]));
}
