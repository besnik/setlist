// The live room in play mode (live-room.md, *Following in play mode*; look from T-224): the
// Room button of the stage top bar and of full screen's corner, the Follow pill, the line
// that the room ended, and the room panel, where the room is controlled apart from the
// chords. ui/play-room.js renders them and does their actions. Pure: state in, HTML out;
// the names come from other people.

import { roomLine } from '../../domain/room-messages.js';
import { html } from '../html.js';
import { waitingText } from './led-rooms.js';
import { LEAVE_ROOM_ACTION } from './member-room.js';
import { positionText } from './play-bar.js';
import { RIGHT_ACTION, rightButton } from './right-button.js';
import { END_ROOM_ACTION, LOCK_ACTION, endRoomButton, peopleHead } from './room-controls.js';
import { CLOSE_ICON } from './stage-button.js';

/** @typedef {import('../play-rooms.js').PlayRoom} PlayRoom */

/** The places in play mode (views/play-view.js), empty while no room is played. */
export const ROOM_BUTTON_ID = 'play-room-button';
export const ROOM_CORNER_ID = 'play-room-corner';
export const ROOM_FOLLOW_ID = 'play-room-follow';
export const ROOM_END_ID = 'play-room-end';
export const ROOM_PANEL_PLACE_ID = 'play-room-panel';
/** The part of the open panel that is rendered again on every change, and its heading. */
export const ROOM_PANEL_LIVE_ID = 'room-panel-live';
export const ROOM_PANEL_TITLE_ID = 'room-panel-title';

export const OPEN_ROOM_ACTION = 'open-room-panel';
export const FOLLOW_ACTION = 'follow-room';
export const CLOSE_END_ACTION = 'close-room-end';
export const SWITCH_SONG_ACTION = 'switch-room-song';
export const LET_IN_ACTION = 'let-in-request';
export const REJECT_ACTION = 'reject-request';
export { END_ROOM_ACTION, LEAVE_ROOM_ACTION, LOCK_ACTION, RIGHT_ACTION };

/** Two people; crossed out while the device is offline. */
const roomIcon = (crossed) => html`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.5c2.1.8 3.5 2.8 3.5 5.5"/>${crossed && html`<path d="M3 3l18 18"/>`}</svg>`;

/**
 * What this device does in the room now, in words.
 * @param {PlayRoom} room
 * @param {boolean} following
 */
export function playRoomState({ connection, leads, canSwitch }, following) {
  if (connection === 'connecting') return 'Connecting…';
  if (connection === 'offline') return 'Offline. Connecting again…';
  if (leads) return 'Leading';
  if (canSwitch) return 'Can switch';
  return following ? 'Following' : 'On your own';
}

/**
 * The Room button: the dot of who is online, or how many ask to join (the leader).
 * @param {PlayRoom} room
 * @param {boolean} following
 * @param {'bar' | 'corner'} place it is on the screen twice; only one of them shows
 */
export function roomButton(room, following, place) {
  const { connection, waiting } = room;
  const label = ['Room', playRoomState(room, following), ...(waiting.length > 0 ? [waitingText(waiting)] : [])].join(', ');
  return html`<button class="stage-button room-button" type="button" data-action="${OPEN_ROOM_ACTION}" data-item="${place}" aria-haspopup="dialog" aria-label="${label}" title="Room">${roomIcon(connection === 'offline')}${waiting.length > 0
    ? html`<span class="room-button__count">${waiting.length}</span>`
    : connection === 'online' && html`<span class="online-dot room-button__dot" data-online="true"></span>`}</button>`;
}

/** The way back to the room's current song. @param {{ song: number, total: number }} at */
export const followPill = ({ song, total }) => html`<button class="pill-button pill-button--accent room-follow" type="button" data-action="${FOLLOW_ACTION}">Follow · ${positionText({ index: song, total })}</button>`;

/** @param {{ ended: string, leads: boolean }} room */
function endText({ ended, leads }) {
  // The room does not know the device any more: it ended, or removed it, meanwhile.
  if (ended === 'room-not-found') return leads ? roomLine('room-ended') : 'You are no longer in the room.';
  return roomLine(ended);
}

/** That the room ended for this device; it stays until it is closed. @param {{ ended: string, leads: boolean }} room */
export const roomEndLine = (room) => html`<div class="room-end"><p class="room-end__text"><strong>${endText(room)}</strong> You now switch songs only for yourself.</p>
  <button class="row-button" type="button" data-action="${CLOSE_END_ACTION}" aria-label="Close message" title="Close message">${CLOSE_ICON}</button></div>`;

/**
 * What the panel shows.
 * @typedef {object} RoomPanel
 * @property {PlayRoom} room
 * @property {boolean} following
 * @property {{ title: string }[]} songs the setlist played in the room
 * @property {string | null} refusal the code of the last refused action
 */

/** The panel: a dialog from the bottom, as the questions. @param {RoomPanel} panel */
export function roomPanel(panel) {
  return html`<dialog class="dialog room-panel" id="room-panel" aria-labelledby="${ROOM_PANEL_TITLE_ID}">
  <div class="room-panel__head">
    <h2 class="dialog__title room-panel__title" id="${ROOM_PANEL_TITLE_ID}" tabindex="-1" autofocus>${panel.room.name}</h2>
    <button class="row-button" type="button" value="close" data-dialog-choice data-dialog-safe aria-label="Close" title="Close">${CLOSE_ICON}</button>
  </div>
  <div class="dialog__content" id="${ROOM_PANEL_LIVE_ID}">${roomPanelLive(panel)}</div>
</dialog>`;
}

/** @param {RoomPanel} panel */
export function roomPanelLive({ room, following, songs, refusal }) {
  const online = room.connection === 'online';
  const heading = html`<h3 class="room-panel__heading">In the room</h3>`;
  return html`
    <p class="room-panel__state"><span class="online-dot" data-online="${String(online)}"></span>${playRoomState(room, following)}${room.pin && ` · PIN ${room.pin}`}${room.locked && ' · Locked'}</p>
    ${refusal && html`<p class="warn-line" role="status">${roomLine(refusal)}</p>`}
    ${room.waiting.map(request)}
    ${online && room.song !== null && songPart(room, songs)}
    ${room.leads ? peopleHead(heading, { locked: room.locked, connected: online }) : heading}
    <ul class="member-list">${room.people.map((person) => personRow(person, online))}</ul>
    ${room.leads
      ? endRoomButton({ connected: online })
      : html`<button class="pill-button pill-button--plain-outline room-panel__leave" type="button" data-action="${LEAVE_ROOM_ACTION}" aria-haspopup="dialog">Leave room</button>`}`;
}

/** @param {{ id: string, nickname: string }} request */
const request = ({ id, nickname }) => html`<div class="room-panel__request">
      <p class="room-panel__asks">${nickname} wants to join</p>
      <div class="room-panel__answers">
        <button class="pill-button pill-button--plain-outline" type="button" data-action="${REJECT_ACTION}" data-item="${id}" aria-label="Reject ${nickname}">Reject</button>
        <button class="pill-button pill-button--accent" type="button" data-action="${LET_IN_ACTION}" data-item="${id}" aria-label="Let in ${nickname}">Let in</button>
      </div>
    </div>`;

/** The whole setlist to switch from, or only where the room is. @param {PlayRoom} room @param {{ title: string }[]} songs */
function songPart({ canSwitch, song }, songs) {
  const text = (index) => html`<span class="room-song__number">${index + 1}</span><span class="room-song__title">${songs[index].title}</span>`;
  if (!canSwitch) {
    return songs[song] && html`<h3 class="room-panel__heading">Song of the room</h3>
    <p class="room-song room-song--now">${text(song)}</p>`;
  }
  return html`<h3 class="room-panel__heading">Switch the song for everyone</h3>
    <ol class="room-songs">${songs.map((_song, index) => html`<li><button class="room-song ${index === song && 'room-song--now'}" type="button" data-action="${SWITCH_SONG_ACTION}" data-item="${index}" aria-current="${String(index === song)}">${text(index)}${index === song && html`<span class="room-song__now">now</span>`}</button></li>`)}</ol>`;
}

/** While the device is offline: who was in, as last known. @param {import('../play-rooms.js').PlayRoomPerson} person @param {boolean} connected */
const personRow = ({ nickname, online, you, id, canSwitch }, connected) => html`<li class="member-row">
    <div class="member-row__text">
      <div class="member-row__name">${nickname}${you && ' (you)'}</div>
      ${connected && html`<div class="member-row__state"><span class="online-dot" data-online="${String(online)}"></span>${online ? 'Online' : 'Offline'}</div>`}
    </div>
    ${id !== undefined && rightButton({ id, nickname, canSwitch }, connected)}
  </li>`;
