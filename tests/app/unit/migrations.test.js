// Unit tests of the database's upgrade steps (data/migrations.js; ARCHITECTURE.md,
// "Stored data and dbVersion"): one test per step, on a small stand-in for IndexedDB
// that records what a step created (Node has no IndexedDB). The real upgrade of an
// old database runs in the e2e tests (setlist-storage, sync-storage) through
// seedDatabase in tests/app/stored.js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DB_VERSION, STEPS, migrate } from '../../../app/src/data/migrations.js';

// A stand-in database: its stores by name, each with its options and records.
function fakeDatabase(stores = {}) {
  const db = {
    stores,
    createObjectStore(name, options) {
      if (name in stores) throw new Error(`store ${name} exists`);
      stores[name] = { options, records: [] };
      return stores[name];
    },
  };
  const transaction = { objectStore: (name) => stores[name] };
  return { db, transaction };
}

// Runs one step on a database of its old version and returns the stores after it.
function runStep(version, stores) {
  const { db, transaction } = fakeDatabase(stores);
  STEPS[version - 1](db, transaction);
  return db.stores;
}

// Rule: dbVersion is the number of steps, so every version has a step.
test('dbVersion is the version after the last step', () => {
  assert.equal(DB_VERSION, STEPS.length);
  assert.equal(DB_VERSION, 7);
});

// Step 0 → 1 (M5): the store of songs.
test('step to version 1 creates the songs store', () => {
  assert.deepEqual(runStep(1, {}), { songs: { options: { keyPath: 'id' }, records: [] } });
});

// Step 1 → 2 (M6): the store of setlists; the songs stay as they are.
test('step to version 2 adds the setlists store and keeps the songs', () => {
  const songs = { options: { keyPath: 'id' }, records: [{ id: 'mine' }] };
  assert.deepEqual(runStep(2, { songs }), { songs, setlists: { options: { keyPath: 'id' }, records: [] } });
});

// Step 2 → 3 (M104): empty stores of deletion marks and of the sync base; the
// records stay as they are.
test('step to version 3 adds the deletion marks and the sync base and keeps the records', () => {
  const songs = { options: { keyPath: 'id' }, records: [{ id: 'mine' }] };
  const setlists = { options: { keyPath: 'id' }, records: [{ id: 'gig' }] };
  assert.deepEqual(runStep(3, { songs, setlists }), {
    songs,
    setlists,
    deleted: { options: { keyPath: ['kind', 'id'] }, records: [] },
    syncBase: { options: { keyPath: ['kind', 'id'] }, records: [] },
  });
});

// Step 3 → 4 (M203): songs get the optional field `tags`; nothing stored changes (a
// song without tags has none).
test('step to version 4 keeps every store and record as it is', () => {
  const stores = () => ({
    songs: { options: { keyPath: 'id' }, records: [{ id: 'mine', title: 'Song' }] },
    setlists: { options: { keyPath: 'id' }, records: [{ id: 'gig' }] },
    deleted: { options: { keyPath: ['kind', 'id'] }, records: [] },
    syncBase: { options: { keyPath: ['kind', 'id'] }, records: [] },
  });
  assert.deepEqual(runStep(4, stores()), stores());
});

// Step 4 → 5 (M300): an empty store of the guest setlist; everything else stays.
test('step to version 5 adds the guest setlist store and keeps the rest', () => {
  const stores = () => ({
    songs: { options: { keyPath: 'id' }, records: [{ id: 'mine', title: 'Song', tags: ['rock'] }] },
    setlists: { options: { keyPath: 'id' }, records: [{ id: 'gig' }] },
    deleted: { options: { keyPath: ['kind', 'id'] }, records: [{ kind: 'song', id: 'gone' }] },
    syncBase: { options: { keyPath: ['kind', 'id'] }, records: [{ kind: 'song', id: 'mine' }] },
  });
  assert.deepEqual(runStep(5, stores()), { ...stores(), guest: { options: { keyPath: 'id' }, records: [] } });
});

// Step 5 → 6 (M300): an empty store of the rooms this device leads; everything else stays.
test('step to version 6 adds the store of led rooms and keeps the rest', () => {
  const stores = () => ({
    songs: { options: { keyPath: 'id' }, records: [{ id: 'mine', title: 'Song' }] },
    setlists: { options: { keyPath: 'id' }, records: [{ id: 'gig' }] },
    deleted: { options: { keyPath: ['kind', 'id'] }, records: [] },
    syncBase: { options: { keyPath: ['kind', 'id'] }, records: [] },
    guest: { options: { keyPath: 'id' }, records: [{ id: 'guest' }] },
  });
  assert.deepEqual(runStep(6, stores()), { ...stores(), rooms: { options: { keyPath: 'pin' }, records: [] } });
});

// Step 6 → 7 (T-232): songs get the optional field `privateNote`; nothing stored changes.
test('step to version 7 keeps the stores and the records', () => {
  const stores = () => ({ songs: { options: { keyPath: 'id' }, records: [{ id: 'mine', title: 'Song' }] } });
  assert.deepEqual(runStep(7, stores()), stores());
});

// Rule: an upgrade runs only the steps after the old version, in order, so every old
// version ends with the same stores as a new install.
test('migrate runs the steps from the old version on', () => {
  const fresh = fakeDatabase();
  migrate(fresh.db, fresh.transaction, 0);
  for (let version = 1; version <= DB_VERSION; version += 1) {
    const partial = fakeDatabase();
    for (const step of STEPS.slice(0, version)) step(partial.db, partial.transaction);
    migrate(partial.db, partial.transaction, version);
    assert.deepEqual(Object.keys(partial.db.stores).sort(), Object.keys(fresh.db.stores).sort(), `from version ${version}`);
  }
});
