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

import { html } from '../html.js';

/** The actions of the card's buttons (their `click` event). */
export const SYNC_ACTIONS = Object.freeze({ connect: 'sync-connect', now: 'sync-now', disconnect: 'sync-disconnect' });

/** The class of the message line, a status region that ui/sync-flow.js fills. */
export const SYNC_MESSAGE_CLASS = 'sync-message';

/**
 * A line that says how the last action ended: a result or a cancel in ink, a
 * failure in the danger colour; `link` is a part of the text shown as a link (it
 * opens in a new tab) after `text`, then `after`.
 * @typedef {{ text: string, failure: boolean, link?: { text: string, url: string, after: string } }} SyncMessage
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
    return html`<p class="settings-section__text sync-preview">Sync works only in the app at <span class="sync-preview__address">${card.address}</span>.</p>`;
  }
  if (card.state === 'not-connected') {
    const where = card.providers.length === 1 ? `your own ${card.providers[0].name}` : 'your own cloud';
    return html`
      <p class="settings-section__text">Keep your songs and setlists the same on all your devices. They are stored in a hidden folder of ${where}.</p>
      ${card.providers.map((provider) => html`
        <button class="pill-button pill-button--accent settings-section__button sync-button" type="button"
          data-action="${SYNC_ACTIONS.connect}" data-provider="${provider.id}">Connect ${provider.name}</button>
      `)}
      ${messageLine()}
    `;
  }
  return html`
    <p class="sync-provider">${card.provider}</p>
    ${card.account && html`<p class="sync-account">${card.account}</p>`}
    <p class="sync-last">${lastSyncText(card.lastSync, card.now)}</p>
    <button class="pill-button pill-button--accent settings-section__button sync-button sync-now" type="button"
      data-action="${SYNC_ACTIONS.now}" ${card.syncing && 'disabled'}>${card.syncing ? html`<span class="sync-spinner" aria-hidden="true"></span>Syncing…` : 'Sync now'}</button>
    ${messageLine()}
    <button class="pill-button pill-button--plain-outline settings-section__button sync-button" type="button"
      data-action="${SYNC_ACTIONS.disconnect}" ${card.syncing && 'disabled'}>Disconnect</button>
  `;
}

// The message line, empty: a status region that is in the page before its text is put in.
const messageLine = () => html`<p class="${SYNC_MESSAGE_CLASS}" role="status"></p>`;

/**
 * The text of the message line.
 * @param {SyncMessage} message
 */
export function syncMessage(message) {
  if (message.link === undefined) return html`${message.text}`;
  const { text, url, after } = message.link;
  return html`${message.text}<a href="${url}" target="_blank" rel="noopener noreferrer">${text}</a>${after}`;
}

/** The names of the months, for the times the Sync section and its conflict steps show. */
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** @param {number} value */
export const twoDigits = (value) => String(value).padStart(2, '0');

/**
 * The line of the last sync, in the device's time zone: "Last synced today at 18:04",
 * "Last synced 12 December at 18:04" (this year), "Last synced 12 December 2025 at
 * 18:04", or "Not synced yet".
 * @param {string | null} lastSync an ISO date-time
 * @param {Date} now
 * @returns {string}
 */
export function lastSyncText(lastSync, now) {
  if (lastSync === null) return 'Not synced yet';
  const time = new Date(lastSync);
  const clock = `${twoDigits(time.getHours())}:${twoDigits(time.getMinutes())}`;
  const sameYear = time.getFullYear() === now.getFullYear();
  if (sameYear && time.getMonth() === now.getMonth() && time.getDate() === now.getDate()) return `Last synced today at ${clock}`;
  const day = `${time.getDate()} ${MONTHS[time.getMonth()]}${sameYear ? '' : ` ${time.getFullYear()}`}`;
  return `Last synced ${day} at ${clock}`;
}

/** The lines of a sync that failed, by its reason (data/sync/sync-run.js); `{cloud}` is the provider's name. */
const FAILURE_LINES = {
  offline: 'You are offline. Connect to the internet and try again.',
  denied: '{cloud} refused access. Connect again.',
  'cloud-full': 'Your {cloud} is full. Nothing was sent.',
  'too-big': 'Your library is too big to sync. Nothing was sent.',
  busy: 'Another device was syncing at the same time. Try again.',
  'changed-meanwhile': 'Another device synced meanwhile. Sync again.',
  storage: "Could not save on this device. The device's storage is full or not available. Nothing was changed.",
  'newer-version': 'Update the app on this device, then sync again.',
  damaged: 'The copy in {cloud} cannot be read. Nothing was changed.',
  unavailable: '{cloud} is not available now. Try again later.',
};

/**
 * The line of a sync that failed.
 * @param {keyof typeof FAILURE_LINES} reason
 * @param {string} cloud the provider's name
 * @returns {SyncMessage}
 */
export function failureMessage(reason, cloud) {
  return { text: (FAILURE_LINES[reason] ?? FAILURE_LINES.unavailable).replaceAll('{cloud}', cloud), failure: true };
}

/**
 * The line of a sync that finished: "Synced. 3 changes received, 1 sent." or
 * "Synced. Everything was up to date."
 * @param {number} received
 * @param {number} sent
 * @returns {SyncMessage}
 */
export function syncedMessage(received, sent) {
  if (received === 0 && sent === 0) return { text: 'Synced. Everything was up to date.', failure: false };
  return { text: `Synced. ${received} ${received === 1 ? 'change' : 'changes'} received, ${sent} sent.`, failure: false };
}

/** The other lines of the section. */
export const SYNC_MESSAGES = Object.freeze({
  cancelled: Object.freeze({ text: 'Sync cancelled. Nothing was changed.', failure: false }),
  signInCancelled: Object.freeze({ text: 'Not connected. You cancelled the sign-in.', failure: false }),
  signInNotFinished: Object.freeze({ text: 'Sign-in did not finish. Try again.', failure: true }),
});

/**
 * The line after Disconnect, with the link to the provider's page of connected apps.
 * @param {{ name: string, accessPage: { text: string, url: string } }} connector
 * @returns {SyncMessage}
 */
export function disconnectedMessage({ name, accessPage }) {
  return {
    text: `Disconnected. Your copy in ${name} stays. To remove the app's access, open `,
    failure: false,
    link: { text: accessPage.text, url: accessPage.url, after: '.' },
  };
}
