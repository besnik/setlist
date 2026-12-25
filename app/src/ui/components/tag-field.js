// Tags field of the song form (product spec songs.md, "Song tags" — Tags in the song
// form; look chosen in T-178: the song's tags as chips, below them a text input with an
// Add button, below that the suggestions as plain chips): pure markup in parts, so the
// screen's controller (ui/tag-entry.js) can draw the chips, the message and the
// suggestions again without touching the input while the user types.
//
// The parts carry these actions: `tag-remove` (× of a chip, data-item = the tag),
// `tag-add` (the Add button) and `tag-suggest` (a suggestion, data-item = the tag).

import { html } from '../html.js';
import { t } from '../texts.js';
import { fieldErrorText } from '../wording/field-errors.js';

/** @typedef {import('../../domain/song-fields.js').InputError} InputError */

/** The ids of the field's parts, so the controller can find and draw them. */
export const TAG_FIELD_IDS = Object.freeze({
  field: 'song-tags-field',
  input: 'song-tags',
  chips: 'song-tags-chips',
  messageSlot: 'song-tags-message-slot',
  message: 'song-tags-message',
  suggestions: 'song-tags-suggestions',
});

/**
 * What the field shows.
 * @typedef {object} TagFieldState
 * @property {readonly string[]} tags the song's tags in the form, sorted
 * @property {string} text the input as typed
 * @property {InputError | null} error why the last tag was not added or Save stopped
 * @property {readonly string[]} suggestions the suggested tags; none shown when empty
 */

/**
 * The whole field: label, chips, the input with Add, the message and the suggestions.
 * @param {TagFieldState} state
 */
export function tagField({ tags, text, error, suggestions }) {
  const { field, input, chips, suggestions: suggestionsId } = TAG_FIELD_IDS;
  return html`
    <div class="song-form__field song-form__field--tags" id="${field}">
      <label class="field-label" for="${input}">${t('common.tags')}</label>
      <ul class="tag-field__chips" id="${chips}" aria-label="${t('tagField.ofSong')}" ${tags.length === 0 && 'hidden'}>${tagChips(tags)}</ul>
      <div class="tag-field__row">
        <input class="text-field tag-field__input" id="${input}" type="text" autocomplete="off" autocapitalize="off"
          autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="${t('tagField.placeholder')}" value="${text}"
          aria-invalid="${error ? 'true' : 'false'}" aria-describedby="${error ? TAG_FIELD_IDS.message : ''}">
        <button class="pill-button pill-button--accent-outline tag-field__add" type="button" data-action="tag-add">${t('tagField.add')}</button>
      </div>
      <div id="${TAG_FIELD_IDS.messageSlot}">${tagMessage(error)}</div>
      <div class="tag-field__suggestions" id="${suggestionsId}" role="group" aria-label="${t('tagField.suggested')}" ${suggestions.length === 0 && 'hidden'}>${tagSuggestions(suggestions)}</div>
    </div>
  `;
}

/**
 * The chips of the song's tags, each with its remove button.
 * @param {readonly string[]} tags
 */
export function tagChips(tags) {
  return html`${tags.map((tag) => html`<li class="tag-field__chip"><span class="tag-field__name">${tag}</span><button class="tag-field__remove" type="button"
    data-action="tag-remove" data-item="${tag}" aria-label="${t('tagField.removeTag', { tag })}" title="${t('tagField.removeTag', { tag })}"><span aria-hidden="true">×</span></button></li>`)}`;
}

/**
 * The suggestions: a plain chip per tag, a tap adds it.
 * @param {readonly string[]} suggestions
 */
export function tagSuggestions(suggestions) {
  return html`${suggestions.map((tag) => html`<button class="tag-pill tag-pill--dashed tag-field__suggestion" type="button"
    data-action="tag-suggest" data-item="${tag}" aria-label="${t('tagField.addTag', { tag })}"><span class="tag-field__plus" aria-hidden="true">+</span><span class="tag-field__name">${tag}</span></button>`)}`;
}

/**
 * The message below the field, or nothing.
 * @param {InputError | null} error
 */
export function tagMessage(error) {
  return error ? html`<p class="field-message" id="${TAG_FIELD_IDS.message}">${fieldErrorText(error)}</p>` : html``;
}
