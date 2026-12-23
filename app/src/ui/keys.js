// The keys of the app's commands, for a keyboard and a foot pedal (product spec
// keyboard-and-pedal.md, "The keys"; M105): the only place that says which key means
// Previous, Next, Open and Back. A screen gives each command its action. Screens and
// forms that use only Escape stay on onKeys (ui/events.js), which also makes a held key
// act once and keeps the browser from acting on a handled key.
//
// - While a dialog (a question, a menu, the room panel) is open, the keys are its own.
//   In a form field the keys type; only Escape stays the screen's.
// - Enter does not press a button that has the focus from a tap or from a script (e.g.
//   ui/full-screen.js): a pedal would skip a song after the screen was touched. Only Tab
//   says that the user chose the button, so Enter presses it when Tab came after the last
//   tap. :focus-visible cannot tell: browsers turn it on by their own rules.

import { onKeys } from './events.js';

const FIELDS = 'input, textarea, select';
const PRESSABLE = 'a, button';

/**
 * Listens for the keys of the commands on the whole page.
 * @param {Document} page
 * @param {object} commands
 * @param {() => void} commands.previous
 * @param {() => void} commands.next
 * @param {() => void} commands.back
 * @param {() => void} [commands.escape] what Escape does when it is not the same as back
 * @returns {() => void} stops listening
 */
export function onCommands(page, { previous, next, back, escape = back }) {
  let tabbed = false; // Tab was used after the last tap
  const onAnyKey = (event) => { if (event.key === 'Tab') tabbed = true; }; // Alt + Tab too: Safari's way to the buttons
  const onPress = () => { tabbed = false; };

  const isForeign = (/** @type {KeyboardEvent} */ event) => {
    if (page.querySelector('dialog[open]')) return true;
    const within = (selector) => Boolean(/** @type {Element} */ (event.target).closest?.(selector));
    if (event.key !== 'Escape' && within(FIELDS)) return true;
    // A held Enter is never foreign: its repeats would press the button again.
    return event.key === 'Enter' && tabbed && !event.repeat && within(PRESSABLE);
  };

  // Captured, so a handler that stops the event does not hide it.
  page.addEventListener('keydown', onAnyKey, true);
  page.addEventListener('pointerdown', onPress, true);
  const stopKeys = onKeys(page, {
    ArrowLeft: previous,
    PageUp: previous,
    ArrowRight: next,
    PageDown: next,
    Enter: () => {}, // Open: nothing to open in play mode, only kept from the focused button
    Backspace: back,
    b: back,
    B: back, // with Caps Lock on; Shift + B is left to the browser by onKeys
    Escape: escape,
  }, isForeign);
  return () => {
    page.removeEventListener('keydown', onAnyKey, true);
    page.removeEventListener('pointerdown', onPress, true);
    stopKeys();
  };
}
