// What the key chip and the transpose panel do on a stage screen (product spec
// songs.md, Transpose and "Transpose panel (T-098)"; play-mode.md, Font size and screen
// lock): the chip opens and closes the panel, −1, +1 and Reset save the song's new
// transposition at once (the screen's save; data/song-repository.js, setSongTranspose,
// unless it gives another) and show the song again, Done and Escape inside the panel close it. Shared by the Song view and play
// mode; the song shown and the open panel are the screen's song part (ui/stage.js,
// startSongPart), shared with the unreadable chords panel (ui/unreadable.js): opening
// one panel closes the other.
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
import { CLOSED_HEADER } from './components/stage-song.js';
import { delegate } from './events.js';
import { log } from './log.js';

/** @type {import('./components/stage-song.js').HeaderState} */
const OPEN = Object.freeze({ panel: 'transpose', failed: false });

/**
 * Starts the key chip and the transpose panel for the song part of the screen `root`.
 * @param {HTMLElement} root the stage screen
 * @param {import('./stage.js').SongPart} songPart the song shown and the header's panel
 * @param {(id: string, shift: number) => Promise<import('../domain/songs.js').Song | null>} [save]
 *   saves the song's new transposition; a song of the library when not given
 * @returns {() => void} undoes everything
 */
export function startTranspose(root, songPart, save = setSongTranspose) {
  const isOpen = () => songPart.header().panel === 'transpose';
  const setOpen = (open) => songPart.update({ header: open ? OPEN : CLOSED_HEADER }, ['toggle-transpose']);

  // Saves the shift `next` gives from the transposition saved now; `action` is the button.
  // A tap counts only for the song shown when it was made (play mode may have moved on).
  const change = async (tapped, next, action) => {
    if (songPart.stopped() || songPart.song().id !== tapped) return;
    const shown = songPart.song();
    const shift = next(shown.transpose ?? 0);
    if (shift === (shown.transpose ?? 0)) return;
    const focus = [action, 'transpose-done'];
    try {
      const song = await save(shown.id, shift);
      if (songPart.stopped() || songPart.song().id !== shown.id) return; // another song shows meanwhile
      if (!song) {
        songPart.gone();
        return;
      }
      // Done pressed (or the other panel opened) meanwhile keeps the header as it is now.
      songPart.update({ song, header: isOpen() ? OPEN : songPart.header() }, focus);
    } catch (failure) {
      if (!STORAGE_FAILURES.has(failure?.name)) throw failure;
      if (songPart.stopped() || songPart.song().id !== shown.id) return;
      songPart.update({ header: isOpen() ? { ...OPEN, failed: true } : songPart.header() }, focus);
    }
  };
  let changing = Promise.resolve();
  const tap = (next, action) => () => {
    const tapped = songPart.song().id;
    changing = changing.then(() => change(tapped, next, action)).catch((error) => log.error('Could not transpose the song', error));
  };

  // Escape inside the panel closes it, and only it (not the stage screen).
  const escape = (event) => {
    if (event.key !== 'Escape' || !isOpen() || !(event.target instanceof Element) || !event.target.closest('.transpose-panel')) return;
    event.preventDefault(); // on Android an unhandled Escape is also Back
    event.stopPropagation();
    setOpen(false);
  };
  root.addEventListener('keydown', escape);

  const stops = [
    delegate(root, 'click', {
      'toggle-transpose': () => setOpen(!isOpen()),
      'transpose-done': () => setOpen(false),
      'transpose-down': tap((shift) => stepTranspose(shift, -1), 'transpose-down'),
      'transpose-up': tap((shift) => stepTranspose(shift, 1), 'transpose-up'),
      'transpose-reset': tap(() => 0, 'transpose-reset'),
    }),
    () => root.removeEventListener('keydown', escape),
  ];
  return () => stops.forEach((stop) => stop());
}
