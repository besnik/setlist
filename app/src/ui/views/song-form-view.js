// The song form (product spec songs.md, "Manage songs (M5)": Song form, Help next to
// a field, Save fails; UX "Song form screen"): a sticky bar with Cancel, the heading
// and Save, the failure message after a failed save, then the fields in the order of
// the spec, each with its message when Save found a problem. Format and notation are
// radio choices with a help button next to their label. The edit form ends with the
// id line (short id and dates; Edit) and the Delete song button with its question
// (Delete). The add form begins with the start block (M11, ui/components/start-block.js).
// The Tags field after Key (M203) is components/tag-field.js; Private note (T-232) follows Text.
// The Discard question (Cancel, Escape with unsaved changes) and the question about a
// draft (the form opened with its draft, ui/song-draft.js) are in every form.
// A pure view: state in, HTML out; the screen
// (ui/screens/song-form-screen.js) reads the fields, saves and deletes.
//
// Typing and pasting are never cut off (no maxlength): a too long field is reported
// on Save, so no text is lost silently.

import { html } from '../html.js';
import { dialog } from '../components/dialog.js';
import { failureMessage } from '../components/failure-message.js';
import { helpButton } from '../components/help-button.js';
import { startBlock } from '../components/start-block.js';
import { TAG_FIELD_IDS, tagField } from '../components/tag-field.js';
import { t, tParts } from '../texts.js';
import { shortDate } from '../wording/day-time.js';
import { fieldErrorText } from '../wording/field-errors.js';

/**
 * @typedef {object} SongFormState
 * @property {string} heading 'New song' or 'Edit song'
 * @property {import('../../domain/songs.js').Song | null} song the stored song being edited; null in the add form
 * @property {import('../../domain/song-fields.js').SongFields} fields the values shown, as typed
 * @property {import('../../domain/song-fields.js').FieldError[]} errors the problems the last Save found
 * @property {'save' | 'delete' | null} failure what the storage could not do last (Save
 *   or Delete); null when nothing failed
 * @property {{ status: string, undo: boolean, filled: readonly string[] } | null} [start] the
 *   start block's status, whether it offers Undo paste and the fields filled from the
 *   pasted text, marked "from text" (the add form); null or left out: no start block
 * @property {import('../components/tag-field.js').TagFieldState | null} [tags] the Tags
 *   field as its controller holds it (ui/tag-entry.js); null or left out: the fields' tags,
 *   an empty input and no suggestions
 */

/** The id of the delete question's dialog, so the screen can open it. */
export const DELETE_DIALOG_ID = 'delete-song-dialog';

/** The id of the Discard question's dialog (unsaved changes), so the screen can open it. */
export const DISCARD_DIALOG_ID = 'discard-changes-dialog';

/** The id of the question about a draft (the form opened with its draft), so the screen can open it. */
export const DRAFT_DIALOG_ID = 'draft-dialog';

const FAILURES = Object.freeze({
  save: () => t('songForm.saveFailed'),
  delete: () => t('songForm.deleteFailed'),
});

/** The ids of the fields' elements, so the screen can read them and focus one. */
export const FIELD_IDS = Object.freeze({
  title: 'song-title',
  artist: 'song-artist',
  key: 'song-key',
  tags: TAG_FIELD_IDS.input,
  format: 'song-format',
  notation: 'song-notation',
  text: 'song-text',
  privateNote: 'song-private-note',
  source: 'song-source',
  video: 'song-video',
});

const FORMATS = [
  { value: 'plain', label: () => t('format.plain') },
  { value: 'chordpro', label: () => 'ChordPro' },
];

const NOTATION_CHOICES = [
  { value: 'international', label: () => t('notation.international.choice') },
  { value: 'german', label: () => t('notation.german.choice') },
  { value: 'unknown', label: () => t('notation.unknown.choice') },
];

const strong = (text) => html`<strong>${text}</strong>`;

const formatHelp = () => html`
  <p>${tParts('help.format.plain', { name: strong(t('format.plain')) })}</p>
  <pre class="help-example">${t('help.format.plain.example')}</pre>
  <p>${tParts('help.format.chordpro', { name: strong('ChordPro') })}</p>
  <pre class="help-example">${t('help.format.chordpro.example')}</pre>
  <p>${tParts('help.format.directives', { sov: html`<code>{sov}</code>`, eov: html`<code>{eov}</code>`, soc: html`<code>{soc}</code>`, eoc: html`<code>{eoc}</code>`, comment: html`<code>{c: Capo 2}</code>` })}</p>
`;

const notationHelp = () => html`
  <p>${t('help.notation.intro')}</p>
  <p>${tParts('help.notation.international', { name: strong(t('notation.international')), b: html`<code>B</code>`, bb: html`<code>Bb</code>` })}</p>
  <p>${tParts('help.notation.german', { name: strong(t('notation.german')), h: html`<code>H</code>`, b: html`<code>B</code>` })}</p>
  <p>${tParts('help.notation.unknown', { name: strong(t('notation.unknown')) })}</p>
  <p>${tParts('help.notation.why', { b: html`<code>B</code>` })}</p>
`;

/** @param {SongFormState} state */
export function songFormView({ heading, song, fields, errors, failure, start = null, tags = null }) {
  const errorOf = (field) => errors.find((error) => error.field === field);
  const messageOf = (field) => fieldErrorText(errorOf(field));
  // The add form marks the fields filled from a pasted text; the edit form has no marks.
  const markOf = (field) => (start ? start.filled.includes(field) : null);
  return html`
    <div class="form-bar">
      <button class="pill-button pill-button--plain" type="button" data-action="cancel">${t('common.cancel')}</button>
      <button class="pill-button pill-button--accent" type="button" data-action="save">${t('common.save')}</button>
      <h1 class="form-bar__heading">${heading}</h1>
    </div>
    ${failure && failureMessage(FAILURES[failure](), 'song-form__failure')}
    <div class="song-form">
      ${start && startBlock({ text: fields.text, ...start })}
      ${lineField({ field: 'title', label: t('songForm.title'), value: fields.title, message: messageOf('title'), mark: markOf('title') })}
      ${lineField({ field: 'artist', label: t('songForm.artist'), value: fields.artist, message: messageOf('artist'), mark: markOf('artist') })}
      ${lineField({ field: 'key', label: t('songForm.key'), value: fields.key, message: messageOf('key'), mark: markOf('key'), asWritten: true, placeholder: t('songForm.key.example') })}
      ${tagField({ ...(tags ?? { tags: fields.tags, text: '', suggestions: [] }), error: errorOf('tags') ?? tags?.error ?? null })}
      ${radioField({ field: 'format', label: t('songForm.format'), choices: FORMATS, value: fields.format, message: messageOf('format'), mark: markOf('format'), help: formatHelp() })}
      ${radioField({ field: 'notation', label: t('songForm.notation'), choices: NOTATION_CHOICES, value: fields.notation, message: messageOf('notation'), mark: markOf('notation'), help: notationHelp() })}
      ${textField({ value: fields.text, message: messageOf('text') })}
      ${noteField({ value: fields.privateNote, message: messageOf('privateNote') })}
      ${lineField({ field: 'source', label: t('songForm.source'), value: fields.source, message: messageOf('source'), mark: markOf('source'), asWritten: true, hint: t('songForm.source.hint') })}
      ${lineField({ field: 'video', label: t('songForm.video'), value: fields.video, message: messageOf('video'), asWritten: true, inputMode: 'url', hint: t('songForm.video.hint') })}
      ${song && html`<p class="song-form__id-line">${idLine(song)}</p>`}
      ${song && deleteSong(song)}
    </div>
    ${dialog({
      id: DISCARD_DIALOG_ID,
      title: t('songForm.discard.question'),
      buttons: [
        { label: t('songForm.discard.keep'), value: 'keep' },
        { label: t('songForm.discard'), value: 'discard', variant: 'danger' },
      ],
    })}
    ${draftQuestion(song)}
  `;
}

/**
 * The question shown when the form opens with its draft (Simpler leave): Continue
 * editing, the recommended and safe choice, is last, on the right; Discard shows the
 * form as it opens without the draft.
 * @param {import('../../domain/songs.js').Song | null} song
 */
function draftQuestion(song) {
  return dialog({
    id: DRAFT_DIALOG_ID,
    title: t('songForm.draft.title'),
    content: html`<p>${song ? t('songForm.draft.edited') : t('songForm.draft.new')}</p>`,
    buttons: [
      { label: t('songForm.discard'), value: 'discard' },
      { label: t('songForm.draft.continue'), value: 'continue', variant: 'accent' },
    ],
    safeLast: true,
  });
}

/**
 * The Delete song button at the very end of the edit form, far from Save, and its
 * question. The title is the stored song's (not what is typed), as it is that song
 * that goes; it wraps, never shortened. Cancel is the safe choice.
 * @param {import('../../domain/songs.js').Song} song
 */
function deleteSong(song) {
  return html`
    <button class="pill-button pill-button--danger-outline song-form__delete" type="button"
      data-action="delete" aria-haspopup="dialog" aria-controls="${DELETE_DIALOG_ID}">${t('songForm.delete')}</button>
    ${dialog({
      id: DELETE_DIALOG_ID,
      title: t('songForm.delete.question', { title: song.title }),
      content: html`<p>${t('songForm.delete.text')}</p>`,
      buttons: [
        { label: t('common.cancel'), value: 'cancel' },
        { label: t('common.delete'), value: 'delete', variant: 'danger' },
      ],
    })}
  `;
}

// A random id (crypto.randomUUID()); other ids (the sample songs) are shown whole.
const RANDOM_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The muted line at the end of the edit form, e.g. `ID 3f2a91 · added 28 Nov 2026 ·
 * edited 2 Dec 2026`: the first six characters of a random id, dates in the device's
 * time zone; "edited" is left out while the song was never edited after it was added.
 * @param {Pick<import('../../domain/songs.js').Song, 'id' | 'createdAt' | 'updatedAt'>} song
 * @returns {string}
 */
export function idLine({ id, createdAt, updatedAt }) {
  const line = { id: RANDOM_ID.test(id) ? id.slice(0, 6) : id, added: shortDate(createdAt) };
  return updatedAt === createdAt ? t('songForm.idLine', line) : t('songForm.idLineEdited', { ...line, edited: shortDate(updatedAt) });
}

/** A one-line text field with its label and, after a failed check, its message. */
// Text, key, source and video are typed as written: no autocorrect, capitals or
// spell-check (`Ami` stays `Ami`); title and artist keep the browser's defaults. The key
// shows a muted example while empty (a placeholder), the source and the video a muted
// hint below them that is always there: nothing appears or moves on focus. The video
// offers the keyboard for web addresses (inputmode="url"); a plain text input, not
// type="url", so the browser does not check or change what is typed.
function lineField({ field, label, value, message, mark = null, asWritten = false, inputMode = 'text', placeholder = '', hint = '' }) {
  const id = FIELD_IDS[field];
  const invalid = message ? 'true' : 'false';
  const describedBy = [mark && fromTextId(id), hint && `${id}-hint`, message && `${id}-message`].filter(Boolean).join(' ');
  // Two templates, because an attribute value cannot be left out (html.js): an empty
  // spellcheck="" would turn spell-checking on.
  const input = asWritten
    ? html`<input class="text-field" id="${id}" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="${inputMode}" placeholder="${placeholder}" value="${value}" aria-invalid="${invalid}" aria-describedby="${describedBy}">`
    : html`<input class="text-field" id="${id}" type="text" autocomplete="off" value="${value}" aria-invalid="${invalid}" aria-describedby="${describedBy}">`;
  return html`
    <div class="${fieldClass(mark, `song-form__field--${field}`)}">
      <label class="field-label" for="${id}">${label}</label>
      ${input}
      ${fromText(id, mark)}
      ${hint && html`<p class="song-form__hint" id="${id}-hint">${hint}</p>`}
      ${fieldMessage(id, message)}
    </div>
  `;
}

/**
 * The private note (T-232): a small text area in the body font. The line break after
 * <textarea> as in the song text below.
 */
function noteField({ value, message }) {
  const id = FIELD_IDS.privateNote;
  return html`
    <div class="song-form__field">
      <label class="field-label" for="${id}">${t('songForm.note')}</label>
      <textarea class="text-field song-form__note" id="${id}" rows="2" placeholder="${t('songForm.note.example')}"
        aria-invalid="${message ? 'true' : 'false'}" aria-describedby="${[`${id}-hint`, message && `${id}-message`].filter(Boolean).join(' ')}">
${value}</textarea>
      <p class="song-form__hint" id="${id}-hint">${t('songForm.note.hint')}</p>
      ${fieldMessage(id, message)}
    </div>
  `;
}

/**
 * The song text: monospaced and without wrapping, so a chord line stays above its
 * lyrics. The HTML parser drops one line break right after <textarea>, so one is
 * written there: a text that starts with an empty line keeps it.
 */
function textField({ value, message }) {
  const id = FIELD_IDS.text;
  return html`
    <div class="song-form__field song-form__field--text">
      <label class="field-label" for="${id}">${t('songForm.text')}</label>
      <textarea class="text-field song-form__text" id="${id}" rows="18" wrap="off"
        autocapitalize="off" autocorrect="off" spellcheck="false" aria-invalid="${message ? 'true' : 'false'}" aria-describedby="${message ? `${id}-message` : ''}">
${value}</textarea>
      ${fieldMessage(id, message)}
    </div>
  `;
}

/** Radio choices (one per row) under a label with its help button. */
function radioField({ field, label, choices, value, message, mark = null, help }) {
  const id = FIELD_IDS[field];
  const describedBy = [mark && fromTextId(id), message && `${id}-message`].filter(Boolean).join(' ');
  return html`
    <div class="${fieldClass(mark)}">
      <div class="song-form__label-row">
        <span class="field-label" id="${id}-label">${label}</span>
        ${helpButton({ id: `${id}-help`, title: label, content: help })}
      </div>
      <div class="song-form__choices" id="${id}" role="radiogroup" aria-labelledby="${id}-label"
        aria-describedby="${describedBy}">
        ${choices.map((choice) => html`
          <label class="radio-choice">
            <input type="radio" name="${field}" value="${choice.value}" ${choice.value === value && 'checked'}>
            <span>${choice.label()}</span>
          </label>
        `)}
      </div>
      ${fromText(id, mark)}
      ${fieldMessage(id, message)}
    </div>
  `;
}

/** The id of a field's "from text" mark. */
export function fromTextId(id) {
  return `${id}-from-text`;
}

/** The class of a field's wrapper; a field filled from the pasted text is marked. */
function fieldClass(mark, extra = '') {
  return ['song-form__field', extra, mark && 'song-form__field--filled'].filter(Boolean).join(' ');
}

/**
 * The "from text" mark below a field of the add form (M11): there for every field
 * autofill can fill, hidden while the field is not filled from the pasted text, so the
 * screen can show and hide it in place (ui/song-start.js). Nothing in the edit form.
 * @param {string} id
 * @param {boolean | null} mark
 */
function fromText(id, mark) {
  if (mark === null) return '';
  return html`<p class="song-form__from-text" id="${fromTextId(id)}" ${!mark && 'hidden'}>${t('songForm.fromText')}</p>`;
}

/** The message below a field, or nothing. */
function fieldMessage(id, message) {
  return message ? html`<p class="field-message" id="${id}-message">${message}</p>` : '';
}
