// The Sync section of the Settings screen (product spec sync.md, "Where sync is
// offered", "Connect", "Sync now", "Disconnect"; UX "Sync section"): the content of its
// card in one of three states — the preview line (the provider's sign-in is not
// registered for this address), Not connected (the text and a Connect button for each
// provider of the registry) and Connected (the provider, the account, the last sync,
// Sync now and Disconnect) — and the words of the message line. While a sync runs,
// Sync now shows a turning circle and "Syncing…", and both buttons are disabled. Pure:
// ui/sync-flow.js renders it and fills the message line (a status region) after the
// card, so a screen reader reads it. No provider's name is written here: it comes
// from the registry.

import { dayAndTime } from '../wording/day-time.js';
import { html } from '../html.js';
import { t, tParts } from '../texts.js';

/** The actions of the card's buttons (their `click` event). */
export const SYNC_ACTIONS = Object.freeze({ connect: 'sync-connect', now: 'sync-now', disconnect: 'sync-disconnect' });

/** The class of the message line, a status region that ui/sync-flow.js fills. */
export const SYNC_MESSAGE_CLASS = 'sync-message';

/**
 * A line that says how the last action ended: a result or a cancel in ink, a
 * failure in the danger colour. `text` is plain text, or a template when it holds a link.
 * @typedef {{ text: string | ReturnType<typeof html>, failure: boolean }} SyncMessage
 */

/**
 * What the card shows.
 * @typedef {{ state: 'preview', address: string }
 *   | { state: 'not-connected', providers: { id: string, name: string }[] }
 *   | { state: 'connected', provider: string, account: string, lastSync: string | null, now: Date, syncing: boolean }} SyncCard
 */

/**
 * The content of the card.
 * @param {SyncCard} card
 */
export function syncSection(card) {
  if (card.state === 'preview') {
    return html`<p class="settings-section__text sync-preview">${tParts('sync.preview', { address: html`<span class="sync-preview__address">${card.address}</span>` })}</p>`;
  }
  if (card.state === 'not-connected') {
    const intro = card.providers.length === 1 ? t('sync.intro', { cloud: card.providers[0].name }) : t('sync.introAnyCloud');
    return html`
      <p class="settings-section__text">${intro}</p>
      ${card.providers.map((provider) => html`
        <button class="pill-button pill-button--accent settings-section__button sync-button" type="button"
          data-action="${SYNC_ACTIONS.connect}" data-provider="${provider.id}">${t('sync.connect', { cloud: provider.name })}</button>
      `)}
      ${messageLine()}
    `;
  }
  return html`
    <p class="sync-provider">${card.provider}</p>
    ${card.account && html`<p class="sync-account">${card.account}</p>`}
    <p class="sync-last">${lastSyncText(card.lastSync, card.now)}</p>
    <button class="pill-button pill-button--accent settings-section__button sync-button sync-now" type="button"
      data-action="${SYNC_ACTIONS.now}" ${card.syncing && 'disabled'}>${card.syncing ? html`<span class="sync-spinner" aria-hidden="true"></span>${t('sync.syncing')}` : t('sync.now')}</button>
    ${messageLine()}
    <button class="pill-button pill-button--plain-outline settings-section__button sync-button" type="button"
      data-action="${SYNC_ACTIONS.disconnect}" ${card.syncing && 'disabled'}>${t('sync.disconnect')}</button>
  `;
}

// The message line, empty: a status region that is in the page before its text is put in.
const messageLine = () => html`<p class="${SYNC_MESSAGE_CLASS}" role="status"></p>`;

/**
 * The line of the last sync, in the device's time zone: "Last synced today at 18:04",
 * "Last synced 12 December at 18:04" (this year), "Last synced 12 December 2025 at
 * 18:04", or "Not synced yet".
 * @param {string | null} lastSync an ISO date-time
 * @param {Date} now
 * @returns {string}
 */
export function lastSyncText(lastSync, now) {
  return lastSync === null ? t('sync.never') : t('sync.last', { when: dayAndTime(lastSync, now) });
}

/** The lines of a sync that failed, by its reason (data/sync/sync-run.js); `cloud` is the provider's name. */
const FAILURE_LINES = {
  offline: () => t('sync.failed.offline'),
  denied: (/** @type {string} */ cloud) => t('sync.failed.denied', { cloud }),
  'cloud-full': (/** @type {string} */ cloud) => t('sync.failed.cloudFull', { cloud }),
  'too-big': () => t('sync.failed.tooBig'),
  busy: () => t('sync.failed.busy'),
  'changed-meanwhile': () => t('sync.failed.changedMeanwhile'),
  storage: () => t('sync.failed.storage'),
  'newer-version': () => t('sync.failed.newerVersion'),
  damaged: (/** @type {string} */ cloud) => t('sync.failed.damaged', { cloud }),
  unavailable: (/** @type {string} */ cloud) => t('sync.failed.unavailable', { cloud }),
};

/**
 * The line of a sync that failed.
 * @param {keyof typeof FAILURE_LINES} reason
 * @param {string} cloud the provider's name
 * @returns {SyncMessage}
 */
export function failureMessage(reason, cloud) {
  return { text: (FAILURE_LINES[reason] ?? FAILURE_LINES.unavailable)(cloud), failure: true };
}

/**
 * The line of a sync that finished: "Synced. 3 changes received, 1 sent." or
 * "Synced. Everything was up to date."
 * @param {number} received
 * @param {number} sent
 * @returns {SyncMessage}
 */
export function syncedMessage(received, sent) {
  const text = received === 0 && sent === 0 ? t('sync.upToDate') : t('sync.synced', { count: received, sent });
  return { text, failure: false };
}

/** The other lines of the section. */
export const cancelledMessage = () => ({ text: t('sync.cancelled'), failure: false });
export const signInCancelledMessage = () => ({ text: t('sync.signInCancelled'), failure: false });
export const signInNotFinishedMessage = () => ({ text: t('sync.signInNotFinished'), failure: true });

/**
 * The line after Disconnect, with the link to the provider's page of connected apps.
 * @param {{ name: string, accessPage: { account: string, url: string } }} connector
 * @returns {SyncMessage}
 */
export function disconnectedMessage({ name, accessPage: { account, url } }) {
  const link = html`<a href="${url}" target="_blank" rel="noopener noreferrer">${t('sync.accountSettings', { account })}</a>`;
  return { text: tParts('sync.disconnected', { cloud: name, link }), failure: false };
}
