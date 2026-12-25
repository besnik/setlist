// The Start a room screen (live-room.md, *Start a room*; look from T-222): the room name,
// the setlists with songs to choose one from, and Create room in the bottom bar with the
// line that says why no room was created. A pure view: state in, HTML out.

import { songCountLabel } from '../../domain/songs.js';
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
      <header class="screen-header"><h1>Start a room</h1></header>
      ${warnLine(memberOf === ''
        ? 'This device is asking to join a live room. Cancel it on the Band screen first.'
        : `This device is in the live room “${memberOf}”. Leave it on the Band screen first.`)}`;
  }
  if (leads !== null) {
    return html`
      <div class="screen-bar">${backButton(t('common.back'))}</div>
      <header class="screen-header"><h1>Start a room</h1></header>
      ${warnLine(`This device leads the live room “${leads.name}”. End it before you start another one.`)}
      <a class="pill-button pill-button--plain-outline start-room__open" href="${roomHash(leads.pin)}">Open room</a>`;
  }
  return html`
    <div class="screen-bar">${backButton(t('common.back'))}</div>
    <header class="screen-header"><h1>Start a room</h1></header>
    ${choices.length === 0
      ? html`<div class="empty-state">
          <p class="empty-state__title">No setlist with songs</p>
          <p class="empty-state__text">A room plays one setlist. Add songs to a setlist first.</p>
        </div>`
      : html`
        <label class="field-label" for="${ROOM_NAME_ID}">Room name</label>
        <input class="text-field" id="${ROOM_NAME_ID}" type="text" value="${name}" maxlength="${MAX_ROOM_NAME_LENGTH}" autocomplete="off"
          enterkeyhint="done" data-action="${ROOM_NAME_ACTION}" aria-invalid="false" aria-describedby="${ROOM_NAME_MESSAGE_ID} room-name-hint">
        <div id="${ROOM_NAME_MESSAGE_ID}" role="status"></div>
        <p class="start-room__hint" id="room-name-hint">Everyone who enters the PIN sees this name.</p>
        <fieldset class="start-room__setlists">
          <legend class="field-label">Setlist</legend>
          <ul class="card-list start-room__list">${choices.map(choice)}</ul>
        </fieldset>
        <div class="action-bar">
          <div class="start-room__message" id="${CREATE_MESSAGE_ID}" role="status">${warnLine(message)}</div>
          <div class="action-bar__buttons">
            <button class="pill-button pill-button--accent" type="button" data-action="${CREATE_ACTION}">Create room</button>
          </div>
        </div>`}
    ${bandKeyDialog({ confirm: 'Continue' })}
  `;
}

function choice({ setlist, songs }, index) {
  return html`<li><label class="checkbox-row">
    <input class="checkbox-row__box" type="radio" name="setlist" value="${setlist.id}" data-action="${CHOOSE_ACTION}" ${index === 0 && 'checked'}>
    <span class="checkbox-row__text"><span class="checkbox-row__name">${setlist.name}</span><span class="checkbox-row__count">${songCountLabel(songs.length)}</span></span>
  </label></li>`;
}
