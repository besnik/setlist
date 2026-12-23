// What the warning chip and the unreadable chords panel do in the Song view (product
// spec songs.md, "Chords the app cannot read" and "Unreadable chords (T-101)"): the chip
// opens and closes the panel, Escape inside the panel closes it (the focus back to the
// chip), and Switch to German / International saves the song's notation at once
// (data/song-repository.js, setSongNotation) and shows the song again with the focus on
// the key chip. Edit song is a plain link. The song shown and the open panel are the
// screen's song part (ui/stage.js, startSongPart), shared with the transpose panel
// (ui/transpose.js): opening one panel closes the other. Play mode has no chip.
//
// - A failed save shows the failure message of Save fails in the panel; the song stays
//   as it was. A song deleted meanwhile (in another tab) is the screen's to handle.
// - A second tap on the switch while the first is saving does nothing.

import { STORAGE_FAILURES } from '../data/database.js';
import { setSongNotation } from '../data/song-repository.js';
import { CLOSED_HEADER } from './components/stage-song.js';
import { delegate } from './events.js';
import { log } from './log.js';

/** @type {import('./components/stage-song.js').HeaderState} */
const OPEN = Object.freeze({ panel: 'unreadable', failed: false });

/**
 * Starts the warning chip and the unreadable chords panel for the song part of `root`.
 * @param {HTMLElement} root the stage screen
 * @param {import('./stage.js').SongPart} songPart the song shown and the header's panel
 * @returns {() => void} undoes everything
 */
export function startUnreadable(root, songPart) {
  const isOpen = () => songPart.header().panel === 'unreadable';
  const setOpen = (open) => songPart.update({ header: open ? OPEN : CLOSED_HEADER }, ['toggle-unreadable']);

  let switching = false;
  const switchNotation = async (_event, button) => {
    if (switching) return;
    switching = true;
    const shown = songPart.song();
    try {
      const song = await setSongNotation(shown.id, button.dataset.notation);
      if (songPart.stopped()) return;
      if (!song) {
        songPart.gone();
        return;
      }
      // The panel closes; a transpose panel opened meanwhile stays.
      songPart.update({ song, header: isOpen() ? CLOSED_HEADER : songPart.header() }, ['toggle-transpose']);
    } catch (failure) {
      if (!STORAGE_FAILURES.has(failure?.name)) throw failure;
      if (!songPart.stopped() && isOpen()) songPart.update({ header: { ...OPEN, failed: true } }, ['switch-notation']);
    } finally {
      switching = false;
    }
  };

  // Escape inside the panel closes it, and only it (not the stage screen).
  const escape = (event) => {
    if (event.key !== 'Escape' || !isOpen() || !(event.target instanceof Element) || !event.target.closest('.unreadable-panel')) return;
    event.preventDefault(); // on Android an unhandled Escape is also Back
    event.stopPropagation();
    setOpen(false);
  };
  root.addEventListener('keydown', escape);

  const stops = [
    delegate(root, 'click', {
      'toggle-unreadable': () => setOpen(!isOpen()),
      'switch-notation': (event, button) => switchNotation(event, button).catch((error) => log.error('Could not switch the notation', error)),
    }),
    () => root.removeEventListener('keydown', escape),
  ];
  return () => stops.forEach((stop) => stop());
}
