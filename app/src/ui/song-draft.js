// The draft of the song form (product spec songs.md, "Manage songs (M005)": Unsaved
// changes, Simpler leave): the fields of a form that was left with unsaved changes
// any other way than its own buttons (Back, the Android back gesture, a typed address,
// a link). At most one draft in the app, kept in memory only: a reload loses it.
//
// A draft belongs to one form — the edit form of one song (its id) or the add form —
// and remembers the fields that form opened with. It is given back only while the
// form still opens with the same fields: a song that was deleted, or changed since
// (e.g. by an import), drops its draft, so a draft never covers newer stored data.

import { sameFields } from '../domain/song-fields.js';

/** @typedef {import('../domain/song-fields.js').SongFields} SongFields */

/** The form a draft belongs to: a song's id (edit form) or NEW_FORM (add form). */
export const NEW_FORM = 'new';

/** @type {{ form: string, opened: SongFields, fields: SongFields } | null} */
let draft = null;

/**
 * Keeps the fields of a form as the draft, in place of any other draft.
 * @param {string} form the song's id or NEW_FORM
 * @param {SongFields} opened what the form showed when it opened (the stored song)
 * @param {SongFields} fields what the form shows now
 */
export function keepDraft(form, opened, fields) {
  draft = { form, opened, fields };
}

/**
 * The draft of this form, or null; a draft of this form made from other fields than
 * the form opens with now is dropped.
 * @param {string} form
 * @param {SongFields} opened what the form opens with now
 * @returns {SongFields | null}
 */
export function draftOf(form, opened) {
  if (draft === null || draft.form !== form) return null;
  if (!sameFields(draft.opened, opened)) {
    draft = null;
    return null;
  }
  return draft.fields;
}

/**
 * Drops the draft of this form (Save, Discard, Delete, a form left without changes);
 * a draft of another form stays.
 * @param {string} form
 */
export function dropDraft(form) {
  if (draft?.form === form) draft = null;
}
