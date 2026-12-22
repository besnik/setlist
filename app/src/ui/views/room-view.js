// The leader's room screen (live-room.md, *Start a room*, *Letting people in*; look from
// T-222): the room's name and end, its PIN with Share PIN, who wants to join, and the
// members with their right to switch and Remove. The live part is rendered again on every
// change (roomLive). A pure view: state in, HTML out; the names come from other people.

import { dayAndTime } from '../../domain/day-time.js';
import { roomLine } from '../../domain/room-messages.js';
import { html } from '../html.js';
import { backButton } from '../components/back-button.js';
import { roomStateText, waitingText } from '../components/led-rooms.js';

export const ROOM_LIVE_ID = 'room-live';
export const ROOM_STATUS_ID = 'room-status';
export const ROOM_QUESTION_ID = 'room-question';
export const SHARE_PIN_ACTION = 'share-pin';
export const ANSWER_ACTION = 'answer-requests';
export const RIGHT_ACTION = 'change-right';
export const REMOVE_MEMBER_ACTION = 'remove-member';

/**
 * What the live part shows.
 * @typedef {object} RoomLive
 * @property {import('../../domain/led-room.js').LedRoom} room
 * @property {import('../../data/room/led-room-connections.js').LedRoomState} state
 * @property {{ id: string, nickname: string }[]} waiting the requests not answered yet
 * @property {string | null} refusal the code of the last refused action
 * @property {boolean} canShare the browser has a share sheet; else the PIN is copied
 * @property {'copied' | 'failed' | null} copy what became of the last copy
 */

/** @param {{ now: Date } & RoomLive} state */
export function roomView({ now, ...live }) {
  return html`
    <div class="screen-bar">${backButton('Back to Band')}</div>
    <header class="screen-header">
      <h1>${live.room.name}</h1>
      <p class="screen-header__count">Ends ${dayAndTime(live.room.endsAt, now)}</p>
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
    ${copy === 'failed' && html`<p class="warn-line">Could not copy. Tell your band the PIN.</p>`}`;
}

/** @param {RoomLive} live */
export function roomLive({ room, state, waiting, canShare, copy }) {
  if (state.status === 'ended') return html``;
  // The main thing to do until somebody comes; then the people are.
  const share = state.members.length + waiting.length > 0 ? 'plain-outline' : 'accent';
  const label = copy === 'copied' ? 'Copied' : canShare ? 'Share PIN' : 'Copy PIN';
  return html`
    <section class="room-card" aria-labelledby="room-pin-label">
      <p class="room-pin__label" id="room-pin-label">PIN</p>
      <p class="room-pin">${room.pin}</p>
      <button class="pill-button pill-button--${share} room-card__button" type="button" data-action="${SHARE_PIN_ACTION}">${canShare && SHARE_ICON}${label}</button>
    </section>
    ${waiting.length > 0 && html`<section class="room-card room-card--requests">
      <h2 class="room-card__heading">${waitingText(waiting)}</h2>
      <button class="pill-button pill-button--accent" type="button" data-action="${ANSWER_ACTION}" aria-haspopup="dialog">Answer</button>
    </section>`}
    <section class="room-card" aria-labelledby="room-members">
      <h2 class="room-card__heading" id="room-members">In the room</h2>
      ${state.members.length > 0
        ? html`<ul class="member-list">${state.members.map((member) => memberRow(member, state.status === 'online'))}</ul>`
        : state.status === 'online' && html`<p class="room-card__text">Nobody yet. Send the PIN to your band.</p>`}
    </section>
  `;
}

/** While the leader is offline the row shows what was last known and nothing can be changed:
 * aria-disabled, not disabled, so a short loss never takes the focus from a button. */
function memberRow({ id, nickname, online, canSwitch }, connected) {
  return html`<li class="member-row">
    <div class="member-row__text">
      <div class="member-row__name">${nickname}</div>
      ${connected && html`<div class="member-row__state"><span class="online-dot" data-online="${String(online)}"></span>${online ? 'Online' : 'Offline'}</div>`}
    </div>
    <button class="tag-pill tag-pill--small" type="button" data-action="${RIGHT_ACTION}" data-item="${id}" aria-pressed="${String(canSwitch)}"
      aria-label="Can switch: ${nickname}" aria-disabled="${String(!connected)}">Can switch</button>
    <button class="row-button row-button--remove" type="button" data-action="${REMOVE_MEMBER_ACTION}" data-item="${id}"
      aria-label="Remove ${nickname}" title="Remove" aria-haspopup="dialog" aria-disabled="${String(!connected)}">${REMOVE_ICON}</button>
  </li>`;
}
