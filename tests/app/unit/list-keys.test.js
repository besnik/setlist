// Which row of a list the keys mark (product spec keyboard-and-pedal.md, "Choosing in a
// list"; T-235), and which Play link leads back to play mode ("Live room"; T-236). The focus,
// the scrolling and Enter need a browser: gig-with-keys, join-room and leader-room.spec.js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { marksStartRow, playedLink, rowToMark } from '../../../app/src/ui/list-keys.js';

// Rule: Next marks the row below, Previous the one above; nothing wraps around.
test('the mark moves row by row and stops at the ends', () => {
  const at = (marked, step) => rowToMark({ count: 3, marked, start: 0 }, step);
  assert.equal(at(0, 1), 1);
  assert.equal(at(2, -1), 1);
  assert.equal(at(2, 1), 2);
  assert.equal(at(0, -1), 0);
});

// Rule: given no row is marked, the first Next or Previous marks the start row and does not
// move past it; a start row that is gone gives way to the first one.
test('without a mark the start row is marked', () => {
  for (const step of [-1, 0, 1]) {
    assert.equal(rowToMark({ count: 3, marked: -1, start: 1 }, step), 1);
    assert.equal(rowToMark({ count: 3, marked: -1, start: -1 }, step), 0);
  }
});

test('an empty list has no row to mark', () => {
  for (const step of [-1, 0, 1]) assert.equal(rowToMark({ count: 0, marked: -1, start: -1 }, step), -1);
});

// Rule: a tab screen shown by a key marks its start row, but not after Settings and the other
// screens of its top bar, which give the list back as it was scrolled.
test('when a tab screen marks its start row at once', () => {
  const marks = (screen, byKey = true) => marksStartRow({ byKey, shownBefore: screen && { screen } });
  for (const screen of ['song', 'setlist', 'songs', 'band', null]) assert.equal(marks(screen), true, String(screen));
  for (const screen of ['settings', 'about', 'new-song', 'export-songs', 'export-setlists']) assert.equal(marks(screen), false, screen);
  assert.equal(marks('song', false), false, 'a tap');
});

// Rule: only play mode of a live room or of the guest setlist has a Play link to go back to,
// the one of its own room.
test('the Play link of what was just played', () => {
  assert.equal(playedLink({ screen: 'play-guest', songId: 's1' }), '[data-action="play-guest"]');
  assert.equal(playedLink({ screen: 'play-room', pin: '4821', songId: 's1' }), '[data-action="play-room"][data-item="4821"]');
  assert.equal(playedLink({ screen: 'play-setlist', id: 'gig', songId: 's1' }), null);
  assert.equal(playedLink({ screen: 'setlists' }), null);
  assert.equal(playedLink(null), null);
});
