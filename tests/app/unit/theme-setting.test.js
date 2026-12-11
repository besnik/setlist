// Theme setting (product spec settings.md, "Theme (M101)"): the three values and their
// check (domain/theme.js), and the settings repository that remembers the choice on
// the device, reads Automatic when nothing valid is stored, keeps it in memory without
// storage and never hides an unexpected error.

import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_THEME, THEMES, isTheme } from '../../../app/src/domain/theme.js';

// The repository keeps the choice in memory once set, so each test loads a fresh copy.
let loads = 0;
const freshRepository = () => import(`../../../app/src/data/settings-repository.js?theme=${loads++}`);

function fakeStorage({ fail = false, items = {} } = {}) {
  const deny = () => {
    throw new DOMException('denied', 'SecurityError');
  };
  return {
    items,
    getItem: (key) => (fail ? deny() : (items[key] ?? null)),
    setItem: (key, value) => (fail ? deny() : (items[key] = String(value))),
  };
}

beforeEach(() => {
  globalThis.localStorage = fakeStorage();
});
afterEach(() => {
  delete globalThis.localStorage;
});

// Rule: three values in this order; Automatic is the default.
test('three values, Automatic first and the default', () => {
  assert.deepEqual(THEMES, ['auto', 'light', 'dark']);
  assert.equal(DEFAULT_THEME, 'auto');
  for (const value of THEMES) assert.equal(isTheme(value), true, value);
  for (const value of ['Dark', 'system', '', null, undefined, 1]) assert.equal(isTheme(value), false, String(value));
});

// Rules: Automatic by default; the choice is stored under the key theme-start.js reads.
test('Automatic by default, stored and read back after a restart', async () => {
  const first = await freshRepository();
  assert.equal(await first.getTheme(), 'auto');
  await first.setTheme('dark');
  assert.equal(globalThis.localStorage.items['setlist.theme'], 'dark');
  assert.equal(await (await freshRepository()).getTheme(), 'dark');
  await first.setTheme('light');
  assert.equal(await (await freshRepository()).getTheme(), 'light');
});

// The first picture reads the same key (app/theme-start.js).
test('the start script reads the key the repository writes', async () => {
  const script = (await import('node:fs')).readFileSync(new URL('../../../app/theme-start.js', import.meta.url), 'utf8');
  assert.match(script, /getItem\('setlist\.theme'\)/);
});

// Rule: a stored value that is not one of the three reads as Automatic.
test('a stored value that is not valid reads as Automatic', async () => {
  for (const text of ['Dark', 'system', '', '"dark"']) {
    globalThis.localStorage.items['setlist.theme'] = text;
    assert.equal(await (await freshRepository()).getTheme(), 'auto', text);
  }
});

// Rule: without storage the choice still works while the app stays open.
test('without storage the choice is kept in memory and nothing throws', async () => {
  globalThis.localStorage = fakeStorage({ fail: true });
  const repository = await freshRepository();
  assert.equal(await repository.getTheme(), 'auto');
  await repository.setTheme('dark');
  assert.equal(await repository.getTheme(), 'dark');
});

// Golden principle 20: only refused storage is expected; any other error is a bug.
test('an unexpected storage error is not hidden', async () => {
  globalThis.localStorage = { getItem: () => { throw new TypeError('bug'); }, setItem: () => { throw new TypeError('bug'); } };
  const repository = await freshRepository();
  await assert.rejects(repository.getTheme(), TypeError);
  await assert.rejects(repository.setTheme('dark'), TypeError);
});
