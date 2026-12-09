// Leave guard (product spec songs.md, "Manage songs (M005)", Unsaved changes; spec
// notes, router): the router tells how far the history moved from the shown entry,
// so it can put the entry back while the screen asks and repeat the move on Discard.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moveTo } from '../../../app/src/ui/router.js';

test('the move is the difference of the entries\' indexes', () => {
  assert.equal(moveTo({ index: 0, from: null }, 1), -1); // Back
  assert.equal(moveTo({ index: 3, from: 'song' }, 1), 2); // Forward two entries
});

test('an entry without state (a typed address, a link) is one step forward', () => {
  assert.equal(moveTo(null, 4), 1);
  assert.equal(moveTo({ other: true }, 4), 1);
});

test('an entry with the same index is no move (never history.go(0), which reloads)', () => {
  assert.equal(moveTo({ index: 2, from: 'songs' }, 2), 0);
});
