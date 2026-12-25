// The Language section of the Settings screen (product spec languages.md, "Choosing the
// language" and "UX and visual design"): a row with the language chosen now, and the dialog
// it opens with every offered language under its own name. The choices are buttons that
// answer the dialog (ui/dialogs.js), not radios: the arrow keys would choose, and so close
// it, at the first press. Pure: the setting in, HTML out.

import { AUTOMATIC } from '../../domain/language.js';
import { html } from '../html.js';
import { t } from '../texts.js';
import { dialog } from './dialog.js';
import { flag } from './flag.js';

/** The action of the row (its `click` event), and the ids of the row and of the dialog. */
export const OPEN_LANGUAGES_ACTION = 'open-languages';
export const LANGUAGE_ROW_ID = 'language-row';
export const LANGUAGE_DIALOG_ID = 'language-dialog';

/** What the dialog resolves with when no language was chosen. */
export const NO_LANGUAGE = 'close';

/** The icon of the section's heading: a globe, the same in every language. */
export const LANGUAGE_ICON = html`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3.8 6 3.8 9s-.8 6-3.8 9c-3-3-3.8-6-3.8-9s.8-6 3.8-9z"/></svg>`;

const OPENS_ICON = html`<svg class="language-row__icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>`;

/** @typedef {import('../language.js').LanguageSetting} LanguageSetting */

/**
 * The content of the section's card.
 * @param {LanguageSetting} setting
 * @param {string} headingId the section's heading, read before the language
 */
export function languageRow(setting, headingId) {
  const chosen = choicesOf(setting).find(({ value }) => value === setting.choice);
  return html`<button class="language-row" id="${LANGUAGE_ROW_ID}" type="button" data-action="${OPEN_LANGUAGES_ACTION}"
    aria-haspopup="dialog" aria-controls="${LANGUAGE_DIALOG_ID}" aria-labelledby="${headingId} ${LANGUAGE_ROW_ID}-name">
    ${flag(chosen.code)}<span class="language-row__name" id="${LANGUAGE_ROW_ID}-name">${chosen.name}</span>${OPENS_ICON}
  </button>`;
}

/**
 * The dialog with the languages; the chosen one has the focus.
 * @param {LanguageSetting} setting
 */
export function languageDialog(setting) {
  return dialog({
    id: LANGUAGE_DIALOG_ID,
    title: t('settings.language'),
    content: html`<ul class="language-list">${choicesOf(setting).map((choice) => html`<li>${choiceButton(choice, choice.value === setting.choice)}</li>`)}</ul>`,
    buttons: [{ label: t('common.close'), value: NO_LANGUAGE }],
    focusContent: true,
    safeLast: true,
  });
}

/** Automatic, then every language under its own name; `code` is the language it means. */
function choicesOf({ automatic, languages }) {
  const { name } = languages.find(({ code }) => code === automatic);
  return [
    { value: AUTOMATIC, code: automatic, name: t('settings.language.auto', { language: name }), text: t('settings.language.auto.text') },
    ...languages.map(({ code, name: own }) => ({ value: code, code, name: own, text: '' })),
  ];
}

// Two templates, because a value in a tag can only be a bare attribute name (html.js).
function choiceButton({ value, code, name, text }, current) {
  const content = html`<span class="language-choice__mark" aria-hidden="true"></span>${flag(code)}
    <span class="settings-choice__text"><span class="settings-choice__label">${name}</span>${text && html`<span class="settings-option__text">${text}</span>`}</span>`;
  return current
    ? html`<button class="language-choice" type="button" value="${value}" data-dialog-choice aria-current="true" autofocus>${content}</button>`
    : html`<button class="language-choice" type="button" value="${value}" data-dialog-choice>${content}</button>`;
}
