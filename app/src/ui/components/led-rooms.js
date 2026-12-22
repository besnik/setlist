// The rooms this device leads in the Live room card of the Band screen (live-room.md, Band
// tab, "rooms you lead"; look from T-222): for each the name, its state, the PIN, who wants
// to join and Open room. Pure: state in, HTML out. The nicknames come from other people:
// html escapes them as every value.

import { roomLine } from '../../domain/room-messages.js';
import { html } from '../html.js';
import { roomHash } from '../routes.js';

/** The place of the blocks in the card. */
export const LED_ROOMS_ID = 'led-rooms';

/** @typedef {import('../../data/room/led-room-connections.js').LedRoomState} LedRoomState */

/**
 * The state of a room in words, for the card and the room screen.
 * @param {LedRoomState} state
 * @returns {string}
 */
export function roomStateText({ status, code, members }) {
  if (status === 'connecting') return 'Connecting…';
  if (status === 'offline') return 'Offline. Connecting again…';
  if (status === 'ended') return code === 'room-ended' || code === 'room-not-found' ? 'The room ended.' : roomLine(code ?? '');
  if (members.length === 0) return 'No members yet';
  return members.length === 1 ? '1 member' : `${members.length} members`;
}

/**
 * Who asks to join, in one line: "Zuzka wants to join", "3 people want to join".
 * @param {{ nickname: string }[]} waiting at least one
 * @returns {string}
 */
export const waitingText = (waiting) => (waiting.length === 1 ? `${waiting[0].nickname} wants to join` : `${waiting.length} people want to join`);

/** @param {{ room: import('../../domain/led-room.js').LedRoom, state: LedRoomState }[]} rooms */
export function ledRoomBlocks(rooms) {
  return html`${rooms.map(({ room, state }) => html`<div class="band-room">
        <div class="band-room__head">
          <div class="band-room__text">
            <h3 class="band-room__name">${room.name}</h3>
            <p class="band-room__state"><span class="online-dot" data-online="${String(state.status === 'online')}"></span>${roomStateText(state)}</p>
          </div>
          <span class="band-room__pin" aria-label="PIN ${room.pin}">${room.pin}</span>
        </div>
        ${state.waiting.length > 0 && html`<p class="warn-line">${waitingText(state.waiting)}</p>`}
        ${state.status !== 'ended' && html`<div class="band-card__buttons">
          <a class="pill-button pill-button--accent" href="${roomHash(room.pin)}">Open room</a>
        </div>`}
      </div>`)}`;
}
