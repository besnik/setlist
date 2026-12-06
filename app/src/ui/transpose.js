// What the key chip and the transpose panel do on a stage screen (product spec
// songs.md, Transpose and "Transpose panel (T-098)"; play-mode.md, Font size and screen
// lock): the chip opens and closes the panel, −1, +1 and Reset save the song's new
// transposition at once (data/song-repository.js, setSongTranspose) and show the song
// again, Done and Escape inside the panel close it. Shared by the Song view and play
// mode; each screen says where its song part is and how it looks.
//
// - Taps run one after another, each from the transposition saved by the one before,
//   so quick taps are never lost; a tap still waiting when another song shows (play
//   mode) is dropped. A tap that changes nothing saves nothing.
// - The song part is rendered again after each change; the focus goes back to the
//   button that was pressed (to Done when it is now disabled: Reset at 0), the columns
//   are worked out again (the longest line is measured on the transposed text).
// - A failed save shows the failure message of Save fails in the panel; the song stays
//   as it was. A song deleted meanwhile (in another tab) is the screen's to handle.

import { STORAGE_FAILURES } from '../data/database.js';
import { setSongTranspose } from '../data/song-repository.js';
import { stepTranspose } from '../domain/songs.js';
import { delegate } from './events.js';
import { render } from './html.js';
import { log } from './log.js';

/** @typedef {import('../domain/songs.js').Song} Song */
/** @typedef {import('./components/stage-song.js').TransposeState} TransposeState */

/**
 * Starts the key chip and the transpose panel for the song shown in `root`.
 * @param {HTMLElement} root the stage screen
 * @param {object} options
 * @param {Song} options.song the song shown, with the panel closed
 * @param {() => HTMLElement | null} options.part the element that holds the song part
 * @param {(song: Song, state: TransposeState) => ReturnType<typeof import('./html.js').html>} options.view the song part
 * @param {() => void} options.layout works out the columns again (ui/stage.js)
 * @param {(song: Song) => void} [options.saved] the song was saved with a new transposition
 * @param {() => void} options.gone the song no longer exists
 * @returns {{ show: (song: Song) => void, stop: () => void }}
 *   show: another song was rendered (play mode), with the panel closed; stop: undoes everything
 */
export function startTranspose(root, { song, part, view, layout, saved = () => {}, gone }) {
  let current = song;
  /** @type {TransposeState} */
  let state = { open: false, failed: false };
  let stopped = false;

  const draw = (focus) => {
    const place = part();
    if (stopped || !place) return;
    render(place, view(current, state));
    layout();
    if (!focus) return;
    const button = /** @type {HTMLButtonElement | null} */ (root.querySelector(`[data-action="${focus}"]`));
    const target = button && !button.disabled ? button : root.querySelector('[data-action="transpose-done"]');
    /** @type {HTMLElement | null} */ (target)?.focus();
  };
  const setOpen = (open) => {
    state = { open, failed: false };
    draw('toggle-transpose');
  };

  // Saves the shift `next` gives from the transposition saved now; `action` is the button.
  // A tap counts only for the song shown when it was made (play mode may have moved on).
  const change = async (tapped, next, action) => {
    if (stopped || current.id !== tapped) return;
    const shown = current;
    const shift = next(shown.transpose ?? 0);
    if (shift === (shown.transpose ?? 0)) return;
    try {
      const song = await setSongTranspose(shown.id, shift);
      if (stopped || current !== shown) return; // another song shows meanwhile
      if (!song) {
        gone();
        return;
      }
      current = song;
      state = { ...state, failed: false }; // Done pressed meanwhile keeps the panel closed
      saved(song);
    } catch (failure) {
      if (!STORAGE_FAILURES.has(failure?.name)) throw failure;
      if (stopped || current !== shown) return;
      state = { ...state, failed: true };
    }
    draw(action);
  };
  let changing = Promise.resolve();
  const tap = (next, action) => () => {
    const tapped = current.id;
    changing = changing.then(() => change(tapped, next, action)).catch((error) => log.error('Could not transpose the song', error));
  };

  // Escape inside the panel closes it, and only it (not the stage screen).
  const escape = (event) => {
    if (event.key !== 'Escape' || !state.open || !(event.target instanceof Element) || !event.target.closest('.transpose-panel')) return;
    event.stopPropagation();
    setOpen(false);
  };
  root.addEventListener('keydown', escape);

  const stops = [
    delegate(root, 'click', {
      'toggle-transpose': () => setOpen(!state.open),
      'transpose-done': () => setOpen(false),
      'transpose-down': tap((shift) => stepTranspose(shift, -1), 'transpose-down'),
      'transpose-up': tap((shift) => stepTranspose(shift, 1), 'transpose-up'),
      'transpose-reset': tap(() => 0, 'transpose-reset'),
    }),
    () => root.removeEventListener('keydown', escape),
  ];
  return {
    show: (song) => {
      current = song;
      state = { open: false, failed: false };
    },
    stop: () => {
      stopped = true;
      stops.forEach((stop) => stop());
    },
  };
}
