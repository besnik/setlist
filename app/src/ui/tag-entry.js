// The Tags field of the song form at work (product spec songs.md, "Song tags" — Tags in
// the song form): it keeps the song's tags in the form, the typed text and the message,
// and draws the field's chips, message and suggestions again (components/tag-field.js)
// without drawing the input again, so typing, the caret and the phone keyboard stay.
//
// - Add, Enter, a typed comma or a tap on a suggestion adds the tag (domain/song-tags.js,
//   addTag): cleaned, in the songbook's spelling, in its sorted place; the input empties.
//   A tag over a limit is not added: the input keeps the text and the message says why.
// - × removes the tag from the song; the focus goes to the next chip's ×, the one before,
//   or the input, so a keyboard user does not lose it.
// - Suggestions (suggestTags): while text is typed, the songbook's tags that contain it;
//   with an empty input, the most used ones while the field has the focus. A press on
//   Add or a suggestion does not take the focus from the input (pointerdown), so the
//   phone keyboard stays open for the next tag.
// - The form screen asks for the tags as the form holds them (read: with a typed text
//   that Add would take, so it counts for Unsaved changes and the draft) and, on Save,
//   for the tags with any typed text (typedTags), then settles the field with what Save found.

import { addTag, songTags, spellingOf, suggestTags, cleanTag } from '../domain/song-tags.js';
import { delegate } from './events.js';
import { render } from './html.js';
import { TAG_FIELD_IDS, tagChips, tagMessage, tagSuggestions } from './components/tag-field.js';

/**
 * @typedef {object} TagEntry
 * @property {() => import('./components/tag-field.js').TagFieldState} view what the field shows, for a redraw of the whole form
 * @property {() => string[]} read the tags, with a typed text that Add would take
 * @property {() => string[]} typedTags the tags with any typed text as the last tag, for Save
 * @property {(message: string) => void} settle after Save's check: '' takes the typed text
 *   into the tags (cleaned and sorted) and empties the input; a message keeps the text and shows it
 * @property {(tags: readonly string[]) => void} reset the field as opened with these tags (Discard of a draft)
 * @property {() => void} stop
 */

/**
 * Starts the Tags field of a form drawn in `root`.
 * @param {HTMLElement} root the screen
 * @param {readonly string[]} tags the tags the form shows first
 * @param {readonly import('../domain/songs.js').Song[]} songs the other songs of the songbook
 * @returns {TagEntry}
 */
export function startTagEntry(root, tags, songs) {
  let current = [...tags];
  let text = '';
  let message = '';
  let focused = false;

  const element = (id) => /** @type {HTMLElement | null} */ (root.querySelector(`#${id}`));
  const input = () => /** @type {HTMLInputElement | null} */ (element(TAG_FIELD_IDS.input));
  const suggestions = () => (focused || cleanTag(text) !== '' ? suggestTags(text, songs, current) : []);

  // Draws the parts that change; the input itself only gets its value and its error state.
  function update({ chips = false } = {}) {
    const field = input();
    if (!field) return;
    if (chips) {
      const list = /** @type {HTMLElement} */ (element(TAG_FIELD_IDS.chips));
      render(list, tagChips(current));
      list.hidden = current.length === 0;
    }
    if (field.value !== text) field.value = text;
    field.setAttribute('aria-invalid', message ? 'true' : 'false');
    field.setAttribute('aria-describedby', message ? TAG_FIELD_IDS.message : '');
    render(/** @type {HTMLElement} */ (element(TAG_FIELD_IDS.messageSlot)), tagMessage(message));
    const box = /** @type {HTMLElement} */ (element(TAG_FIELD_IDS.suggestions));
    const shown = suggestions();
    render(box, tagSuggestions(shown));
    box.hidden = shown.length === 0;
  }

  // Adds a text as a tag; true when it was taken (or was empty or already there).
  function add(typed) {
    const result = addTag(current, typed, songs);
    current = result.tags;
    message = result.message;
    return message === '';
  }

  function addTyped() {
    if (add(text)) text = '';
    update({ chips: true });
  }

  const stopClicks = delegate(root, 'click', {
    'tag-add': () => {
      addTyped();
      input()?.focus({ preventScroll: true });
    },
    'tag-suggest': (_event, button) => {
      add(/** @type {HTMLElement} */ (button).dataset.item ?? '');
      text = message === '' ? '' : text;
      update({ chips: true });
      input()?.focus({ preventScroll: true });
    },
    'tag-remove': (_event, button) => {
      const tag = /** @type {HTMLElement} */ (button).dataset.item;
      const index = current.indexOf(tag ?? '');
      const hadFocus = document.activeElement === button;
      current = current.filter((other) => other !== tag);
      message = '';
      update({ chips: true });
      if (!hadFocus) return;
      const removes = root.querySelectorAll(`#${TAG_FIELD_IDS.chips} [data-action="tag-remove"]`);
      const next = /** @type {HTMLElement | undefined} */ (removes[Math.min(index, removes.length - 1)]) ?? input();
      next?.focus({ preventScroll: true });
    },
  });

  // Add and a suggestion leave the focus in the input (the keyboard stays open).
  const stopPress = delegate(root, 'pointerdown', {
    'tag-add': (event) => event.preventDefault(),
    'tag-suggest': (event) => event.preventDefault(),
  });

  const onInput = (event) => {
    if (event.target !== input()) return;
    const value = /** @type {HTMLInputElement} */ (event.target).value;
    if (value.includes(',')) {
      // Each part before a comma is added; the first that is not taken stays in the input
      // with the rest (without the comma that ends the text).
      const parts = value.split(',');
      let rest = /** @type {string} */ (parts.pop());
      for (let index = 0; index < parts.length; index += 1) {
        if (!add(parts[index])) {
          rest = [...parts.slice(index), rest].join(',').replace(/,$/u, '');
          break;
        }
      }
      text = rest;
      update({ chips: true });
      return;
    }
    text = value;
    message = '';
    update();
  };

  const onKeyDown = (event) => {
    if (event.target !== input() || event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    addTyped();
  };

  const onFocusIn = (event) => {
    if (event.target !== input() || focused) return;
    focused = true;
    update();
  };

  // The empty input's suggestions go when the focus leaves the field.
  const onFocusOut = (event) => {
    if (event.target !== input()) return;
    const field = element(TAG_FIELD_IDS.field);
    if (field && event.relatedTarget instanceof Node && field.contains(event.relatedTarget)) return;
    focused = false;
    update();
  };

  root.addEventListener('input', onInput);
  root.addEventListener('keydown', onKeyDown);
  root.addEventListener('focusin', onFocusIn);
  root.addEventListener('focusout', onFocusOut);

  return {
    view: () => ({ tags: current, text, message, suggestions: suggestions() }),
    read() {
      // A typed text over a limit is left out on purpose: only a text that Add would
      // take counts (songs.md, Tags in the song form); Save still stops on it.
      const result = addTag(current, text, songs);
      return result.message === '' ? result.tags : [...current];
    },
    typedTags: () => (cleanTag(text) === '' ? [...current] : [...current, spellingOf(text, songs)]),
    settle(found) {
      message = found;
      if (found === '') {
        current = songTags(cleanTag(text) === '' ? current : [...current, spellingOf(text, songs)]);
        text = '';
      }
    },
    reset(opened) {
      current = [...opened];
      text = '';
      message = '';
    },
    stop() {
      stopClicks();
      stopPress();
      root.removeEventListener('input', onInput);
      root.removeEventListener('keydown', onKeyDown);
      root.removeEventListener('focusin', onFocusIn);
      root.removeEventListener('focusout', onFocusOut);
    },
  };
}
