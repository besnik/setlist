// The song form screen (product spec songs.md, "Manage songs (M5)": Add, Edit, Song
// form, Help next to a field, Save fails): one screen for the form of a new song at
// `#/new` and the edit form of a song at `#/song/<id>/edit`. Save cleans the one-line
// fields, checks every field (domain/song-fields.js) and saves the song:
// - a new song: its Song view takes the form's place in the history
//   (navigation.replace), so Back and × there lead to where the form was opened from;
// - an edited song: back to its Song view or play mode when the form was opened from
//   it, so the form is not left in the history; else its Song view takes the form's
//   place. Saved only when a field changed after cleaning, so the edited time stays otherwise.
// Cancel goes back without saving. Delete song (edit form) asks first; Delete then
// removes the song: from the song's Song view by going back to its entry, which becomes
// the Songs screen as the song is unknown (so Back then leads to where the Song view was
// opened from, e.g. a setlist); from play mode by going back to its entry, where play
// mode moves on to the song next to the deleted one (screens/play-screen.js); else the
// Songs screen takes the form's place.
// A failed save or delete keeps everything typed on screen and shows the failure
// message. The "?" buttons open their help dialogs.
// Unsaved changes: the form has them while a field differs from what it showed when
// it opened. Leaving then asks first ("Discard changes?"): Cancel and Escape here,
// Back, a typed address and the like through the router's leave guard (ui/router.js).
// The add form begins with the start block and fills itself from a pasted ChordPro
// text (M11, ui/song-start.js); a Source filled that way sets the date of import.

import { STORAGE_FAILURES } from '../../data/database.js';
import { addSong, deleteSong, getSong, updateSong } from '../../data/song-repository.js';
import { localDate } from '../../domain/export-file-names.js';
import { cleanLine, songFieldErrors } from '../../domain/song-fields.js';
import { closeDialogs, openDialog } from '../dialogs.js';
import { delegate, onKeys } from '../events.js';
import { render } from '../html.js';
import { songHash } from '../routes.js';
import { startSongStart } from '../song-start.js';
import { DELETE_DIALOG_ID, DISCARD_DIALOG_ID, FIELD_IDS, songFormView } from '../views/song-form-view.js';

/** @typedef {import('../../domain/song-fields.js').SongFields} SongFields */

/**
 * What the add form shows when it opens (the notation `german`: most of the app's
 * users are Slovak and Czech musicians).
 * @type {Readonly<SongFields>}
 */
const NEW_SONG = Object.freeze({ title: '', artist: '', key: '', format: 'plain', notation: 'german', text: '', source: '', video: '' });

/**
 * The screens an edit form goes back to after Save and Delete (the screens with an
 * Edit button for the shown song).
 * @type {ReadonlySet<import('../routes.js').Route['screen'] | null>}
 */
const BACK_TO = new Set(['song', 'play-setlist']);

/**
 * The screen of both routes, 'new-song' and 'edit-song'.
 * @returns {import('../router.js').Screen}
 */
export function createSongFormScreen() {
  return {
    // The song to edit, or none for a new song; null for an unknown id: the router shows the list
    async load(route) {
      if (route.screen !== 'edit-song') return { song: null };
      const song = await getSong(route.id);
      return song && { song };
    },

    show(root, { song }, navigation) {
      const opened = song ? fieldsOf(song) : NEW_SONG;
      /** @type {import('../views/song-form-view.js').SongFormState} */
      let state = { heading: song ? 'Edit song' : 'New song', song, fields: opened, errors: [], failure: null };
      let saving = false; // a second tap on Save (or Delete) while busy does not write twice
      let shown = true;
      // The start block of the add form (none in the edit form).
      const start = song ? null : startSongStart(root, () => readFields(root));

      const draw = () => {
        closeDialogs(root); // an open dialog removed by render would never settle
        render(root, songFormView({ ...state, start: start && start.view() }));
      };

      // Opened by its address (no screen of the app before it), there may be nothing
      // to go back to, so Cancel shows the Songs screen (or the song) in its place.
      const close = navigation.from !== null ? navigation.back
        : song ? () => navigation.replace(songHash(song.id)) : navigation.home;
      // Cancel and Escape: ask first when there are unsaved changes.
      const cancel = () => navigation.leave(close);

      navigation.guard({
        // A field differs from what the form opened with (as typed, before cleaning).
        unsaved: () => !sameFields(readFields(root), opened),
        // Keep editing (also Escape, a tap outside, Back) is the safe choice.
        ask: async () => (await openDialog(/** @type {HTMLDialogElement} */ (document.getElementById(DISCARD_DIALOG_ID)))) === 'discard',
      });

      // Opened from this song's Song view or play mode (the only ways to the edit form
      // but a typed address): going back keeps the history as it was before Edit.
      const goesBack = song !== null && BACK_TO.has(navigation.from);
      // Shows the saved song.
      const showSaved = (id) => (goesBack ? navigation.back() : navigation.replace(songHash(id)));

      async function save() {
        if (saving) return;
        const typed = readFields(root);
        const fields = cleanFields(typed);
        const errors = songFieldErrors(fields);
        // The form keeps showing what was typed; the failure message goes until this Save fails.
        state = { ...state, fields: typed, errors, failure: null };
        if (errors.length > 0) {
          draw();
          focusField(root, errors[0].field);
          return;
        }
        saving = true;
        try {
          // Left during the save (e.g. Cancel): the song is still saved, as Save was
          // tapped; only the screen no longer changes.
          const id = !song ? (await addSong(fields, importedAt(fields))).id
            : sameFields(fields, opened) ? song.id
            : (await updateSong(song.id, fields)).id;
          if (shown) showSaved(id);
        } catch (error) {
          if (!STORAGE_FAILURES.has(error?.name)) throw error;
          if (shown) showFailure('save');
        } finally {
          saving = false;
        }
      }

      // A Source filled from the pasted text's header (and not changed by hand since)
      // sets the date of import: the day of saving; a source typed by hand sets none.
      function importedAt(fields) {
        return start?.sourceFromAutofill() && fields.source !== '' ? { importedAt: localDate(new Date()) } : {};
      }

      // Asks first; Delete removes the song. Opened from the song's Song view, the form
      // goes back to its entry, which then loads nothing and becomes the Songs screen
      // (router.js), so Back leads to where the Song view was opened from (e.g. a
      // setlist). Opened from play mode, going back to its entry shows the next song (or
      // the one before, or the Setlist screen). Otherwise the Songs screen takes the
      // form's place, and Back reaches the song's other entries, which show the Songs screen too.
      async function remove(_event, button) {
        if (saving) return;
        const choice = await openDialog(/** @type {HTMLDialogElement} */ (document.getElementById(DELETE_DIALOG_ID)), button);
        if (choice !== 'delete' || !shown) return;
        saving = true;
        try {
          await deleteSong(song.id);
          if (shown) (goesBack ? navigation.back() : navigation.home());
        } catch (error) {
          if (!STORAGE_FAILURES.has(error?.name)) throw error;
          if (shown) showFailure('delete');
        } finally {
          saving = false;
        }
      }

      // Draws the form again with what is typed and the failure message at its top,
      // and gives the focus back to the redrawn button that was pressed (Save or Delete song).
      /** @param {'save' | 'delete'} failure */
      function showFailure(failure) {
        state = { ...state, fields: readFields(root), failure };
        draw();
        window.scrollTo(0, 0);
        /** @type {HTMLElement} */ (root.querySelector(`[data-action="${failure}"]`)).focus({ preventScroll: true });
      }

      draw();
      window.scrollTo(0, 0);
      const stopKeys = onKeys(document, {
        // Without preventDefault, the browser closes the question this press opens.
        Escape: (event) => {
          event.preventDefault();
          cancel();
        },
      });
      const stop = delegate(root, 'click', {
        cancel,
        save,
        delete: remove,
        'open-help': (_event, button) => openDialog(document.getElementById(button.getAttribute('aria-controls')), button),
      });
      return () => {
        shown = false;
        closeDialogs(root);
        start?.stop();
        stop();
        stopKeys();
      };
    },
  };
}

/**
 * The fields of a stored song as the form shows them: no source or video is an empty field,
 * and the text has the `\n` line breaks of a text area, so an unchanged form compares equal.
 * @param {import('../../domain/songs.js').Song} song
 * @returns {SongFields}
 */
function fieldsOf({ title, artist, key, format, notation, text, source = '', video = '' }) {
  return { title, artist, key, format, notation, text: text.replace(/\r\n?/g, '\n'), source, video };
}

/**
 * Whether the cleaned fields are those the form opened with (nothing to save).
 * @param {SongFields} fields
 * @param {SongFields} opened
 */
function sameFields(fields, opened) {
  return Object.keys(opened).every((field) => fields[field] === opened[field]);
}

/**
 * The fields as the form shows them now (text area values have `\n` line breaks).
 * @param {ParentNode} root
 * @returns {SongFields}
 */
function readFields(root) {
  const value = (field) => /** @type {HTMLInputElement} */ (root.querySelector(`#${FIELD_IDS[field]}`)).value;
  const choice = (name) => /** @type {HTMLInputElement | null} */ (root.querySelector(`input[name="${name}"]:checked`))?.value ?? '';
  return {
    title: value('title'),
    artist: value('artist'),
    key: value('key'),
    format: /** @type {SongFields['format']} */ (choice('format')),
    notation: /** @type {SongFields['notation']} */ (choice('notation')),
    text: value('text'),
    source: value('source'),
    video: value('video'),
  };
}

/**
 * The fields as they are saved: the one-line fields cleaned, the text as written.
 * @param {SongFields} fields
 * @returns {SongFields}
 */
function cleanFields(fields) {
  const { title, artist, key, source, video } = fields;
  return { ...fields, title: cleanLine(title), artist: cleanLine(artist), key: cleanLine(key), source: cleanLine(source), video: cleanLine(video) };
}

/**
 * Puts the focus on a field that has a problem, scrolled to the middle of the
 * screen, so the sticky bar does not cover it.
 * @param {ParentNode} root
 * @param {keyof SongFields} field
 */
function focusField(root, field) {
  const element = field === 'format' || field === 'notation'
    ? root.querySelector(`input[name="${field}"]:checked`) ?? root.querySelector(`input[name="${field}"]`)
    : root.querySelector(`#${FIELD_IDS[field]}`);
  if (!(element instanceof HTMLElement)) return;
  element.focus({ preventScroll: true });
  element.scrollIntoView({ block: 'center' });
}
