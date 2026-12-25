// The leader's room screen (live-room.md, *Start a room*, *Letting people in*; look from
// T-222): the room's name and end, its PIN with Share link, who wants to join, and the
// members with their right to switch and Remove, Lock and End room (T-225). The live part is rendered again on every
// change (roomLive). A pure view: state in, HTML out; the names come from other people.

import { dayAndTime } from '../wording/day-time.js';
import { roomLine } from '../wording/room-messages.js';
import { html } from '../html.js';
import { backButton } from '../components/back-button.js';
import { playRoomLink, roomStateText, waitingText } from '../components/led-rooms.js';
import { personRow } from '../components/person-row.js';
import { endRoomButton, lockIcon, peopleHead } from '../components/room-controls.js';
import { t } from '../texts.js';

export const ROOM_LIVE_ID = 'room-live';
export const ROOM_STATUS_ID = 'room-status';
export const ROOM_QUESTION_ID = 'room-question';
export const SHARE_LINK_ACTION = 'share-link';
export const ANSWER_ACTION = 'answer-requests';
export const REMOVE_MEMBER_ACTION = 'remove-member';

/**
 * What the live part shows.
 * @typedef {object} RoomLive
 * @property {import('../../domain/led-room.js').LedRoom} room
 * @property {import('../../data/room/led-room-connections.js').LedRoomState} state
 * @property {string | null} continueId the song play mode remembers in it
 * @property {string | null} refusal the code of the last refused action
 * @property {boolean} canShare the browser has a share sheet; else the text is copied
 * @property {'copied' | 'failed' | null} copy what became of the last copy
 */

/** @param {{ now: Date } & RoomLive} state */
export function roomView({ now, ...live }) {
  return html`
    <div class="screen-bar">${backButton(t('liveRoom.backToBand'))}</div>
    <header class="screen-header">
      <h1>${live.room.name}</h1>
      <p class="screen-header__count">${t('ledRoom.ends', { when: dayAndTime(live.room.endsAt, now) })}</p>
    </header>
    <div id="${ROOM_STATUS_ID}" role="status">${roomStatus(live)}</div>
    <div id="${ROOM_LIVE_ID}">${roomLive(live)}</div>
    <div id="${ROOM_QUESTION_ID}"></div>
  `;
}

// Share: the arrow of the More menu's Export, 20 px.
const SHARE_ICON = html`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
  stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3m0 0L8 7m4-4l4 4M4 17v3h16v-3"/></svg>`;
const REMOVE_ICON = html`<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>`;

/**
 * The lines that come by themselves or after a tap: not connected, ended, refused, not
 * copied. They have a place of their own that stays, so a screen reader says them.
 * @param {RoomLive} live
 */
export function roomStatus({ state, refusal, copy }) {
  return html`
    ${state.status !== 'online' && html`<p class="warn-line">${roomStateText(state)}</p>`}
    ${refusal && html`<p class="warn-line">${roomLine(refusal)}</p>`}
    ${copy === 'failed' && html`<p class="warn-line">${t('ledRoom.copyFailed')}</p>`}`;
}

/** @param {RoomLive} live */
export function roomLive({ room, state, continueId, canShare, copy }) {
  if (state.status === 'ended') return html``;
  const { locked } = state;
  const connected = state.status === 'online';
  // Share link is the main thing to do until somebody comes; then, or when nobody can, Play is.
  const alone = !locked && state.members.length + state.waiting.length === 0;
  const look = (main) => `pill-button--${main ? 'accent' : 'plain-outline'} room-card__button`;
  const label = copy === 'copied' ? t('common.copied') : canShare ? t('ledRoom.shareLink') : t('ledRoom.copyLink');
  return html`
    <section class="room-card" aria-labelledby="room-pin-label">
      <p class="room-pin__label" id="room-pin-label">${t('liveRoom.pin')}</p>
      <p class="room-pin ${locked && 'room-pin--locked'}">${room.pin}</p>
      ${locked ? html`<p class="room-pin__locked">${lockIcon(16)}${t('ledRoom.locked')}</p>` : html`<button class="pill-button ${look(alone)}" type="button" data-action="${SHARE_LINK_ACTION}">${canShare && SHARE_ICON}${label}</button>`}
      ${playRoomLink({ room, state, continueId }, look(!alone))}
    </section>
    ${state.waiting.length > 0 && html`<section class="room-card room-card--requests">
      <h2 class="room-card__heading">${waitingText(state.waiting)}</h2>
      <button class="pill-button pill-button--accent" type="button" data-action="${ANSWER_ACTION}" aria-haspopup="dialog">${t('ledRoom.answer')}</button>
    </section>`}
    <section class="room-card" aria-labelledby="room-members">
      ${peopleHead(html`<h2 class="room-card__heading" id="room-members">${t('liveRoom.people')}</h2>`, { locked, connected })}
      ${state.members.length > 0
        ? html`<ul class="member-list">${state.members.map((member) => personRow(member, connected, removeButton(member, connected)))}</ul>`
        : connected && html`<p class="room-card__text">${locked ? t('ledRoom.nobodyLocked') : t('ledRoom.nobody')}</p>`}
    </section>
    ${endRoomButton({ connected })}
  `;
}

/** @param {{ id: string, nickname: string }} member @param {boolean} connected */
const removeButton = ({ id, nickname }, connected) => html`<button class="row-button row-button--remove" type="button" data-action="${REMOVE_MEMBER_ACTION}" data-item="${id}"
      aria-label="${t('ledRoom.removeName', { nickname })}" title="${t('common.remove')}" aria-haspopup="dialog" aria-disabled="${String(!connected)}">${REMOVE_ICON}</button>`;
