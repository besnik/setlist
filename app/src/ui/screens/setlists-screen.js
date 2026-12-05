// The Setlists screen (product spec setlists.md, Navigation, Setlists screen and
// Create): loads the setlists and the songs, shows the setlists with the number of
// their songs that exist (the last changed first), and creates a new setlist with the
// name question. The question checks the name and saves before it closes: an invalid
// name or a failed save keeps it open with the typed name and the message inside it
// (ui/dialogs.js, `check`). The new setlist then opens as a new history entry, so Back
// from it shows this screen with the new setlist at the top of the list. A row opens
// its setlist (a link).
// The screen keeps its scroll position in memory while the app is open (restored when
// it shows again; forget() drops it, after Reset data); the tab bar switches to the Songs screen (ui/tabs.js), the More
// menu imports a file and backs up the songbook (ui/library-actions.js; after an
// import the screen loads again). Damaged
// stored setlists the repository left out are logged as a count, without their content.

import { STORAGE_FAILURES } from '../../data/database.js';
import { addSetlist, listSetlists } from '../../data/setlist-repository.js';
import { listSongs } from '../../data/song-repository.js';
import { cleanSetlistName, setlistCountLabel, setlistNameErrors, setlistSongs, sortSetlists } from '../../domain/setlists.js';
import { closeDialogs, openDialog } from '../dialogs.js';
import { delegate } from '../events.js';
import { html, render } from '../html.js';
import { moreMenuActions } from '../library-actions.js';
import { log } from '../log.js';
import { setlistHash } from '../routes.js';
import { tabActions } from '../tabs.js';
import { nameDialogIds, nameFailure, nameMessage } from '../components/name-dialog.js';
import { NEW_SETLIST_DIALOG_ID, setlistList, setlistsView } from '../views/setlists-view.js';

/** @typedef {import('../../domain/setlists.js').Setlist} Setlist */
/** @typedef {import('../../domain/songs.js').Song} Song */

/** @returns {import('../router.js').Screen & { forget: () => void }} */
export function createSetlistsScreen() {
  let scroll = 0;

  return {
    async load() {
      const [{ setlists, skipped }, { songs }] = await Promise.all([listSetlists(), listSongs()]);
      if (skipped > 0) log.warn(`Damaged setlists in storage left out: ${skipped}`);
      return { setlists, songs };
    },

    show(root, /** @type {{ setlists: Setlist[], songs: Song[] }} */ { setlists, songs }, navigation) {
      let list = setlists;
      let shown = true;
      // Counts come from the songs that exist, never from songIds.length (an id may name a deleted song).
      const rows = () => sortSetlists(list).map((setlist) => ({ setlist, songCount: setlistSongs(setlist, songs).length }));

      render(root, setlistsView({ rows: rows() }));
      window.scrollTo(0, scroll);

      const ids = nameDialogIds(NEW_SETLIST_DIALOG_ID);
      const field = /** @type {HTMLInputElement} */ (document.getElementById(ids.field));

      // The error below the field and the failure message at the top of the question.
      const showProblem = (/** @type {string | null} */ message, failed) => {
        field.setAttribute('aria-invalid', message ? 'true' : 'false');
        render(/** @type {HTMLElement} */ (document.getElementById(ids.message)), nameMessage(message));
        render(/** @type {HTMLElement} */ (document.getElementById(ids.failure)), nameFailure(failed));
      };

      // Shows a saved setlist at the top of the list.
      const showCreated = (/** @type {Setlist} */ setlist) => {
        list = [...list, setlist];
        render(/** @type {HTMLElement} */ (root.querySelector('.page-header__count')), html`${setlistCountLabel(list.length)}`);
        render(/** @type {HTMLElement} */ (root.querySelector('#setlist-list')), setlistList(rows()));
        window.scrollTo(0, 0);
      };

      /** @type {Setlist | null} */
      let created = null; // saved by the open question

      // Saves the typed name; true closes the question. Each try clears the last message.
      // The list shows the saved setlist at once, also when the question was closed while
      // saving (e.g. by Android's back gesture).
      const save = async () => {
        const name = cleanSetlistName(field.value);
        const [error = null] = setlistNameErrors(name);
        showProblem(error, false);
        if (error) {
          field.focus();
          return false;
        }
        try {
          created = await addSetlist(name);
          if (shown) showCreated(created);
          return true;
        } catch (failure) {
          if (!STORAGE_FAILURES.has(failure?.name)) throw failure;
          showProblem(null, true);
          return false;
        }
      };

      // Opens the question empty; after Create the new setlist opens. A question closed
      // another way while saving (e.g. by Android's back gesture) stays on this screen,
      // which already lists the saved setlist.
      const create = async (_event, button) => {
        field.value = '';
        created = null;
        showProblem(null, false);
        const dialog = /** @type {HTMLDialogElement} */ (document.getElementById(NEW_SETLIST_DIALOG_ID));
        const choice = await openDialog(dialog, button, { check: save });
        if (choice === 'create' && created !== null && shown) navigation.open(setlistHash(created.id));
      };

      const stop = delegate(root, 'click', { ...tabActions(navigation), ...moreMenuActions(navigation), 'new-setlist': create });
      return () => {
        shown = false;
        scroll = window.scrollY;
        closeDialogs(root);
        stop();
      };
    },

    /** Forgets the kept scroll position (Reset data): the screen next shows at the top. */
    forget() {
      scroll = 0;
    },
  };
}
