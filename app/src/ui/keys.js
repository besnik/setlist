// The keys of the app's commands, for a keyboard and a foot pedal (product spec
// keyboard-and-pedal.md, "The keys"; M105): the only place that says which key means
// Previous, Next, Open and Back. A screen gives each command its action. Screens and
// forms that use only Escape stay on onKeys (ui/events.js), which also makes a held key
// act once and keeps the browser from acting on a handled key.
//
// - While a dialog (a question, a menu, the room panel) is open, the keys are its own.
//   In a form field the keys type; Escape only leaves the field and keeps its text (Chromium's
//   own Escape would empty a search field). The next Escape is the screen's.
// - Enter does not press a button that has the focus from a tap or from a script (e.g.
//   ui/full-screen.js): a pedal would skip a song after the screen was touched. Only Tab
//   says that the user chose the button, so Enter presses it when Tab came after the last
//   tap. :focus-visible cannot tell: browsers turn it on by their own rules.
// - Where the screen gives Open no action, it is the browser's own Enter: it follows the
//   marked link and presses a focused button. Only its repeats are stopped, so an Enter held
//   since the screen before opens nothing.
// - In a list (ui/list-keys.js) the down and up arrows are Next and Previous too, the two
//   commands go on while their key is held, and the keys a one-line field has no use for
//   (down, up and the Page keys) work in a form field too: they lead from the search to the list.
// - In a text (ui/scroll-keys.js) the down and up arrows are Next and Previous too. The two
//   commands are told whether a Page key was pressed, which scrolls by a bigger step.
// - The keys of Previous and Next stay the browser's on a screen that gives them no action.

import { onKeys } from './events.js';

const FIELDS = 'input, textarea, select';
const PRESSABLE = 'a, button';
const PREVIOUS_KEYS = ['ArrowLeft', 'PageUp'];
const NEXT_KEYS = ['ArrowRight', 'PageDown'];
const PAGE_KEYS = ['PageUp', 'PageDown'];
const FIELD_LEAVING_KEYS = [...PAGE_KEYS, 'ArrowUp', 'ArrowDown'];
const everyKey = (keys, action) => (action
  ? Object.fromEntries(keys.map((key) => [key, () => action({ byPage: PAGE_KEYS.includes(key) })]))
  : {});

/** @typedef {(press: { byPage: boolean }) => void} MoveCommand byPage: with Page Up or Page Down, not an arrow */

/**
 * Listens for the keys of the commands on the whole page.
 * @param {Document} page
 * @param {object} commands
 * @param {MoveCommand} [commands.previous]
 * @param {MoveCommand} [commands.next]
 * @param {() => void} [commands.open] what Enter does unless a button reached with Tab has the
 *   focus; without it Enter is the browser's own
 * @param {() => void} commands.back
 * @param {() => void} [commands.escape] what Escape does outside a form field when it is not the same as back
 * @param {'list' | 'text'} [commands.through] what Previous and Next move through, when not from song to song
 * @returns {() => void} stops listening
 */
export function onCommands(page, { previous, next, open, back, escape = back, through }) {
  const inList = through === 'list';
  const previousKeys = through ? [...PREVIOUS_KEYS, 'ArrowUp'] : PREVIOUS_KEYS;
  const nextKeys = through ? [...NEXT_KEYS, 'ArrowDown'] : NEXT_KEYS;
  let tabbed = false; // Tab was used after the last tap
  const onAnyKey = (event) => { if (event.key === 'Tab') tabbed = true; }; // Alt + Tab too: Safari's way to the buttons
  const onPress = () => { tabbed = false; };

  const onEscape = (/** @type {KeyboardEvent} */ event) => {
    const field = /** @type {HTMLElement | null | undefined} */ (/** @type {Element} */ (event.target).closest?.(FIELDS));
    if (field) field.blur();
    else escape();
  };

  const isForeign = (/** @type {KeyboardEvent} */ event) => {
    if (page.querySelector('dialog[open]')) return true;
    const within = (selector) => Boolean(/** @type {Element} */ (event.target).closest?.(selector));
    if (within(FIELDS) && event.key !== 'Escape' && !(inList && FIELD_LEAVING_KEYS.includes(event.key))) return true;
    // A held Enter is never foreign: its repeats would press the button again.
    return event.key === 'Enter' && !event.repeat && (!open || (tabbed && within(PRESSABLE)));
  };

  // Captured, so a handler that stops the event does not hide it.
  page.addEventListener('keydown', onAnyKey, true);
  page.addEventListener('pointerdown', onPress, true);
  const stopKeys = onKeys(page, {
    ...everyKey(previousKeys, previous),
    ...everyKey(nextKeys, next),
    Enter: () => open?.(), // without an action only a repeat comes here
    Backspace: back,
    b: back,
    B: back, // with Caps Lock on; Shift + B is left to the browser by onKeys
    Escape: onEscape,
  }, isForeign, inList ? [...previousKeys, ...nextKeys] : []);
  return () => {
    page.removeEventListener('keydown', onAnyKey, true);
    page.removeEventListener('pointerdown', onPress, true);
    stopKeys();
  };
}

/**
 * Remembers whether the user last pressed a key or tapped, so a screen can tell that a key
 * showed it (the browser cannot say: Chromium shows the ring after a script's focus() on a
 * fresh start too). Typing in a form field does not count (a phone's own keyboard sends keys too);
 * Escape there does, as in onCommands.
 * @param {Document} page
 * @returns {() => boolean} true when the last input was a key
 */
export function followLastInput(page) {
  let byKey = false;
  page.addEventListener('keydown', (event) => {
    const typing = Boolean(/** @type {Element} */ (event.target).closest?.(FIELDS));
    if (event.key === 'Escape' || !typing) byKey = true;
  }, true);
  page.addEventListener('pointerdown', () => { byKey = false; }, true);
  return () => byKey;
}
