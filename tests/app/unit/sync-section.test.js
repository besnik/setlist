// The Sync section's card (product spec sync.md, "Where sync is offered", "Connect",
// "Sync now", "Disconnect"; UX "Sync section"): ui/components/sync-section.js — the
// three states of the card, the busy Sync now, the time of the last sync and the
// words of the message lines.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SYNC_MESSAGES, disconnectedMessage, failureMessage, lastSyncText, syncMessage, syncSection, syncedMessage,
} from '../../../app/src/ui/components/sync-section.js';

const NOW = new Date(2026, 11, 15, 20, 30);
const at = (...parts) => new Date(...parts).toISOString();
const connected = { state: 'connected', provider: 'Google Drive', account: 'musician@example.com', lastSync: at(2026, 11, 15, 18, 4), now: NOW, syncing: false };

// Rule (Where sync is offered): a preview names the app's address and has no button.
test('the preview line names the address and has no button', () => {
  const html = String(syncSection({ state: 'preview', address: 'https://setlist.example' }));
  assert.match(html, /Sync works only in the app at <span class="sync-preview__address">https:\/\/setlist\.example<\/span>\./);
  assert.doesNotMatch(html, /<button/);
});

// Rule (Connect): the text names the provider from the registry; one Connect per provider.
test('not connected: the text and Connect', () => {
  const html = String(syncSection({ state: 'not-connected', providers: [{ id: 'google-drive', name: 'Google Drive' }] }));
  assert.match(html, /They are stored in a hidden folder of your own Google Drive\./);
  assert.match(html, /pill-button--accent[^"]*"[^>]*data-action="sync-connect" data-provider="google-drive">Connect Google Drive</);
  assert.match(html, /<p class="sync-message" role="status"><\/p>/);
  const two = String(syncSection({ state: 'not-connected', providers: [{ id: 'a', name: 'Cloud A' }, { id: 'b', name: 'Cloud B' }] }));
  assert.match(two, /hidden folder of your own cloud\./);
  assert.match(two, />Connect Cloud A<[\s\S]*>Connect Cloud B</);
});

// Rule (Sync now): the account, the last sync, Sync now, the line, then Disconnect.
test('connected: the account, the last sync and the buttons', () => {
  const html = String(syncSection(connected));
  assert.match(html, /<p class="sync-provider">Google Drive<\/p>\s*<p class="sync-account">musician@example\.com<\/p>\s*<p class="sync-last">Last synced today at 18:04<\/p>/);
  assert.match(html, /data-action="sync-now" >Sync now<\/button>\s*<p class="sync-message" role="status"><\/p>\s*<button class="pill-button pill-button--plain-outline[^>]*data-action="sync-disconnect" >Disconnect/);
  assert.doesNotMatch(String(syncSection({ ...connected, account: '' })), /sync-account/);
});

// UX: while a sync runs, Sync now turns and reads "Syncing…"; both buttons are disabled.
test('while a sync runs both buttons are disabled', () => {
  const html = String(syncSection({ ...connected, syncing: true }));
  assert.match(html, /data-action="sync-now" disabled><span class="sync-spinner" aria-hidden="true"><\/span>Syncing…<\/button>/);
  assert.match(html, /data-action="sync-disconnect" disabled>Disconnect/);
});

test('the time of the last sync', () => {
  assert.equal(lastSyncText(null, NOW), 'Not synced yet');
  assert.equal(lastSyncText(at(2026, 11, 15, 0, 5), NOW), 'Last synced today at 00:05');
  assert.equal(lastSyncText(at(2026, 11, 12, 18, 4), NOW), 'Last synced 12 December at 18:04');
  assert.equal(lastSyncText(at(2025, 0, 2, 9, 0), NOW), 'Last synced 2 January 2025 at 09:00');
});

// Rule (Sync now): what happened, singular and plural.
test('the line of a finished sync', () => {
  assert.deepEqual(syncedMessage(0, 0), { text: 'Synced. Everything was up to date.', failure: false });
  assert.equal(syncedMessage(3, 1).text, 'Synced. 3 changes received, 1 sent.');
  assert.equal(syncedMessage(1, 0).text, 'Synced. 1 change received, 0 sent.');
  assert.equal(syncedMessage(0, 2).text, 'Synced. 0 changes received, 2 sent.');
});

// Rule (Sync now): a line for every reason a sync fails, with the provider's name.
test('the line of a failed sync', () => {
  const lines = {
    offline: 'You are offline. Connect to the internet and try again.',
    denied: 'Google Drive refused access. Connect again.',
    'cloud-full': 'Your Google Drive is full. Nothing was sent.',
    'too-big': 'Your library is too big to sync. Nothing was sent.',
    busy: 'Another device was syncing at the same time. Try again.',
    'changed-meanwhile': 'Another device synced meanwhile. Sync again.',
    storage: "Could not save on this device. The device's storage is full or not available. Nothing was changed.",
    'newer-version': 'Update the app on this device, then sync again.',
    damaged: 'The copy in Google Drive cannot be read. Nothing was changed.',
    unavailable: 'Google Drive is not available now. Try again later.',
  };
  for (const [reason, text] of Object.entries(lines)) assert.deepEqual(failureMessage(reason, 'Google Drive'), { text, failure: true });
  assert.equal(failureMessage('anything-new', 'Google Drive').text, lines.unavailable);
});

test('the other lines', () => {
  assert.deepEqual(SYNC_MESSAGES.cancelled, { text: 'Sync cancelled. Nothing was changed.', failure: false });
  assert.deepEqual(SYNC_MESSAGES.signInCancelled, { text: 'Not connected. You cancelled the sign-in.', failure: false });
  assert.deepEqual(SYNC_MESSAGES.signInNotFinished, { text: 'Sign-in did not finish. Try again.', failure: true });
  assert.equal(String(syncMessage(SYNC_MESSAGES.cancelled)), 'Sync cancelled. Nothing was changed.');
});

// Rule (Disconnect): the line links the provider's page of connected apps, in a new tab.
test('the line after Disconnect links the provider\'s page', () => {
  const message = disconnectedMessage({ name: 'Google Drive', accessPage: { text: "your Google account's settings", url: 'https://myaccount.google.com/connections' } });
  assert.equal(message.failure, false);
  assert.equal(String(syncMessage(message)),
    'Disconnected. Your copy in Google Drive stays. To remove the app&#39;s access, open <a href="https://myaccount.google.com/connections" target="_blank" rel="noopener noreferrer">your Google account&#39;s settings</a>.');
});
