// Swipe (product spec play-mode.md, Swipe; task T-061): the decision (60 px and more
// sideways than up or down) and the pointer handling of ui/swipe.js: touch and pen
// only, a second finger or a pointercancel cancels, a move from an ignored part is not
// a swipe. A tiny stand-in for the DOM keeps this a fast unit test; the real touch
// screen is tested in tests/app/e2e/play-swipe.spec.js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SWIPE_MIN_PX, onSwipe, swipeDirection } from '../../../app/src/ui/swipe.js';

test('a swipe needs 60 px sideways', () => {
  assert.equal(SWIPE_MIN_PX, 60);
  assert.equal(swipeDirection(-60, 0), 'left');
  assert.equal(swipeDirection(60, 0), 'right');
  assert.equal(swipeDirection(-59, 0), null);
  assert.equal(swipeDirection(59.9, 0), null);
  assert.equal(swipeDirection(0, 0), null);
});

test('a swipe moves more sideways than up or down', () => {
  assert.equal(swipeDirection(-100, 99), 'left');
  assert.equal(swipeDirection(100, -99), 'right');
  assert.equal(swipeDirection(-100, 100), null); // exactly diagonal: not a swipe
  assert.equal(swipeDirection(100, -150), null);
  assert.equal(swipeDirection(0, 300), null); // scrolling
});

/** A root element that keeps its listeners, and a finger to send pointer events with. */
function screen({ ignored = false } = {}) {
  const listeners = {};
  const root = {
    addEventListener: (type, listener) => { listeners[type] = listener; },
    removeEventListener: (type, listener) => { if (listeners[type] === listener) delete listeners[type]; },
  };
  const target = { closest: (selector) => (ignored && selector === '.bar' ? {} : null) };
  const calls = [];
  const stop = onSwipe(root, { left: () => calls.push('left'), right: () => calls.push('right'), ignore: '.bar' });
  const primary = {}; // pointer type → the id of its primary pointer, as browsers keep one per type
  const send = (type, pointerId, x, y, pointerType) => {
    if (type === 'pointerdown' && primary[pointerType] === undefined) primary[pointerType] = pointerId;
    const isPrimary = primary[pointerType] === pointerId;
    listeners[type]?.({ type, pointerId, pointerType, isPrimary, clientX: x, clientY: y, target });
    if (type !== 'pointerdown' && isPrimary) delete primary[pointerType];
  };
  const finger = (pointerId = 1, pointerType = 'touch') => ({
    down: (x, y) => send('pointerdown', pointerId, x, y, pointerType),
    up: (x, y) => send('pointerup', pointerId, x, y, pointerType),
    cancel: (x, y) => send('pointercancel', pointerId, x, y, pointerType),
    // lifted, but the pointerup went to an element rendered away and never reached root
    lost: () => { if (primary[pointerType] === pointerId) delete primary[pointerType]; },
  });
  return { calls, finger, listeners, stop };
}

test('a finger moved left or right and lifted swipes that way', () => {
  const { calls, finger } = screen();
  finger().down(200, 300);
  finger().up(120, 320);
  finger().down(100, 300);
  finger().up(170, 290);
  assert.deepEqual(calls, ['left', 'right']);
});

test('a short or a mostly vertical move does nothing', () => {
  const { calls, finger } = screen();
  finger().down(200, 300);
  finger().up(150, 300);
  finger().down(200, 300);
  finger().up(100, 450);
  assert.deepEqual(calls, []);
});

test('a pen swipes, a mouse does not', () => {
  const { calls, finger } = screen();
  finger(1, 'pen').down(200, 300);
  finger(1, 'pen').up(100, 300);
  finger(2, 'mouse').down(200, 300);
  finger(2, 'mouse').up(100, 300);
  assert.deepEqual(calls, ['left']);
});

test('a second finger cancels the swipe', () => {
  const { calls, finger } = screen();
  finger(1).down(200, 300);
  finger(2).down(250, 400);
  finger(2).up(250, 400);
  finger(1).up(100, 300);
  finger(1).down(200, 300);
  finger(2).down(250, 400);
  finger(1).up(100, 300);
  finger(2).up(100, 400); // the second finger's lift is no swipe either
  assert.deepEqual(calls, []);

  finger(3).down(200, 300); // the next single finger swipes again
  finger(3).up(100, 300);
  assert.deepEqual(calls, ['left']);
});

test('a move the browser takes over (pointercancel) is no swipe', () => {
  const { calls, finger } = screen();
  finger().down(200, 300);
  finger().cancel(200, 250);
  finger().up(100, 250);
  assert.deepEqual(calls, []);
});

test('a lift that never arrived does not block the next swipe', () => {
  const { calls, finger } = screen();
  finger(1).down(200, 300);
  finger(1).lost();
  finger(2).down(200, 300); // primary: no other finger is on the screen
  finger(2).up(100, 300);
  assert.deepEqual(calls, ['left']);
});

test('a pen touching during a pinch does not swipe', () => {
  const { calls, finger } = screen();
  finger(1).down(200, 300);
  finger(2).down(250, 400); // a pinch: cancelled
  finger(3, 'pen').down(200, 300); // primary of its own type while the fingers are down
  finger(3, 'pen').up(100, 300);
  assert.deepEqual(calls, []);
});

test('a move from an ignored part is no swipe', () => {
  const { calls, finger } = screen({ ignored: true });
  finger().down(200, 300);
  finger().up(100, 300);
  assert.deepEqual(calls, []);
});

test('stop removes the listeners', () => {
  const { listeners, stop } = screen();
  stop();
  assert.deepEqual(Object.keys(listeners), []);
});
