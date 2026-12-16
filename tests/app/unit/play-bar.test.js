// Play bar (product spec play-mode.md, Previous and next; design guidelines,
// "Components (M007)", Play bar): the pure markup — Previous, the position with the next
// title or the end label, Next; the buttons with no song in their direction disabled by
// aria-disabled (also both for a queue of one song), and the next title shown as text;
// the corners of full screen (play-mode.md, Full screen; T-153).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playBar, playButtonsDisabled, playCorners, playPosition } from '../../../app/src/ui/components/play-bar.js';

const place = (index, total, nextTitle = null) => ({ index, total, nextTitle, endLabel: 'End of setlist' });
const disabled = (markup) => Object.fromEntries([...String(markup).matchAll(/data-action="(previous|next)-song"[^>]*aria-disabled="(true|false)"/g)]
  .map(([, button, value]) => [button, value === 'true']));

// Rule (Previous and next): the first song has Previous disabled, the last Next, a
// setlist of one song both; the screen sets them again on a move (playButtonsDisabled).
test('the buttons with no song in their direction are disabled', () => {
  assert.deepEqual(disabled(playBar(place(0, 4, 'Greensleeves'))), { previous: true, next: false });
  assert.deepEqual(disabled(playBar(place(1, 4, 'House of the Rising Sun'))), { previous: false, next: false });
  assert.deepEqual(disabled(playBar(place(3, 4))), { previous: false, next: true });
  assert.deepEqual(disabled(playBar(place(0, 1))), { previous: true, next: true });
  assert.deepEqual(playButtonsDisabled(place(0, 1)), { previous: true, next: true });
  assert.doesNotMatch(String(playBar(place(0, 1))), /\sdisabled/);
});

// Rule (Content): the position `n / total`, then "Next: <title>" or the end label; the
// title is text, never markup.
test('the position shows the count and the next title or the end label', () => {
  const at = (markup) => String(markup).replace(/\s+/g, ' ').trim();
  assert.equal(at(playPosition(place(1, 4, 'House of the Rising Sun'))),
    '<div class="play-bar__count">2 / 4</div> <div class="play-bar__next">Next: House of the Rising Sun</div>');
  assert.equal(at(playPosition(place(0, 1))), '<div class="play-bar__count">1 / 1</div> <div class="play-bar__next">End of setlist</div>');
  assert.match(String(playPosition(place(0, 2, '<b>&'))), /Next: &lt;b&gt;&amp;</);
});

// Rules (Full screen): the bottom corners have the position, and Previous and Next with
// the play bar's actions and names, disabled the same way; the Full screen toggle is the
// shared corner one (full-screen-toggle.test.js).
test('the corners of full screen have the position and the two buttons', () => {
  const corners = String(playCorners(place(2, 4, 'When the Saints')));
  assert.doesNotMatch(corners, /toggle-full-screen/);
  assert.match(corners, />3 \/ 4</);
  assert.match(corners, /aria-label="Previous song"/);
  assert.match(corners, /aria-label="Next song"/);
  assert.deepEqual(disabled(corners), { previous: false, next: false });
  assert.deepEqual(disabled(playCorners(place(3, 4))), { previous: false, next: true });
  assert.deepEqual(disabled(playCorners(place(0, 1))), { previous: true, next: true });
});
