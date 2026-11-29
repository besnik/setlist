// The Song view screen (product spec songs.md, "Song view (M3)"): loads one song
// and shows it; closes with the close button or Escape to the screen it was opened
// from (the Songs screen or a setlist). Back and the Android back gesture need no
// code: they change the address and the router shows that screen.
// A− and A+ change the font size of the song text, the same for every song and
// remembered on the device (data/settings-repository.js). While the view is shown,
// the screen stays on (wake-lock.js).
// Add to setlist (product spec setlists.md, Add to setlist from a song) reads the
// setlists when it is tapped, so the question shows them as stored now, and fills the
// question in its place in the page. Done puts the song in exactly the checked
// setlists in one save (setSongSetlists) before the question closes (ui/dialogs.js,
// `check`); a failed save keeps it open with its boxes and the message inside it. A
// song deleted meanwhile changes nothing and shows the Songs screen. Damaged stored
// setlists left out are logged as a count, as on the Setlists screen.

import { canGrowFontSize, canShrinkFontSize, largerFontSize, smallerFontSize } from '../../domain/font-size.js';
import { getFontSize, setFontSize } from '../../data/settings-repository.js';
import { STORAGE_FAILURES } from '../../data/database.js';
import { listSetlists, setSongSetlists } from '../../data/setlist-repository.js';
import { getSong, listSongs } from '../../data/song-repository.js';
import { setlistSongs, sortSetlists } from '../../domain/setlists.js';
import { closeDialogs, openDialog } from '../dialogs.js';
import { delegate, onKeys } from '../events.js';
import { render } from '../html.js';
import { log } from '../log.js';
import {
  ADD_TO_SETLIST_DIALOG_ID, ADD_TO_SETLIST_FAILURE_ID, addToSetlistFailure, addToSetlistQuestion, songView,
} from '../views/song-view.js';
import { keepScreenOn } from '../wake-lock.js';

/** @returns {import('../router.js').Screen} */
export function createSongScreen() {
  return {
    // null for an unknown id: the router shows the list
    async load({ id }) {
      const [song, fontSize] = await Promise.all([getSong(id), getFontSize()]);
      return song && { song, fontSize };
    },

    show(root, { song, fontSize }, navigation) {
      render(root, songView(song, fontSize));
      window.scrollTo(0, 0);
      // Opened from a screen of the app (the Songs screen, a setlist), closing goes back
      // to it, so the history does not grow. Opened directly by its address, there may
      // be another website before it, so closing shows the Songs screen in its place.
      const close = navigation.from !== null ? navigation.back : navigation.home;
      let size = fontSize;
      const resize = (change) => () => {
        size = change(size);
        applyFontSize(root, size);
        setFontSize(size);
      };
      let shown = true;
      let asking = false; // the question is being read or is open; another tap does nothing
      const addToSetlist = async (_event, button) => {
        if (asking) return;
        asking = true;
        try {
          const gone = await askSetlists(root, song, button);
          if (gone && shown) navigation.home();
        } finally {
          asking = false;
        }
      };

      const stops = [
        delegate(root, 'click', {
          'close-song': close,
          'smaller-text': resize(smallerFontSize),
          'larger-text': resize(largerFontSize),
          'add-to-setlist': addToSetlist,
        }),
        onKeys(document, { Escape: close }),
        keepScreenOn(),
      ];
      return () => {
        shown = false;
        closeDialogs(root);
        stops.forEach((stop) => stop());
      };
    },
  };
}

// Updates the shown view in place instead of rendering it again, so the pressed
// button keeps its keyboard focus and the text its scroll position.
function applyFontSize(root, size) {
  root.querySelector('.song-sheet').style.setProperty('--sheet-size', `${size}px`);
  root.querySelector('[data-action="smaller-text"]').disabled = !canShrinkFontSize(size);
  root.querySelector('[data-action="larger-text"]').disabled = !canGrowFontSize(size);
}

// Opens the Add to setlist question with the setlists as stored now and saves the
// checked ones on Done. Resolves true when the song was deleted meanwhile (nothing was
// changed), else false.
async function askSetlists(root, song, button) {
  const [{ setlists, skipped }, { songs }] = await Promise.all([listSetlists(), listSongs()]);
  if (skipped > 0) log.warn(`Damaged setlists in storage left out: ${skipped}`);
  // Counts come from the songs that exist, never from songIds.length.
  const choices = sortSetlists(setlists).map((setlist) => ({
    setlist,
    songCount: setlistSongs(setlist, songs).length,
    member: setlist.songIds.includes(song.id),
  }));
  const place = /** @type {HTMLElement | null} */ (root.querySelector('#add-to-setlist-question'));
  if (!place) return false; // the screen was hidden while reading
  render(place, addToSetlistQuestion(choices));
  const dialog = /** @type {HTMLDialogElement} */ (document.getElementById(ADD_TO_SETLIST_DIALOG_ID));

  let gone = false;
  const save = async () => {
    const boxes = [...dialog.querySelectorAll('input[type="checkbox"]')];
    const checked = boxes.filter((box) => box.checked).map((box) => box.dataset.item);
    const unchanged = choices.every(({ setlist, member }) => checked.includes(setlist.id) === member);
    if (unchanged) return true; // nothing is saved
    try {
      gone = !(await setSongSetlists(song.id, checked));
      return true;
    } catch (failure) {
      if (!STORAGE_FAILURES.has(failure?.name)) throw failure;
      render(/** @type {HTMLElement} */ (document.getElementById(ADD_TO_SETLIST_FAILURE_ID)), addToSetlistFailure(true));
      return false;
    }
  };
  await openDialog(dialog, button, { check: save });
  return gone;
}
