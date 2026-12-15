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
// - Conflicts: the run asks ui/sync-conflicts.js, in the dialog of the Settings
//   screen, while the card stays busy behind it.
// - A page brought back from the browser's back-forward cache after it left for the
//   sign-in leaves the busy state (pageshow).

import { CONNECTORS, findConnector, syncErrorCode, worksAt } from '../data/sync/connectors.js';
import { syncNow } from '../data/sync/sync-run.js';
import { forgetSyncState, getSyncState, saveConnection } from '../data/sync/sync-state.js';
import { forgetSyncBase } from '../data/library-repository.js';
import { STORAGE_FAILURES } from '../data/database.js';
import { delegate } from './events.js';
import { render } from './html.js';
import { log } from './log.js';
import { takeSyncSignIn } from './sync-sign-in.js';
import { askSyncConflicts } from './sync-conflicts.js';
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
 * app came back with. Returns `stop` (the screen is left; a sync that runs goes on,
 * without a line) and `busy`, whether a sync or a disconnect runs now.
 * @param {HTMLElement} card the section's card, rendered with syncCard
 * @param {import('../data/sync/sync-state.js').SyncState} loaded the state the card was rendered with
 * @returns {{ stop: () => void, busy: () => boolean }}
 */
export function startSyncFlow(card, loaded) {
  let state = loaded;
  let syncing = false;
  let signingIn = false; // the sync left for the sign-in
  let leaving = false; // the connect left for the sign-in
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

  // Sync now with the connected provider, from a tap or after the sign-in. The card
  // always leaves the busy state with a line, also when a step throws.
  const runSync = async (/** @type {import('../data/sync/connectors.js').SyncConnector} */ connector) => {
    if (syncing) return;
    syncing = true;
    show(null);
    let message;
    try {
      const outcome = await syncNow(connector, askSyncConflicts);
      if (outcome.status === 'signing-in') { // the page leaves; the card stays as it is
        signingIn = true;
        return;
      }
      message = await messageOf(outcome, connector);
    } catch (error) {
      log.error('Sync failed', error);
      message = failureMessage('unavailable', connector.name);
    }
    await settle(message);
  };

  // Ends a busy state: the state as stored now, the card and its line.
  const settle = async (/** @type {import('./components/sync-section.js').SyncMessage} */ message) => {
    syncing = false;
    state = await getSyncState();
    show(message, { focus: true });
  };

  // The line of a run that ended; refused access disconnects.
  const messageOf = async (/** @type {import('../data/sync/sync-run.js').SyncOutcome} */ outcome, connector) => {
    if (outcome.status === 'synced') return syncedMessage(outcome.received, outcome.sent);
    if (outcome.status !== 'failed') return SYNC_MESSAGES.cancelled;
    logFailure(outcome);
    if (outcome.reason === 'denied' && !(await disconnectedOrLogged())) return failureMessage('storage', connector.name);
    return failureMessage(outcome.reason, connector.name);
  };

  const connect = async (_event, button) => {
    const connector = connectorOf(button.dataset.provider ?? null);
    if (connector === null || syncing || leaving) return;
    if (navigator.onLine === false) {
      show(failureMessage('offline', connector.name), { focus: true });
      return;
    }
    leaving = true;
    try {
      await connector.signIn();
    } catch (error) {
      leaving = false;
      log.error(`Could not start the sign-in to ${connector.name}`, error);
      show(failureMessage('unavailable', connector.name), { focus: true });
    }
  };

  const tapSyncNow = () => {
    const connector = connectorOf(state.provider);
    if (connector !== null) return runSync(connector);
    return undefined;
  };

  // Disconnect: both buttons are disabled meanwhile, as during a sync.
  const tapDisconnect = async () => {
    const connector = connectorOf(state.provider);
    if (connector === null || syncing) return;
    syncing = true;
    show(null);
    await settle((await disconnectedOrLogged()) ? disconnectedMessage(connector) : failureMessage('storage', connector.name));
  };

  // Disconnects; false when the sync base could not be forgotten (nothing was forgotten then).
  const disconnectedOrLogged = async () => {
    try {
      await disconnect();
      return true;
    } catch (error) {
      if (!STORAGE_FAILURES.has(error?.name)) throw error;
      log.warn('Could not forget the sync base', error);
      return false;
    }
  };

  // The connect that finished its sign-in: the account, the connection, a first sync.
  const finishConnect = async (/** @type {import('../data/sync/connectors.js').SyncConnector} */ connector) => {
    let account;
    try {
      account = await connector.account();
      await saveConnection(connector.id, account);
    } catch (error) {
      const code = syncErrorCode(error);
      log[code === null ? 'error' : 'warn'](`Could not connect ${connector.name}`, error);
      const notFinished = code === 'sign-in-needed' || code === 'sign-in-cancelled' || code === 'remote-changed';
      show(notFinished ? SYNC_MESSAGES.signInNotFinished : failureMessage(code ?? 'unavailable', connector.name));
      return;
    }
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
  continueSignIn().catch((error) => {
    log.error('Could not continue the sign-in', error);
    syncing = false;
    show(SYNC_MESSAGES.signInNotFinished);
  });
  // Back from the sign-in page with the browser's Back: the page comes from the
  // back-forward cache as it was left, busy.
  const onPageShow = (/** @type {PageTransitionEvent} */ event) => {
    if (!event.persisted || !(signingIn || leaving)) return;
    signingIn = false;
    leaving = false;
    syncing = false;
    show(null);
  };
  window.addEventListener('pageshow', onPageShow);
  return {
    busy: () => syncing,
    stop: () => {
      shown = false;
      clearTimeout(lineTimer);
      stop();
      window.removeEventListener('pageshow', onPageShow);
    },
  };
}

/**
 * Disconnects this device: the sync base first (it may fail: then nothing is
 * forgotten), then the connection and the sign-in.
 * @returns {Promise<void>}
 */
async function disconnect() {
  await forgetSyncBase();
  await forgetSyncConnection();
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
