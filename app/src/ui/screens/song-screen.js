// The Song view screen (product spec songs.md, "Song view (M3)"): loads one song
// and shows it; closes with the close button or the keys of Back to the screen it was opened
// from (the Songs screen or a setlist). The other keys scroll the text (ui/scroll-keys.js,
// keyboard-and-pedal.md, "Song view"). Back and the Android back gesture need no
// code: they change the address and the router shows that screen.
// A− and A+ (the font size), the Columns toggle and keeping the screen on are shared with play mode
// (ui/stage.js).
// Add to setlist (product spec setlists.md, Add to setlist from a song) reads the
// setlists when it is tapped, so the question shows them as stored now, and fills the
// question in its place in the page. Done puts the song in exactly the checked
// setlists in one save (setSongSetlists) before the question closes (ui/dialogs.js,
// `check`); a failed save keeps it open with its boxes and the message inside it. A
// song deleted meanwhile changes nothing and shows the Songs screen. Damaged stored
// setlists left out are logged as a count, as on the Setlists screen.
// The More button's menu (Export song, Print song, Full screen) is in ui/library-actions.js.
// Full screen (songs.md, Full screen; T-157): the choice is read with the other
// preferences and stored apart from play mode's; ui/full-screen.js turns it on and off
// (the menu item, the corner toggle; Escape leaves it before it closes the screen, after
// an open panel: ui/transpose.js and ui/unreadable.js keep their Escape from the document).
// The key chip and the transpose panel (songs.md, Transpose) are in ui/transpose.js, the
// warning chip and the unreadable chords panel (songs.md, T-101) in ui/unreadable.js; both
// share the song part (ui/stage.js). The song saved with a new transposition or notation
// is the one Add to setlist and the menu use.
// The Chord notation setting (songs.md, M10) is read when the screen loads and passed to
// the views.
// The tag row (songs.md, Tags in the Song view; components/tag-row.js): a tap on a tag sets the
// Songs screen's filter and opens it as a new entry; "+N" shows the tags behind it.
// The video block (songs.md, Video) and what its tap and the connection do are in
// ui/video.js.

import { getChordNotation, getColumns, getFontSize, getSongFullScreen, setSongFullScreen } from '../../data/settings-repository.js';
import { STORAGE_FAILURES } from '../../data/database.js';
import { listSetlists, setSongSetlists } from '../../data/setlist-repository.js';
import { getSong, listSongs } from '../../data/song-repository.js';
import { setlistSongs, sortSetlists } from '../../domain/setlists.js';
import { closeDialogs, openDialog } from '../dialogs.js';
import { delegate } from '../events.js';
import { startFullScreen } from '../full-screen.js';
import { onCommands } from '../keys.js';
import { songMenuActions } from '../library-actions.js';
import { render } from '../html.js';
import { log } from '../log.js';
import { startScrollKeys } from '../scroll-keys.js';
import { startSongPart, startStage } from '../stage.js';
import { startTranspose } from '../transpose.js';
import { startUnreadable } from '../unreadable.js';
import { startVideo } from '../video.js';
import { showAllTags } from '../tag-chips.js';
import { SONGS_HASH } from '../routes.js';
import {
  ADD_TO_SETLIST_DIALOG_ID, ADD_TO_SETLIST_FAILURE_ID, SONG_PART_ID, addToSetlistFailure, addToSetlistQuestion, songPart, songView,
} from '../views/song-view.js';

/**
 * @param {{ filterSongsBy?: (tagKey: string) => void, onOpen?: (songId: string) => void }} [options] filterSongsBy: sets the Songs screen's tag filter
 *   (and empties its search text) before the screen opens;
 *   onOpen: told which song is shown
 * @returns {import('../router.js').Screen}
 */
export function createSongScreen({ filterSongsBy = () => {}, onOpen = () => {} } = {}) {
  return {
    // null for an unknown id: the router shows the list
    async load({ id }) {
      const [song, fontSize, columns, notation, fullScreen] = await Promise.all([
        getSong(id), getFontSize(), getColumns(), getChordNotation(), getSongFullScreen(),
      ]);
      return song && { song, fontSize, columns, notation, fullScreen };
    },

    show(root, { song: loaded, fontSize, columns, notation, fullScreen: full }, navigation) {
      let song = loaded;
      render(root, songView(song, fontSize, columns, notation));
      window.scrollTo(0, 0);
      onOpen(song.id);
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

      const stage = startStage(root, fontSize, columns);
      const part = startSongPart(root, {
        song,
        part: () => root.querySelector(`#${SONG_PART_ID}`),
        view: (current, header) => songPart(current, stage.fontSize(), header, notation),
        layout: stage.layout,
        saved: (changed) => { song = changed; },
        gone: () => { if (shown) navigation.home(); },
      });

      const fullScreen = startFullScreen(root, full, {
        save: setSongFullScreen,
        offFocus: () => root.querySelector('.stage-bar [data-action="open-more"]'),
      });
      const scroll = startScrollKeys(root, stage.fontSize);
      const stops = [
        delegate(root, 'click', {
          'close-stage': navigation.close,
          'add-to-setlist': addToSetlist,
          'show-all-tags': () => showAllTags(root),
          // A tag opens the Songs screen filtered by it, with no search text; Back returns here.
          'filter-by-tag': (_event, tag) => {
            filterSongsBy(/** @type {HTMLElement} */ (tag).dataset.item ?? '');
            navigation.open(SONGS_HASH);
          },
          ...songMenuActions(song.id, navigation, fullScreen.enter),
        }),
        onCommands(document, {
          ...scroll.commands,
          back: navigation.close,
          // Escape leaves full screen first, and closes the Song view only when it is off.
          escape: () => { if (!fullScreen.leave()) navigation.close(); },
        }),
        scroll.stop,
        fullScreen.stop,
        startTranspose(root, part),
        startUnreadable(root, part),
        startVideo(root, part.song),
        part.stop,
        stage.stop,
      ];
      return () => {
        shown = false;
        closeDialogs(root);
        stops.forEach((stop) => stop());
      };
    },
  };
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
