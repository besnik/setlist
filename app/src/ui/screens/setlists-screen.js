// The Setlists screen (product spec setlists.md, Navigation, Setlists screen and
// Create): loads the setlists, the songs and the places play mode left, shows the setlists with the number of
// their songs that exist (the last changed first) and a Play button (T-152), and creates a new setlist with the
// name question. The question checks the name and saves before it closes: an invalid
// name or a failed save keeps it open with the typed name and the message inside it
// (ui/dialogs.js, `check`). The new setlist then opens as a new history entry, so Back
// from it shows this screen with the new setlist at the top of the list. A row opens
// its setlist (a link).
// The screen keeps its scroll position in memory while the app is open (restored when
// it shows again; forget() drops it, after Reset data); the tab bar and the keys of Back
// switch to the other tabs (ui/tabs.js), the More
// menu imports a file and backs up the songbook (ui/library-actions.js; after an
// import the screen loads again). The keys (ui/list-keys.js, keyboard-and-pedal.md) mark a
// setlist to open, starting at the one opened or played last (setLast). Damaged
// stored setlists the repository left out are logged as a count, without their content.

import { STORAGE_FAILURES } from '../../data/database.js';
import { addSetlist, listSetlists } from '../../data/setlist-repository.js';
import { getResume } from '../../data/settings-repository.js';
import { listSongs } from '../../data/song-repository.js';
import { continueSongId } from '../../domain/resume.js';
import { cleanSetlistName, setlistNameErrors, setlistSongs, sortSetlists } from '../../domain/setlists.js';
import { closeDialogs, openDialog } from '../dialogs.js';
import { delegate } from '../events.js';
import { html, render } from '../html.js';
import { marksStartRow, startListKeys } from '../list-keys.js';
import { moreMenuActions } from '../library-actions.js';
import { log } from '../log.js';
import { setlistHash } from '../routes.js';
import { t } from '../texts.js';
import { tabActions, tabCommands } from '../tabs.js';
import { nameDialogIds, nameFailure, nameMessage } from '../components/name-dialog.js';
import { NEW_SETLIST_DIALOG_ID, setlistList, setlistsView } from '../views/setlists-view.js';
import { fieldErrorText } from '../wording/field-errors.js';

/** @typedef {import('../../domain/setlists.js').Setlist} Setlist */
/** @typedef {import('../../domain/songs.js').Song} Song */

/** @returns {import('../router.js').Screen & { forget: () => void, setLast: (setlistId: string) => void }} */
export function createSetlistsScreen() {
  let scroll = 0;
  /** @type {string | null} */
  let lastId = null; // the setlist opened or played last since the app was started

  return {
    async load() {
      const [{ setlists, skipped }, { songs }] = await Promise.all([listSetlists(), listSongs()]);
      if (skipped > 0) log.warn(`Damaged setlists in storage left out: ${skipped}`);
      const resumes = new Map(await Promise.all(setlists.map(async (setlist) => [setlist.id, await getResume(setlist.id)])));
      return { setlists, songs, resumes };
    },

    show(root, /** @type {{ setlists: Setlist[], songs: Song[], resumes: Map<string, import('../../domain/resume.js').Resume | null> }} */ { setlists, songs, resumes }, navigation) {
      let list = setlists;
      let shown = true;
      // Counts come from the songs that exist, never from songIds.length (an id may name a deleted song).
      // The Play button starts where the setlist's own Play pill does: the song to continue with, else the first.
      const rows = () => sortSetlists(list).map((setlist) => {
        const queue = setlistSongs(setlist, songs);
        const continueId = continueSongId(resumes.get(setlist.id) ?? null, queue);
        return { setlist, songCount: queue.length, playId: continueId ?? queue[0]?.id ?? null, continued: continueId !== null };
      });

      render(root, setlistsView({ rows: rows() }));
      window.scrollTo(0, scroll);

      const ids = nameDialogIds(NEW_SETLIST_DIALOG_ID);
      const field = /** @type {HTMLInputElement} */ (document.getElementById(ids.field));

      // The error below the field and the failure message at the top of the question.
      const showProblem = (/** @type {import('../../domain/song-fields.js').InputError | null} */ error, failed) => {
        field.setAttribute('aria-invalid', error ? 'true' : 'false');
        render(/** @type {HTMLElement} */ (document.getElementById(ids.message)), nameMessage(fieldErrorText(error)));
        render(/** @type {HTMLElement} */ (document.getElementById(ids.failure)), nameFailure(failed));
      };

      // Shows a saved setlist at the top of the list.
      const showCreated = (/** @type {Setlist} */ setlist) => {
        list = [...list, setlist];
        render(/** @type {HTMLElement} */ (root.querySelector('.page-header__count')), html`${t('common.setlists', { count: list.length })}`);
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

      const stops = [
        delegate(root, 'click', { ...tabActions(navigation), ...moreMenuActions(navigation), 'new-setlist': create }),
        startListKeys(root, {
          rows: '.setlist-row__open',
          startHref: () => lastId && setlistHash(lastId),
          markNow: marksStartRow(navigation),
          ...tabCommands(navigation),
        }),
      ];
      return () => {
        shown = false;
        scroll = window.scrollY;
        closeDialogs(root);
        stops.forEach((stop) => stop());
      };
    },

    /** Forgets the kept scroll position and the last setlist (Reset data): the screen next shows at the top. */
    forget() {
      scroll = 0;
      lastId = null;
    },

    /** Tells which setlist was opened or played last: the keys start at it. */
    setLast(setlistId) {
      lastId = setlistId;
    },
  };
}
