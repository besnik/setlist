// The song picker (product spec setlists.md, Choose songs; Saved on the device — Save
// fails): loads one setlist and the songs and lets the user check the songs the
// setlist should have. The setlist's songs are checked when it opens; the search
// (domain/song-search.js) filters the rows as the user types, and a tap on a tag chip
// filters them by the tag (setlists.md, M203; components/tag-filter.js); both start
// empty each time; a checked song that is filtered out stays checked. Checking and unchecking
// only change the screen's state (the browser toggles the box), and only the header
// line is rendered again, so nothing is lost while typing or scrolling.
// Done applies the selection (domain/setlists.js, applySelection): the songs that stay
// checked keep their order, the newly checked ones follow in the order they were
// checked. More than 500 songs, or a failed save, keep the picker open with its
// boxes as they were and show the message at the top; a selection that changes
// nothing saves nothing. Songs deleted meanwhile are left out by the repository, and
// a setlist deleted meanwhile is not saved again: the Setlists screen shows.
// Done, Cancel and Escape show the setlist: back in the history when the picker was
// opened from it, else in place of this address, so the picker never stays in the
// history. The browser's Back needs no code; nothing is saved then, without a question
// (the picker keeps no draft). While a Done is saved, Cancel and Escape do nothing,
// so a Cancel never ends in a save. An unknown setlist shows the Setlists screen.

import { STORAGE_FAILURES } from '../../data/database.js';
import { SAVE_FAILURE } from '../components/failure-message.js';
import { getSetlist, setSetlistSongs } from '../../data/setlist-repository.js';
import { getChordNotation } from '../../data/settings-repository.js';
import { listSongs } from '../../data/song-repository.js';
import { EMPTY_QUERY, searchSongs, toggleTag } from '../../domain/song-search.js';
import { applySelection, sameSongs, setlistSongs, setlistSongsError } from '../../domain/setlists.js';
import { libraryTags } from '../../domain/song-tags.js';
import { sortSongs } from '../../domain/songs.js';
import { delegate, onKeys } from '../events.js';
import { render } from '../html.js';
import { markTagOn } from '../tag-chips.js';
import { pickerFailure, pickerHeaderLine, pickerSongList, songPickerView } from '../views/song-picker-view.js';
import { fieldErrorText } from '../wording/field-errors.js';

/** @typedef {import('../../domain/setlists.js').Setlist} Setlist */
/** @typedef {import('../../domain/songs.js').Song} Song */

/** @returns {import('../router.js').Screen} */
export function createSongPickerScreen() {
  return {
    // null for an unknown id: the router shows the Setlists screen
    async load({ id }) {
      const [setlist, { songs }, notation] = await Promise.all([getSetlist(id), listSongs(), getChordNotation()]);
      return setlist && { setlist, songs: sortSongs(songs), notation };
    },

    show(root, /** @type {{ setlist: Setlist, songs: Song[], notation: import('../../domain/chord-notation.js').ChordNotation }} */ data, navigation) {
      const { setlist, songs, notation } = data;
      // The setlist's songs that exist, in its order; then the newly checked ones in
      // the order they were checked (a Set keeps the order things were added in).
      const stored = setlistSongs(setlist, songs).map((song) => song.id);
      const checked = new Set(stored);
      let query = EMPTY_QUERY;
      let shown = true;
      let saving = false; // a Done is being saved; another Done meanwhile is ignored

      render(root, songPickerView({ setlist, songs, shown: songs, tags: libraryTags(songs), checked, notation }));
      window.scrollTo(0, 0);

      const { close } = navigation;
      const part = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

      // The message at the top; seen, the focus stays where it is.
      const showFailure = (/** @type {string} */ message) => {
        render(part('picker-failure'), pickerFailure(message));
        window.scrollTo(0, 0);
      };

      const showSearch = () => {
        render(part('picker-song-list'), pickerSongList(songs, searchSongs(songs, query), checked, notation));
        markTagOn(root, query.tag);
      };

      const search = (_event, input) => {
        query = { ...query, text: input.value };
        showSearch();
      };

      const filterByTag = (_event, chip) => {
        query = toggleTag(query, chip.dataset.item ?? '');
        showSearch();
      };

      const toggle = (_event, box) => {
        const songId = box.dataset.item;
        if (box.checked) checked.add(songId);
        else checked.delete(songId);
        render(part('picker-header-line'), pickerHeaderLine(setlist, checked.size));
      };

      const done = async () => {
        if (saving) return;
        const songIds = applySelection(stored, [...checked]);
        const tooMany = setlistSongsError(songIds.length);
        if (tooMany) {
          showFailure(fieldErrorText(tooMany));
          return;
        }
        if (sameSongs(songIds, stored)) {
          close(); // nothing changed: nothing is saved
          return;
        }
        saving = true;
        let saved;
        try {
          saved = await setSetlistSongs(setlist.id, songIds);
        } catch (error) {
          if (!STORAGE_FAILURES.has(error?.name)) throw error;
          if (shown) showFailure(SAVE_FAILURE);
          return;
        } finally {
          saving = false;
        }
        if (!shown) return;
        if (saved === null) navigation.closeGone();
        else close();
      };

      const cancel = () => {
        if (!saving) close();
      };

      const stops = [
        delegate(root, 'input', { search }),
        delegate(root, 'change', { toggle }),
        delegate(root, 'click', { cancel, done, 'tag-filter': filterByTag }),
        onKeys(document, { Escape: cancel }),
      ];
      return () => {
        shown = false;
        stops.forEach((stop) => stop());
      };
    },
  };
}
