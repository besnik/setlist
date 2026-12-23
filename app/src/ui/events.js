// Delegated events (ADR P-0004): instead of a listener on every element, one listener
// per event type sits on a root element. Elements name what they do with a
// data-action attribute (<button data-action="open-song">), and the listener calls
// the matching action. Re-rendering the content therefore never loses listeners.

/**
 * @callback Action
 * @param {Event} event
 * @param {Element} element the element with the data-action attribute
 */

/**
 * Listens for one event type on `root` and calls the action named by the nearest
 * data-action element around the event's target. An element whose action is not in
 * `actions` is skipped, so an <input data-action="search"> inside a clickable card
 * does not stop the card's click action.
 * @param {Element} root
 * @param {string} type event type, e.g. 'click' or 'input'
 * @param {Record<string, Action>} actions action name → function
 * @returns {() => void} stops listening
 */
export function delegate(root, type, actions) {
  const listener = (event) => {
    // Walk from the target up to (not including) the root; text nodes have no attributes.
    for (let node = event.target; node && node !== root; node = node.parentElement) {
      const name = node.getAttribute?.('data-action');
      if (name && Object.hasOwn(actions, name)) {
        actions[name](event, node);
        return;
      }
    }
  };
  root.addEventListener(type, listener);
  return () => root.removeEventListener(type, listener);
}

/**
 * Listens for key presses on `target` and calls the action named by the key
 * (`event.key`, e.g. 'Escape'). Keys are not tied to an element, so they do not
 * use data-action; a press with a modifier key or during text composition (an
 * input method editor) is left to the browser.
 *
 * A key with an action does nothing else (the browser's own action is prevented: on
 * Android an unhandled Escape is also the system's Back), and a held key acts once: its
 * repeats do nothing, also when the key went down on the screen shown before. The keys in
 * `repeating` are the exception: held, they act again and again (moving through a list).
 * @param {EventTarget} target usually `document`
 * @param {Record<string, (event: KeyboardEvent) => void>} actions key → function
 * @param {(event: KeyboardEvent) => boolean} [isForeign] true for a press that belongs to
 *   something else (e.g. a text field): it is left alone
 * @param {readonly string[]} [repeating] the keys whose repeats act too
 * @returns {() => void} stops listening
 */
export function onKeys(target, actions, isForeign = () => false, repeating = []) {
  const listener = (event) => {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!Object.hasOwn(actions, event.key) || isForeign(event)) return;
    event.preventDefault();
    if (!event.repeat || repeating.includes(event.key)) actions[event.key](event);
  };
  target.addEventListener('keydown', listener);
  return () => target.removeEventListener('keydown', listener);
}
