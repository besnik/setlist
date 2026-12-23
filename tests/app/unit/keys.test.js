// The keys of the commands (product spec keyboard-and-pedal.md, "The keys", "Play mode";
// T-234, "Choosing in a list" T-235, "Live room" T-236, "Songs screen" and "Song view" T-240): which key runs which command, a held key, modifiers, an open dialog, form
// fields, Enter on a focused button, the keys in a list, and the kind of the last input. Node's own EventTarget stands in for the page.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onKeys } from '../../../app/src/ui/events.js';
import { followLastInput, onCommands } from '../../../app/src/ui/keys.js';

// An element of one tag; `left` counts how often it lost the focus.
const on = (tag) => {
  const element = { left: 0, blur() { this.left += 1; }, closest: (selector) => (selector.split(', ').includes(tag) ? element : null) };
  return element;
};

// A page whose commands note their names; press returns whether the browser's own action was prevented.
function startPage({ start = (page, commands) => onCommands(page, commands) } = {}) {
  const calls = [];
  const page = Object.assign(new EventTarget(), { dialog: null, querySelector() { return this.dialog; } });
  const note = (name) => () => calls.push(name);
  const stop = start(page, { previous: note('previous'), next: note('next'), open: note('open'), back: note('back'), escape: note('escape') });
  const press = (key, { target = on('body'), ...properties } = {}) => {
    const event = new Event('keydown', { cancelable: true });
    Object.assign(event, { key, ...properties });
    Object.defineProperty(event, 'target', { value: target });
    page.dispatchEvent(event);
    return event.defaultPrevented;
  };
  const tap = () => page.dispatchEvent(new Event('pointerdown'));
  return { calls, page, press, tap, stop };
}

// Rule: all keys of one row of the table do the same, B also with Caps Lock on; a handled
// key does nothing else, other keys stay the browser's.
test('each key runs its command and nothing else', () => {
  const { calls, press } = startPage();
  for (const key of ['ArrowRight', 'PageDown', 'ArrowLeft', 'PageUp', 'b', 'B', 'Backspace', 'Escape']) assert.equal(press(key), true, key);
  assert.deepEqual(calls, ['next', 'next', 'previous', 'previous', 'back', 'back', 'back', 'escape']);
  for (const key of ['ArrowDown', 'ArrowUp', ' ', 'Tab', 'x']) assert.equal(press(key), false, key);
  assert.equal(calls.length, 8);
  assert.equal(press('Enter'), true);
  assert.equal(calls.at(-1), 'open');
});

// Rule: Escape is Back unless the screen says otherwise.
test('Escape goes back by default', () => {
  const { calls, press } = startPage({ start: (page, { escape: _, ...commands }) => onCommands(page, commands) });
  press('Escape');
  assert.deepEqual(calls, ['back']);
});

// Rule: a held key acts once, also when it went down on another screen; it never scrolls.
test('a repeated key does nothing, in the commands and in onKeys', () => {
  const { calls, press } = startPage();
  for (const key of ['PageDown', 'b', 'Escape', 'Enter']) assert.equal(press(key, { repeat: true }), true, key);
  assert.deepEqual(calls, []);

  const form = startPage({ start: (page, { escape }) => onKeys(page, { Escape: escape }) });
  assert.equal(form.press('Escape'), true);
  assert.equal(form.press('Escape', { repeat: true }), true);
  assert.deepEqual(form.calls, ['escape']);
});

// Rules: a key with a modifier is the browser's; under an open question, menu or room
// panel the keys do nothing; in a text field they type.
test('keys that belong to something else are left alone', () => {
  const { calls, page, press } = startPage();
  for (const modifier of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey']) assert.equal(press('ArrowLeft', { [modifier]: true }), false, modifier);
  for (const key of ['b', 'Backspace', 'ArrowLeft', 'Enter']) assert.equal(press(key, { target: on('input') }), false, key);
  page.dialog = {};
  for (const key of ['b', 'PageDown', 'Enter', 'Escape']) assert.equal(press(key), false, key);
  assert.deepEqual(calls, []);
});

// Rule (Back between the tabs): Escape in a field only leaves it, and the browser does not
// empty it; the next Escape is the screen's.
test('Escape in a field only leaves the field', () => {
  const { calls, press } = startPage();
  const field = on('input');
  assert.equal(press('Escape', { target: field }), true);
  assert.equal(press('Escape', { repeat: true }), true, 'still held');
  assert.equal(field.left, 1);
  assert.deepEqual(calls, []);
  press('Escape');
  assert.deepEqual(calls, ['escape']);
});

// Rule: Enter presses only a button reached with Tab, once; else it is Open.
test('Enter presses a button reached with Tab, not one that was tapped', () => {
  const { calls, press, tap } = startPage();
  const button = { target: on('button') };
  assert.equal(press('Enter', button), true, 'focused by a script');
  assert.deepEqual(calls, ['open']);
  press('Tab');
  assert.equal(press('Enter', button), false, 'reached with Tab');
  assert.equal(press('Enter', { ...button, repeat: true }), true, 'held');
  assert.deepEqual(calls, ['open']);
  tap();
  assert.equal(press('Enter', button), true, 'tapped');
  assert.deepEqual(calls, ['open', 'open']);
});

// Rules (Choosing in a list): up and down move too, a held Next or Previous goes on row by
// row and a held Back acts once; Enter is the browser's (the marked row's link, a focused
// button), but one held since the screen before opens nothing.
test('in a list', () => {
  const { calls, press } = startPage({ start: (page, { open: _, ...commands }) => onCommands(page, { ...commands, through: 'list' }) });
  for (const key of ['ArrowDown', 'PageDown', 'ArrowUp', 'PageUp']) {
    assert.equal(press(key), true, key);
    assert.equal(press(key, { repeat: true }), true, `${key} held`);
  }
  assert.deepEqual(calls, ['next', 'next', 'next', 'next', 'previous', 'previous', 'previous', 'previous']);
  press('b', { repeat: true });
  assert.equal(calls.length, 8);
  assert.equal(press('Enter', { target: on('a') }), false);
  assert.equal(press('Enter', { target: on('a'), repeat: true }), true);
});

// Rule (Songs screen): the keys that a field of one line has no use for lead from the search
// to the list; all others stay the field's.
test('in the search field of a list', () => {
  const { calls, press } = startPage({ start: (page, { open: _, ...commands }) => onCommands(page, { ...commands, through: 'list' }) });
  const field = { target: on('input') };
  for (const key of ['ArrowDown', 'PageDown', 'ArrowUp', 'PageUp']) assert.equal(press(key, field), true, key);
  assert.deepEqual(calls, ['next', 'next', 'previous', 'previous']);
  for (const key of ['ArrowLeft', 'ArrowRight', 'b', 'Backspace', 'Enter']) assert.equal(press(key, field), false, key);
  assert.equal(calls.length, 4);
});

// Rules (Song view): all four arrows and the Page keys scroll, each kind by its own step; a
// held key scrolls once.
test('in a text the commands know a Page key from an arrow', () => {
  const steps = [];
  const { press } = startPage({
    start: (page, { back }) => onCommands(page, {
      previous: ({ byPage }) => steps.push(byPage ? 'page up' : 'up'),
      next: ({ byPage }) => steps.push(byPage ? 'page down' : 'down'),
      back,
      through: 'text',
    }),
  });
  for (const key of ['PageDown', 'ArrowRight', 'ArrowDown', 'PageUp', 'ArrowLeft', 'ArrowUp']) {
    press(key);
    assert.equal(press(key, { repeat: true }), true, `${key} held`);
  }
  assert.deepEqual(steps, ['page down', 'down', 'down', 'page up', 'up', 'up']);
});

// Rule (Live room): the Band and the room screen have only Back; the other keys, and an
// Enter that was not held since the screen before, stay the browser's.
test('a screen with Back only', () => {
  const { calls, press } = startPage({ start: (page, { back }) => onCommands(page, { back }) });
  for (const key of ['b', 'Backspace', 'Escape']) assert.equal(press(key), true, key);
  assert.deepEqual(calls, ['back', 'back', 'back']);
  for (const key of ['ArrowRight', 'PageDown', 'ArrowLeft', 'PageUp', 'Enter']) assert.equal(press(key), false, key);
  assert.equal(press('Enter', { repeat: true }), true, 'held');
  assert.equal(calls.length, 3);
});

// Rule: a screen shown by a key marks its start row, one shown by a tap does not; typing
// (also on a phone's own keyboard) is not a key press of that kind.
test('the kind of the last input', () => {
  let byKey;
  const { press, tap } = startPage({ start: (page) => { byKey = followLastInput(page); } });
  assert.equal(byKey(), false, 'at the start');
  press('Enter');
  assert.equal(byKey(), true);
  tap();
  assert.equal(byKey(), false);
  press('a', { target: on('input') });
  assert.equal(byKey(), false, 'typing');
  press('Escape', { target: on('input') });
  assert.equal(byKey(), true);
});

test('listening can be stopped', () => {
  const { calls, press, stop } = startPage();
  stop();
  assert.equal(press('b'), false);
  assert.deepEqual(calls, []);
});
