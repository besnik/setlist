// How far the keys scroll the text of a song (product spec keyboard-and-pedal.md, "Song view";
// T-240). The scrolling itself needs a browser: gig-with-keys.spec.js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scrollSteps } from '../../../app/src/ui/scroll-keys.js';

// Rule: a Page key scrolls by a third of the height the text has, an arrow by four lines.
test('the steps of a phone and of a tablet', () => {
  assert.deepEqual(scrollSteps(576, 16), { big: 192, small: 96 });
  assert.deepEqual(scrollSteps(960, 16), { big: 320, small: 96 });
});

// Rule: the small step is never more than half of the big one (a phone on its side, a big font).
test('the small step stays at most half of the big one', () => {
  assert.deepEqual(scrollSteps(300, 16), { big: 100, small: 50 });
  assert.deepEqual(scrollSteps(576, 32), { big: 192, small: 96 });
});
