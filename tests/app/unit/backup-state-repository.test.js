// The state of the backup reminder in the settings repository (product spec
// import-export.md, "Backup reminder (M101)"): stored on the device under one key, read
// afresh each time (another tab may have changed it), the first change kept, a backup
// and Not now saved, forgotten by Reset data (settings.md), and never an error when
// storage is not allowed (kept in memory while the app is open).

import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

let loads = 0;
const freshRepository = () => import(`../../../app/src/data/settings-repository.js?backup=${loads++}`);

function fakeStorage({ fail = false, items = {} } = {}) {
  const deny = () => {
    throw new DOMException('denied', 'SecurityError');
  };
  return {
    items,
    getItem: (key) => (fail ? deny() : (items[key] ?? null)),
    setItem: (key, value) => (fail ? deny() : (items[key] = String(value))),
    removeItem: (key) => (fail ? deny() : delete items[key]),
  };
}

const DAY = 24 * 60 * 60 * 1000;
const realNow = Date.now;
let now;
beforeEach(() => {
  globalThis.localStorage = fakeStorage();
  now = Date.parse('2026-12-01T20:00:00.000Z');
  Date.now = () => now;
});
afterEach(() => {
  delete globalThis.localStorage;
  Date.now = realNow;
});

// Rules: nothing stored → no backup, no change; the first change is kept while later
// changes follow; a backup clears the change; Not now is saved; all of it survives a
// restart.
test('changes, a backup and Not now are stored', async () => {
  const repository = await freshRepository();
  assert.deepEqual(await repository.getBackupState(), { lastBackupAt: null, changedAt: null, snoozedAt: null });
  const first = now;
  repository.markDataChanged();
  now += DAY;
  repository.markDataChanged();
  assert.equal((await repository.getBackupState()).changedAt, first);

  await repository.setBackupSnoozed();
  assert.equal((await repository.getBackupState()).snoozedAt, now);

  now += DAY;
  await repository.setBackedUp();
  const afterRestart = await freshRepository();
  assert.deepEqual(await afterRestart.getBackupState(), { lastBackupAt: now, changedAt: null, snoozedAt: null });
});

// Rule: another tab's backup is seen at once (read afresh), and a change here then
// does not overwrite it.
test('a backup made in another tab counts', async () => {
  const here = await freshRepository();
  here.markDataChanged();
  const otherTab = await freshRepository();
  now += DAY;
  await otherTab.setBackedUp();
  now += DAY;
  here.markDataChanged();
  assert.deepEqual(await here.getBackupState(), { lastBackupAt: now - DAY, changedAt: now, snoozedAt: null });
});

// Rule: Reset data forgets the state; other preferences stay.
test('Reset data forgets the backup state', async () => {
  const repository = await freshRepository();
  await repository.setBackedUp();
  repository.markDataChanged();
  globalThis.localStorage.items['setlist.fontSize'] = '24';
  await repository.forgetBackupState();
  assert.equal(globalThis.localStorage.items['setlist.backup'], undefined);
  assert.equal(globalThis.localStorage.items['setlist.fontSize'], '24');
  assert.deepEqual(await repository.getBackupState(), { lastBackupAt: null, changedAt: null, snoozedAt: null });
});

// Rule: storage not allowed → no error; the state is kept in memory while the app is
// open, and Reset data forgets it there too.
test('storage refused keeps the state in memory', async () => {
  globalThis.localStorage = fakeStorage({ fail: true });
  const repository = await freshRepository();
  assert.deepEqual(await repository.getBackupState(), { lastBackupAt: null, changedAt: null, snoozedAt: null });
  repository.markDataChanged();
  assert.equal((await repository.getBackupState()).changedAt, now);
  await repository.setBackedUp();
  assert.equal((await repository.getBackupState()).lastBackupAt, now);
  await repository.forgetBackupState();
  assert.deepEqual(await repository.getBackupState(), { lastBackupAt: null, changedAt: null, snoozedAt: null });
});

// A damaged stored text is no error: no backup, no change.
test('a damaged stored state counts as none', async () => {
  globalThis.localStorage = fakeStorage({ items: { 'setlist.backup': '{oops' } });
  const repository = await freshRepository();
  assert.deepEqual(await repository.getBackupState(), { lastBackupAt: null, changedAt: null, snoozedAt: null });
});
