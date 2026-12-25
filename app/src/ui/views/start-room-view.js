// The Start a room screen (live-room.md, *Start a room*; look from T-222): the room name,
// the setlists with songs to choose one from, and Create room in the bottom bar with the
// line that says why no room was created. A pure view: state in, HTML out.

import { MAX_ROOM_NAME_LENGTH } from '../../domain/room-name.js';
import { html } from '../html.js';
import { backButton } from '../components/back-button.js';
import { bandKeyDialog } from '../components/band-key-dialog.js';
import { warnLine } from '../components/form-lines.js';
import { roomHash } from '../routes.js';
import { t } from '../texts.js';

export const ROOM_NAME_ID = 'room-name';
export const ROOM_NAME_MESSAGE_ID = 'room-name-message';
export const CREATE_MESSAGE_ID = 'create-room-message';
export const ROOM_NAME_ACTION = 'type-room-name';
export const CHOOSE_ACTION = 'choose-setlist';
export const CREATE_ACTION = 'create-room';

/**
 * @param {{ memberOf: string | null, leads: { name: string, pin: string } | null, choices: import('../../data/room/room-packing.js').RoomSetlist[], name: string, message: string | null }} state
 *   memberOf: the name of the room this device is in as a member ('' while it asks), which keeps it from leading one;
 *   leads: the live room this device leads, which it ends first;
 *   choices: the setlists with songs; the first one is chosen; name: the room name filled in
 */
export function startRoomView({ memberOf, leads, choices, name, message }) {
  if (memberOf !== null) {
    return html`
      <div class="screen-bar">${backButton(t('common.back'))}</div>
      <header class="screen-header"><h1>${t('liveRoom.start')}</h1></header>
      ${warnLine(memberOf === ''
        ? t('startRoom.asking', { screen: t('tabs.band') })
        : t('startRoom.inRoom', { room: memberOf, screen: t('tabs.band') }))}`;
  }
  if (leads !== null) {
    return html`
      <div class="screen-bar">${backButton(t('common.back'))}</div>
      <header class="screen-header"><h1>${t('liveRoom.start')}</h1></header>
      ${warnLine(t('startRoom.leads', { room: leads.name }))}
      <a class="pill-button pill-button--plain-outline start-room__open" href="${roomHash(leads.pin)}">${t('liveRoom.open')}</a>`;
  }
  return html`
    <div class="screen-bar">${backButton(t('common.back'))}</div>
    <header class="screen-header"><h1>${t('liveRoom.start')}</h1></header>
    ${choices.length === 0
      ? html`<div class="empty-state">
          <p class="empty-state__title">${t('startRoom.empty.title')}</p>
          <p class="empty-state__text">${t('startRoom.empty.text')}</p>
        </div>`
      : html`
        <label class="field-label" for="${ROOM_NAME_ID}">${t('startRoom.name')}</label>
        <input class="text-field" id="${ROOM_NAME_ID}" type="text" value="${name}" maxlength="${MAX_ROOM_NAME_LENGTH}" autocomplete="off"
          enterkeyhint="done" data-action="${ROOM_NAME_ACTION}" aria-invalid="false" aria-describedby="${ROOM_NAME_MESSAGE_ID} room-name-hint">
        <div id="${ROOM_NAME_MESSAGE_ID}" role="status"></div>
        <p class="start-room__hint" id="room-name-hint">${t('startRoom.name.hint')}</p>
        <fieldset class="start-room__setlists">
          <legend class="field-label">${t('startRoom.setlist')}</legend>
          <ul class="card-list start-room__list">${choices.map(choice)}</ul>
        </fieldset>
        <div class="action-bar">
          <div class="start-room__message" id="${CREATE_MESSAGE_ID}" role="status">${warnLine(message)}</div>
          <div class="action-bar__buttons">
            <button class="pill-button pill-button--accent" type="button" data-action="${CREATE_ACTION}">${t('startRoom.create')}</button>
          </div>
        </div>`}
    ${bandKeyDialog({ confirm: t('common.continue') })}
  `;
}

function choice({ setlist, songs }, index) {
  return html`<li><label class="checkbox-row">
    <input class="checkbox-row__box" type="radio" name="setlist" value="${setlist.id}" data-action="${CHOOSE_ACTION}" ${index === 0 && 'checked'}>
    <span class="checkbox-row__text"><span class="checkbox-row__name">${setlist.name}</span><span class="checkbox-row__count">${t('common.songs', { count: songs.length })}</span></span>
  </label></li>`;
}
