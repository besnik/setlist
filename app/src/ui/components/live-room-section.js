// The Live room section of the Settings screen (live-room.md, *Live room in Settings*;
// look from T-220): the content of its card — the nickname, saved while typing, and the
// band access key: masked with Remove, or Enter key when none is kept — and the
// question before the key is removed. Pure: state in, HTML out.

import { maskKey } from '../../domain/band-key.js';
import { MAX_NICKNAME_LENGTH } from '../../domain/nickname.js';
import { html } from '../html.js';
import { dialog } from './dialog.js';
import { t } from '../texts.js';

/** The action of the nickname field (its `input` event) and of the key's buttons. */
export const NICKNAME_ACTION = 'change-nickname';
export const ENTER_KEY_ACTION = 'enter-band-key';
export const REMOVE_KEY_ACTION = 'remove-band-key';

/** The part of the card that shows the key, and the question before it is removed. */
export const BAND_KEY_ROW_ID = 'settings-band-key';
export const REMOVE_KEY_DIALOG_ID = 'remove-band-key-dialog';

/** @param {{ nickname: string, bandKey: string }} settings '' for none */
export function liveRoomSection({ nickname, bandKey }) {
  return html`
    <label class="field-label" for="settings-nickname">${t('liveRoom.nickname')}</label>
    <input class="text-field" id="settings-nickname" type="text" value="${nickname}" maxlength="${MAX_NICKNAME_LENGTH}" autocomplete="off"
      autocorrect="off" spellcheck="false" enterkeyhint="done" aria-describedby="settings-nickname-text" data-action="${NICKNAME_ACTION}">
    <p class="settings-option__text" id="settings-nickname-text">${t('liveRoomSettings.nickname.hint')}</p>
    <div class="live-room-key" id="${BAND_KEY_ROW_ID}">${bandKeyRow(bandKey)}</div>
  `;
}

/** @param {string} bandKey the key kept on the device, '' for none */
export function bandKeyRow(bandKey) {
  return html`
    <div class="live-room-key__text">
      <div class="settings-option__label">${t('bandKey.title')}</div>
      ${bandKey
        ? html`<div class="live-room-key__value">${maskKey(bandKey)}</div>`
        : html`<div class="settings-option__text">${t('liveRoomSettings.noKey')}</div>`}
    </div>
    ${bandKey
      ? html`<button class="pill-button pill-button--plain-outline" type="button" data-action="${REMOVE_KEY_ACTION}" aria-haspopup="dialog">${t('common.remove')}</button>`
      : html`<button class="pill-button pill-button--plain-outline" type="button" data-action="${ENTER_KEY_ACTION}" aria-haspopup="dialog">${t('liveRoomSettings.enterKey')}</button>`}
  `;
}

/** The question before the key is removed: the app never shows the whole key again. */
export function removeKeyQuestion() {
  return dialog({
    id: REMOVE_KEY_DIALOG_ID,
    title: t('liveRoomSettings.removeKey.question'),
    content: html`<p>${t('liveRoomSettings.removeKey.text')}</p>`,
    buttons: [
      { label: t('common.cancel'), value: 'cancel' },
      { label: t('common.remove'), value: 'remove', variant: 'danger' },
    ],
  });
}
