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
// Unsaved changes (Simpler leave): the form has them while a field differs from what it
// showed when it opened. Cancel and Escape then ask first ("Discard changes?"). Any
// other way out (Back, the Android back gesture, a typed address, a link) leaves at once
// and keeps the fields as the draft (ui/song-draft.js), when the router hides the
// screen. The same form opened again shows its draft and asks "Unsaved changes":
// Continue editing keeps it, Discard shows the form as without it. Save, Discard,
// Delete and a form left without changes drop the draft. Reloading or closing the tab
// with unsaved changes gets the browser's own question (beforeunload).
// The add form begins with the start block and fills itself from a pasted ChordPro
// text (M11, ui/song-start.js); a Source filled that way sets the date of import.
// Opened by Import file with a song text (M202, handed over by ui/song-draft.js), the
// add form shows that text, filled from as by a paste, in place of its draft (which
// goes); the text and the filled fields are unsaved changes.
// The Tags field (M203, ui/tag-entry.js) keeps the song's tags in the form and suggests
// the other songs' tags. A tag typed but not added yet counts as a change and goes into
// a draft when Add would take it; Save adds it first (nothing typed is lost), and a tag
// over a limit stops Save with its message, the text kept in the input.

import { STORAGE_FAILURES } from '../../data/database.js';
import { addSong, deleteSong, getSong, listSongs, updateSong } from '../../data/song-repository.js';
import { localDate } from '../../domain/export-file-names.js';
import { cleanFields, fieldsOf, sameFields, songFieldErrors } from '../../domain/song-fields.js';
import { DEFAULT_NOTATION } from '../../domain/songs.js';
import { closeDialogs, openDialog } from '../dialogs.js';
import { delegate, onKeys } from '../events.js';
import { render } from '../html.js';
import { songHash } from '../routes.js';
import { NEW_FORM, draftOf, dropDraft, keepDraft, takeHandedText } from '../song-draft.js';
import { startSongStart } from '../song-start.js';
import { startTagEntry } from '../tag-entry.js';
import { DELETE_DIALOG_ID, DISCARD_DIALOG_ID, DRAFT_DIALOG_ID, FIELD_IDS, songFormView } from '../views/song-form-view.js';

/** @typedef {import('../../domain/song-fields.js').SongFields} SongFields */

/**
 * What the add form shows when it opens (the default notation, domain/songs.js).
 * @type {Readonly<SongFields>}
 */
const NEW_SONG = Object.freeze({ title: '', artist: '', key: '', tags: [], format: 'plain', notation: DEFAULT_NOTATION, text: '', source: '', video: '' });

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
    // The song to edit, or none for a new song; null for an unknown id: the router shows
    // the list. The other songs give the Tags field its suggestions and spellings.
    async load(route) {
      const others = async (id) => (await listSongs()).songs.filter((other) => other.id !== id);
      if (route.screen !== 'edit-song') return { song: null, songs: await others(null) };
      const song = await getSong(route.id);
      return song && { song, songs: await others(song.id) };
    },

    show(root, { song, songs }, navigation) {
      const opened = song ? fieldsOf(song) : NEW_SONG;
      const form = song ? song.id : NEW_FORM;
      // A song text from Import file replaces the add form's draft.
      const fromFile = song ? null : takeHandedText();
      if (fromFile !== null) dropDraft(form);
      const draft = fromFile === null ? draftOf(form, opened) : null;
      /** @type {import('../views/song-form-view.js').SongFormState} */
      let state = { heading: song ? 'Edit song' : 'New song', song, fields: draft ?? opened, errors: [], failure: null };
      const tags = startTagEntry(root, state.fields.tags, songs);
      // The form's values now.
      const read = () => readFields(root, tags.read());
      let saving = false; // a second tap on Save (or Delete) while busy does not write twice
      let shown = true;
      // The start block of the add form (none in the edit form); started again when the
      // form drops its draft.
      const startOf = (fields) => (song ? null : startSongStart(root, read, fields.text));
      let start = startOf(state.fields);

      const draw = () => {
        closeDialogs(root); // an open dialog removed by render would never settle
        render(root, songFormView({ ...state, start: start && start.view(), tags: tags.view() }));
      };

      const leave = unsavedChanges(read, form, opened, () => shown);
      const cancel = () => leave.cancel(navigation.close);

      // The form opened with its draft: Continue editing (also Escape, a tap outside and
      // Back, which then leaves the form) keeps it; Discard shows the form as it opens
      // without the draft.
      async function askAboutDraft() {
        const choice = await openDialog(/** @type {HTMLDialogElement} */ (document.getElementById(DRAFT_DIALOG_ID)));
        if (choice !== 'discard' || !shown) return;
        dropDraft(form);
        state = { ...state, fields: opened };
        tags.reset(opened.tags);
        start?.stop();
        start = startOf(opened);
        draw();
      }

      // Opened from this song's Song view or play mode (the only ways to the edit form
      // but a typed address): going back keeps the history as it was before Edit.
      const goesBack = song !== null && BACK_TO.has(navigation.from);
      // Shows the saved song.
      const showSaved = (id) => (goesBack ? navigation.back() : navigation.replace(songHash(id)));

      // Saves or deletes the song (one at a time): `work` writes it and returns where the
      // form goes next. Left during the write (e.g. Cancel), the write still happens, as
      // it was tapped, and the draft goes (what it kept is written now); only the screen
      // no longer changes. A failed write keeps the form with the failure message.
      async function write(/** @type {'save' | 'delete'} */ failure, /** @type {() => Promise<() => void>} */ work) {
        saving = true;
        try {
          const next = await work();
          leave.finish();
          if (shown) next();
        } catch (error) {
          if (!STORAGE_FAILURES.has(error?.name)) throw error;
          if (shown) showFailure(failure);
        } finally {
          saving = false;
        }
      }

      async function save() {
        if (saving) return;
        // A tag left typed in the Tags input is added first; over a limit it stays typed.
        const typed = { ...read(), tags: tags.typedTags() };
        const fields = cleanFields(typed);
        const errors = songFieldErrors(fields);
        tags.settle(errors.find((error) => error.field === 'tags')?.message ?? '');
        // The form keeps showing what was typed; the failure message goes until this Save fails.
        state = { ...state, fields: read(), errors, failure: null };
        if (errors.length > 0) {
          draw();
          focusField(root, errors[0].field);
          return;
        }
        await write('save', async () => {
          const id = !song ? (await addSong(fields, importedAt(start, fields))).id
            : sameFields(fields, opened) ? song.id
            : (await updateSong(song.id, fields)).id;
          return () => showSaved(id);
        });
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
        await write('delete', async () => {
          await deleteSong(song.id);
          return () => (goesBack ? navigation.back() : navigation.home());
        });
      }

      // Draws the form again with what is typed and the failure message at its top,
      // and gives the focus back to the redrawn button that was pressed (Save or Delete song).
      /** @param {'save' | 'delete'} failure */
      function showFailure(failure) {
        state = { ...state, fields: read(), failure };
        draw();
        window.scrollTo(0, 0);
        /** @type {HTMLElement} */ (root.querySelector(`[data-action="${failure}"]`)).focus({ preventScroll: true });
      }

      draw();
      if (fromFile !== null) start?.fromFile(fromFile);
      window.scrollTo(0, 0);
      if (draft) askAboutDraft();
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
      // Another screen takes over (the form is still on the page): the draft is kept or
      // dropped (unsavedChanges), and an open dialog closes with its safe choice.
      return () => {
        leave.stop();
        shown = false;
        closeDialogs(root);
        start?.stop();
        tags.stop();
        stop();
        stopKeys();
      };
    },
  };
}

/**
 * The unsaved changes of a form: it has them while a field differs from what it
 * opened with (as typed, before cleaning). Asks before the tab is reloaded or
 * closed with them (the browser's own question) until stop.
 * @param {() => SongFields} read the form's values now
 * @param {string} form the draft's form (song-draft.js)
 * @param {SongFields} opened what the form opened with
 * @param {() => boolean} shown whether the screen is still shown
 * @returns {{ cancel: (close: () => void) => Promise<void>, finish: () => void, stop: () => void }}
 */
function unsavedChanges(read, form, opened, shown) {
  let done = false; // left by Save, Discard or Delete: no draft is kept
  const unsaved = () => !sameFields(read(), opened);
  const onBeforeUnload = (event) => {
    if (!unsaved()) return;
    event.preventDefault(); // the browser asks "Leave site?"
    event.returnValue = ''; // the same for browsers that only read this
  };
  window.addEventListener('beforeunload', onBeforeUnload);

  // Leaves by the form's own choice: the draft goes.
  const finish = () => {
    done = true;
    dropDraft(form);
  };
  return {
    finish,
    // Cancel and Escape: ask first when there are unsaved changes (Keep editing, also
    // Escape and a tap outside, is the safe choice; Back leaves and keeps the draft),
    // then close (routes.js closeTo: back, or opened by its address the song or the
    // Songs screen).
    async cancel(close) {
      if (unsaved()) {
        const choice = await openDialog(/** @type {HTMLDialogElement} */ (document.getElementById(DISCARD_DIALOG_ID)));
        if (choice !== 'discard' || !shown()) return;
      }
      finish();
      close();
    },
    // The form is hidden: left any other way than Save, Discard or Delete, the fields
    // are kept as the draft, or its draft goes when nothing is unsaved.
    stop() {
      if (!done) {
        if (unsaved()) keepDraft(form, opened, read());
        else dropDraft(form);
      }
      window.removeEventListener('beforeunload', onBeforeUnload);
    },
  };
}

/**
 * The date of import of a new song: a Source filled from the pasted text's header
 * (and not changed by hand since) sets the day of saving; a source typed by hand sets none.
 * @param {import('../song-start.js').SongStart | null} start the add form's start block
 * @param {SongFields} fields the cleaned fields
 * @returns {{ importedAt?: string }}
 */
function importedAt(start, fields) {
  return start?.sourceFromAutofill() && fields.source !== '' ? { importedAt: localDate(new Date()) } : {};
}

/**
 * The fields as the form shows them now (text area values have `\n` line breaks).
 * @param {ParentNode} root
 * @param {readonly string[]} tags the song's tags in the form (ui/tag-entry.js)
 * @returns {SongFields}
 */
function readFields(root, tags) {
  const value = (field) => /** @type {HTMLInputElement} */ (root.querySelector(`#${FIELD_IDS[field]}`)).value;
  const choice = (name) => /** @type {HTMLInputElement | null} */ (root.querySelector(`input[name="${name}"]:checked`))?.value ?? '';
  return {
    title: value('title'),
    artist: value('artist'),
    key: value('key'),
    tags: [...tags],
    format: /** @type {SongFields['format']} */ (choice('format')),
    notation: /** @type {SongFields['notation']} */ (choice('notation')),
    text: value('text'),
    source: value('source'),
    video: value('video'),
  };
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
