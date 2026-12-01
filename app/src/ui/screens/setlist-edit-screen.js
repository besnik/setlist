// The Edit setlist screen (product spec setlists.md: Edit setlist; Saved on the
// device — Save fails; UX "Edit setlist screen"): loads one setlist and the songs and
// changes the setlist. Every change is saved at once, so leaving never asks and the
// screen has no leave guard:
// - Move up, Move down and Remove (row buttons) save the new order; the list is drawn
//   again in place, so the page keeps its scroll position, and the focus goes where
//   the spec says (the moved song's button, the next row's Remove, or the back button). Taps that
//   come while a change is saved wait for it and then apply to the saved order.
// - Rename (the pencil at the heading) opens the name question with the name; Save checks it and saves before the
//   question closes (ui/dialogs.js, `check`), as Create on the Setlists screen does.
// - Delete setlist asks first; Delete removes it and shows the Setlists screen.
// A failed change shows the setlist as stored (the list is not changed) and the
// failure message at the top until the next change. A setlist that is gone when a
// change is made (deleted in another tab) is not saved again; the Setlists screen shows.
// The back button and Escape show the setlist: back in the history when the screen was opened
// from it, else in place of this address. The browser's Back needs no code. Leaving
// for the Setlists screen (deleted, gone) goes back to the setlist's entry too when it
// was opened from it: that entry then loads nothing and becomes the Setlists screen
// (router.js, `missing`), so the deleted setlist's address is not shown again.

import { STORAGE_FAILURES } from '../../data/database.js';
import { deleteSetlist, getSetlist, renameSetlist, setSetlistSongs } from '../../data/setlist-repository.js';
import { listSongs } from '../../data/song-repository.js';
import { cleanSetlistName, moveSong, removeSong, setlistNameErrors, setlistSongs } from '../../domain/setlists.js';
import { closeDialogs, openDialog } from '../dialogs.js';
import { delegate, onKeys } from '../events.js';
import { render } from '../html.js';
import { log } from '../log.js';
import { SETLISTS_HASH, setlistHash } from '../routes.js';
import { nameDialogIds, nameFailure, nameMessage } from '../components/name-dialog.js';
import {
  DELETE_SETLIST_DIALOG_ID, RENAME_DIALOG_ID, deleteQuestion, editFailure, editHeaderLine, editSongList, setlistEditView,
} from '../views/setlist-edit-view.js';

/** @typedef {import('../../domain/setlists.js').Setlist} Setlist */
/** @typedef {import('../../domain/songs.js').Song} Song */

/** @returns {import('../router.js').Screen} */
export function createSetlistEditScreen() {
  return {
    missing: SETLISTS_HASH,

    // null for an unknown id: the router shows the Setlists screen
    async load({ id }) {
      const [setlist, { songs }] = await Promise.all([getSetlist(id), listSongs()]);
      return setlist && { setlist, songs: setlistSongs(setlist, songs) };
    },

    show(root, /** @type {{ setlist: Setlist, songs: Song[] }} */ data, navigation) {
      let { setlist, songs } = data; // as stored; songs: the setlist's songs that exist, in its order
      let shown = true;
      /** @type {Promise<unknown>} */
      let queue = Promise.resolve(); // the change being saved; the next one waits for it

      render(root, setlistEditView({ setlist, songs, failed: false }));
      window.scrollTo(0, 0);

      const fromSetlist = navigation.from === 'setlist';
      const close = fromSetlist ? navigation.back : () => navigation.replace(setlistHash(setlist.id));
      const toSetlists = fromSetlist ? navigation.back : () => navigation.replace(SETLISTS_HASH);
      const part = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

      // Runs the change after the one being saved. A bug in one is logged and does not
      // stop the changes after it; the result is then undefined.
      const enqueue = (task) => {
        queue = queue.then(() => (shown ? task() : undefined)).catch((error) => log.error('Setlist change failed', error));
        return queue;
      };

      // The message at the top: shown after a failed change, gone after a saved one.
      const showFailure = (failed) => {
        render(part('edit-failure'), editFailure(failed));
        if (failed) window.scrollTo(0, 0); // the message is seen; the focus stays where it is
      };

      // The setlist as saved now: the line below the heading, the list and, after a
      // rename, the delete question's title (only a rename changes it, and the question
      // is then closed: an open dialog rendered again would never settle); the list
      // keeps the page's scroll position.
      const showSaved = (/** @type {Setlist} */ saved) => {
        const renamed = saved.name !== setlist.name;
        setlist = saved;
        songs = setlistSongs(saved, songs);
        const scroll = window.scrollY;
        showFailure(false);
        render(part('edit-header-line'), editHeaderLine(setlist, songs));
        render(part('edit-song-list'), editSongList(songs));
        if (renamed && !(/** @type {HTMLDialogElement} */ (part(DELETE_SETLIST_DIALOG_ID)).open)) {
          render(part('delete-setlist-question'), deleteQuestion(setlist));
        }
        window.scrollTo(0, scroll);
      };

      // Saves the setlist's songs as `edit` orders them; then `focus` gets the keyboard focus.
      const changeSongs = (/** @type {(ids: string[]) => string[]} */ edit, /** @type {() => HTMLElement | undefined} */ focus) =>
        enqueue(async () => {
          let saved;
          try {
            saved = await setSetlistSongs(setlist.id, edit(songs.map((song) => song.id)));
          } catch (error) {
            if (!STORAGE_FAILURES.has(error?.name)) throw error;
            if (shown) showFailure(true);
            return;
          }
          if (!shown) return;
          if (saved === null) {
            toSetlists();
            return;
          }
          showSaved(saved);
          focus()?.focus({ preventScroll: true });
        });

      // The row button of a song, found by its data-song (any id is safe this way).
      const rowButton = (action, songId) =>
        [...root.querySelectorAll(`[data-action="${action}"]`)].find((button) => /** @type {HTMLElement} */ (button).dataset.song === songId);
      const backButton = () => /** @type {HTMLElement} */ (root.querySelector('[data-action="back"]'));

      // After a move the same button keeps the focus; at the top or bottom, where it is
      // disabled, the other move button of the song takes it.
      const move = (/** @type {-1 | 1} */ step) => (_event, button) => {
        const songId = button.dataset.song;
        const [same, other] = step < 0 ? ['move-up', 'move-down'] : ['move-down', 'move-up'];
        changeSongs(
          (ids) => moveSong(ids, ids.indexOf(songId), step),
          () => {
            const kept = /** @type {HTMLButtonElement | undefined} */ (rowButton(same, songId));
            return kept && !kept.disabled ? kept : rowButton(other, songId);
          },
        );
      };

      // After a remove the next row's Remove takes the focus, or the back button when there is none
      // (also when the song was already gone, so the focus never falls to the page).
      const remove = (_event, button) => {
        const songId = button.dataset.song;
        let index = -1; // the song's place when the change is saved (earlier taps may have moved it)
        changeSongs(
          (ids) => {
            index = ids.indexOf(songId);
            return removeSong(ids, songId);
          },
          () => (index >= 0 && songs[index] ? rowButton('remove', songs[index].id) : backButton()),
        );
      };

      // Rename: the question checks the typed name and saves it before it closes; an
      // invalid name or a failed save keeps it open with the message inside it.
      const ids = nameDialogIds(RENAME_DIALOG_ID);
      const field = /** @type {HTMLInputElement} */ (document.getElementById(ids.field));
      const showProblem = (/** @type {string | null} */ message, failed) => {
        field.setAttribute('aria-invalid', message ? 'true' : 'false');
        render(part(ids.message), nameMessage(message));
        render(part(ids.failure), nameFailure(failed));
      };
      let gone = false; // the setlist was not there when the name was saved

      const saveName = async () => {
        const name = cleanSetlistName(field.value);
        const [error = null] = setlistNameErrors(name);
        showProblem(error, false);
        if (error) {
          field.focus();
          return false;
        }
        try {
          const saved = await renameSetlist(setlist.id, name);
          if (saved === null) gone = true;
          else if (shown) showSaved(saved);
          return true;
        } catch (failure) {
          if (!STORAGE_FAILURES.has(failure?.name)) throw failure;
          showProblem(null, true);
          return false;
        }
      };

      const rename = async (_event, button) => {
        field.value = setlist.name;
        gone = false;
        showProblem(null, false);
        await openDialog(/** @type {HTMLDialogElement} */ (part(RENAME_DIALOG_ID)), button, { check: () => enqueue(saveName) });
        if (gone && shown) toSetlists();
      };

      // Delete setlist: asks first; Delete removes it and shows the Setlists screen.
      const removeSetlist = async (_event, button) => {
        const choice = await openDialog(/** @type {HTMLDialogElement} */ (part(DELETE_SETLIST_DIALOG_ID)), button);
        if (choice !== 'delete' || !shown) return;
        enqueue(async () => {
          try {
            await deleteSetlist(setlist.id);
          } catch (error) {
            if (!STORAGE_FAILURES.has(error?.name)) throw error;
            if (shown) showFailure(true);
            return;
          }
          if (shown) toSetlists();
        });
      };

      const stops = [
        delegate(root, 'click', {
          back: close,
          'move-up': move(-1),
          'move-down': move(1),
          remove,
          rename,
          'delete-setlist': removeSetlist,
        }),
        onKeys(document, { Escape: close }),
      ];
      return () => {
        shown = false;
        closeDialogs(root);
        stops.forEach((stop) => stop());
      };
    },
  };
}
