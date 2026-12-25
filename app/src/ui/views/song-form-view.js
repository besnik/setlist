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
import { t } from '../texts.js';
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
  save: 'Could not save the song.',
  delete: 'Could not delete the song.',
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
  { value: 'plain', label: 'Chords over lyrics' },
  { value: 'chordpro', label: 'ChordPro' },
];

const NOTATION_CHOICES = [
  { value: 'international', label: 'International — B, Bb' },
  { value: 'german', label: 'German — H, B' },
  { value: 'unknown', label: 'Not sure — chords shown as written' },
];

const FORMAT_HELP = html`
  <p><strong>Chords over lyrics</strong> — a line of chords above each line of lyrics, as on most song websites:</p>
  <pre class="help-example">G           C        G
Amazing grace, how sweet</pre>
  <p><strong>ChordPro</strong> — chords in square brackets, right before the syllable they belong to. Chords stay on their syllables when a line wraps on a small screen:</p>
  <pre class="help-example">[G]Amazing [C]grace, how [G]sweet</pre>
  <p>In ChordPro, <code>{sov}</code> and <code>{eov}</code> mark a verse, <code>{soc}</code> and <code>{eoc}</code> the chorus, and <code>{c: Capo 2}</code> adds a comment.</p>
`;

const NOTATION_HELP = html`
  <p>Which letter means which chord in this song:</p>
  <p><strong>International</strong> — <code>B</code> is B, <code>Bb</code> is B flat. Used in English songbooks.</p>
  <p><strong>German</strong> — <code>H</code> is B, <code>B</code> is B flat. Used in Slovak, Czech and German songbooks.</p>
  <p><strong>Not sure</strong> — choose this when you do not know. Chords are always shown as written.</p>
  <p>The notation tells the app what <code>B</code> means when it transposes the song or shows its chords in the notation chosen in Settings.</p>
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
      <h1 class="form-bar__heading">${heading}</h1>
      <button class="pill-button pill-button--accent" type="button" data-action="save">Save</button>
    </div>
    ${failure && failureMessage(`${FAILURES[failure]} The device's storage is full or not available. Your text is still here — copy it somewhere safe.`, 'song-form__failure')}
    <div class="song-form">
      ${start && startBlock({ text: fields.text, ...start })}
      ${lineField({ field: 'title', label: 'Title', value: fields.title, message: messageOf('title'), mark: markOf('title') })}
      ${lineField({ field: 'artist', label: 'Artist', value: fields.artist, message: messageOf('artist'), mark: markOf('artist') })}
      ${lineField({ field: 'key', label: 'Key', value: fields.key, message: messageOf('key'), mark: markOf('key'), asWritten: true, placeholder: 'e.g. Am' })}
      ${tagField({ ...(tags ?? { tags: fields.tags, text: '', suggestions: [] }), error: errorOf('tags') ?? tags?.error ?? null })}
      ${radioField({ field: 'format', label: 'Format', choices: FORMATS, value: fields.format, message: messageOf('format'), mark: markOf('format'), help: FORMAT_HELP })}
      ${radioField({ field: 'notation', label: 'Notation', choices: NOTATION_CHOICES, value: fields.notation, message: messageOf('notation'), mark: markOf('notation'), help: NOTATION_HELP })}
      ${textField({ value: fields.text, message: messageOf('text') })}
      ${noteField({ value: fields.privateNote, message: messageOf('privateNote') })}
      ${lineField({ field: 'source', label: 'Source', value: fields.source, message: messageOf('source'), mark: markOf('source'), asWritten: true, hint: 'Optional, e.g. the name of a website' })}
      ${lineField({ field: 'video', label: 'Video', value: fields.video, message: messageOf('video'), asWritten: true, inputMode: 'url', hint: 'Optional, a YouTube link, e.g. https://youtu.be/…' })}
      ${song && html`<p class="song-form__id-line">${idLine(song)}</p>`}
      ${song && deleteSong(song)}
    </div>
    ${dialog({
      id: DISCARD_DIALOG_ID,
      title: 'Discard changes?',
      buttons: [
        { label: 'Keep editing', value: 'keep' },
        { label: 'Discard', value: 'discard', variant: 'danger' },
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
    title: 'Unsaved changes',
    content: html`<p>${song ? 'You left this song with changes that are not saved yet.' : 'You left a new song that is not saved yet.'}</p>`,
    buttons: [
      { label: 'Discard', value: 'discard' },
      { label: 'Continue editing', value: 'continue', variant: 'accent' },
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
      data-action="delete" aria-haspopup="dialog" aria-controls="${DELETE_DIALOG_ID}">Delete song</button>
    ${dialog({
      id: DELETE_DIALOG_ID,
      title: `Delete “${song.title}”?`,
      content: html`<p>This cannot be undone.</p>`,
      buttons: [
        { label: t('common.cancel'), value: 'cancel' },
        { label: 'Delete', value: 'delete', variant: 'danger' },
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
  const shortId = RANDOM_ID.test(id) ? id.slice(0, 6) : id;
  const parts = [`ID ${shortId}`, `added ${shortDate(createdAt)}`];
  if (updatedAt !== createdAt) parts.push(`edited ${shortDate(updatedAt)}`);
  return parts.join(' · ');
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
      <label class="field-label" for="${id}">Private note</label>
      <textarea class="text-field song-form__note" id="${id}" rows="2" placeholder="e.g. capo 3, slower intro"
        aria-invalid="${message ? 'true' : 'false'}" aria-describedby="${[`${id}-hint`, message && `${id}-message`].filter(Boolean).join(' ')}">
${value}</textarea>
      <p class="song-form__hint" id="${id}-hint">Optional, not sent to a live room, but included when you export or sync the song.</p>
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
      <label class="field-label" for="${id}">Text</label>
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
            <span>${choice.label}</span>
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
  return html`<p class="song-form__from-text" id="${fromTextId(id)}" ${!mark && 'hidden'}>from text</p>`;
}

/** The message below a field, or nothing. */
function fieldMessage(id, message) {
  return message ? html`<p class="field-message" id="${id}-message">${message}</p>` : '';
}
