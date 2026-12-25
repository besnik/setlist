// The Join a room screen (live-room.md, *Join a room*; look from T-223): the form with the
// PIN and the nickname, then on the same screen the wait for the leader, then "You are in"
// with Play. The screen renders joinPart into its place when the step changes; the lines
// of the form have places of their own that stay, so a screen reader says them. A pure
// view: state in, HTML out; the names come from other people.

import { PIN_LENGTH } from '../../domain/member-room.js';
import { MAX_NICKNAME_LENGTH } from '../../domain/nickname.js';
import { html } from '../html.js';
import { backButton } from '../components/back-button.js';
import { CANCEL_JOIN_ACTION, memberDot, memberStateText, playGuestLink } from '../components/member-room.js';
import { t } from '../texts.js';

export const JOIN_PLACE_ID = 'join-place';
export const JOIN_STEP_ID = 'join-step';
export const PIN_ID = 'join-pin';
export const PIN_MESSAGE_ID = 'join-pin-message';
export const NICKNAME_ID = 'join-nickname';
export const NICKNAME_MESSAGE_ID = 'join-nickname-message';
export const JOIN_MESSAGE_ID = 'join-message';
export const JOIN_BUTTON_ID = 'join-button';
export const JOIN_ACTION = 'join';
export const PIN_ACTION = 'type-pin';
export const NICKNAME_ACTION = 'type-nickname';

/** The whole screen, its place still empty. */
export function joinView() {
  return html`
    <div class="screen-bar">${backButton(t('liveRoom.backToBand'))}</div>
    <div id="${JOIN_PLACE_ID}"></div>
  `;
}

/** @param {{ leads: boolean, pin: string, nickname: string }} form */
export function joinForm({ leads, pin, nickname }) {
  const header = html`<header class="screen-header"><h1>${t('liveRoom.join')}</h1></header>`;
  if (leads) return html`${header}<p class="warn-line">${t('joinRoom.leads')}</p>`;
  return html`${header}
    <form class="join-form" data-action="${JOIN_ACTION}" novalidate>
      <label class="field-label" for="${PIN_ID}">${t('liveRoom.pin')}</label>
      <input class="text-field join-form__pin" id="${PIN_ID}" type="text" inputmode="numeric" value="${pin}" placeholder="${'0'.repeat(PIN_LENGTH)}" autocomplete="off"
        enterkeyhint="next" data-action="${PIN_ACTION}" aria-invalid="false" aria-describedby="${PIN_MESSAGE_ID} join-pin-hint">
      <div id="${PIN_MESSAGE_ID}" role="status"></div>
      <p class="start-room__hint" id="join-pin-hint">${t('joinRoom.pin.hint')}</p>
      <label class="field-label join-form__next" for="${NICKNAME_ID}">${t('liveRoom.nickname')}</label>
      <input class="text-field" id="${NICKNAME_ID}" type="text" value="${nickname}" maxlength="${MAX_NICKNAME_LENGTH}" autocomplete="off"
        autocorrect="off" spellcheck="false" enterkeyhint="go" data-action="${NICKNAME_ACTION}" aria-invalid="false" aria-describedby="${NICKNAME_MESSAGE_ID} join-nickname-hint">
      <div id="${NICKNAME_MESSAGE_ID}" role="status"></div>
      <p class="start-room__hint" id="join-nickname-hint">${t('joinRoom.nickname.hint')}</p>
      <div class="join-form__message" id="${JOIN_MESSAGE_ID}" role="status"></div>
      <button class="pill-button pill-button--accent room-card__button" id="${JOIN_BUTTON_ID}" type="submit">${t('joinRoom.join')}</button>
    </form>`;
}

/**
 * The room after the form: the wait, or "You are in".
 * @param {import('../guest-room.js').GuestRoom & { member: import('../components/member-room.js').MemberRoomState }} room
 */
export function joinedPart({ member, guest, continueId }) {
  const waiting = member.status === 'waiting';
  const ready = member.setlist === 'kept' && guest !== null;
  const state = memberStateText(member);
  return html`
    <header class="screen-header"><h1>${member.name}</h1></header>
    <section class="room-card" aria-labelledby="${JOIN_STEP_ID}">
      <h2 class="room-card__heading join-step" id="${JOIN_STEP_ID}" tabindex="-1">${waiting
        ? html`${memberDot(member)}${state}`
        : t('joinRoom.in')}</h2>
      ${waiting && html`<p class="room-card__text">${t('joinRoom.askedAs', { nickname: member.nickname })}</p>`}
      ${!waiting && ready && html`<p class="room-card__text">${t('joinRoom.setlistReady', { name: guest.setlist.name, songs: t('common.songs', { count: guest.songs.length }) })}</p>`}
      ${!waiting && (!ready || member.online !== true) && html`<p class="room-card__text">${state}</p>`}
      ${waiting && html`<button class="pill-button pill-button--plain-outline room-card__button" type="button" data-action="${CANCEL_JOIN_ACTION}">${t('common.cancel')}</button>`}
      ${ready && !waiting && playGuestLink({ guest, continueId, member }, 'pill-button--accent room-card__button')}
    </section>`;
}
