// The Band screen (product spec live-room.md, Band tab, M300): the page header and the
// Live room card — a line of what a live room is, or the rooms this device leads
// (components/led-rooms.js, T-222), the room it is in as a member (components/member-room.js,
// T-223) and the guest setlist after a room (components/guest-setlist.js, T-221), then Join
// a room and Start a room, and the lines: how a room ended, and while the device is offline
// that joining and starting need the internet. Start a room asks for the band access key
// when none is kept (components/band-key-dialog.js, T-220). A pure view: state in, HTML out.

import { roomLine } from '../../domain/room-messages.js';
import { html } from '../html.js';
import { bandKeyDialog } from '../components/band-key-dialog.js';
import { warnLine } from '../components/form-lines.js';
import { guestSetlistBlock } from '../components/guest-setlist.js';
import { ledRoomBlocks } from '../components/led-rooms.js';
import { isInRoom, memberRoomBlock } from '../components/member-room.js';
import { tabBar } from '../components/tab-bar.js';

/** The part of the card that follows the rooms, the place of its lines, and of the questions. */
export const BAND_ROOMS_ID = 'band-rooms';
export const BAND_LINES_ID = 'band-lines';
export const BAND_QUESTION_ID = 'band-question';

// The card's icon: a live signal, 22 px (live-room.md, UX and visual design).
const LIVE_ICON = html`<svg class="band-card__icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="2"/><path d="M8 16a5.7 5.7 0 0 1 0-8M16 8a5.7 5.7 0 0 1 0 8M5 19a9.9 9.9 0 0 1 0-14M19 5a9.9 9.9 0 0 1 0 14"/></svg>`;

/** The actions of the card's two buttons. */
export const JOIN_ROOM_ACTION = 'join-room';
export const START_ROOM_ACTION = 'start-room';

/**
 * What the card shows.
 * @typedef {object} BandCard
 * @property {Parameters<typeof ledRoomBlocks>[0]} rooms the rooms this device leads
 * @property {import('../components/member-room.js').MemberRoomState | null} member the room it is in, asks to join, or that just ended
 * @property {import('../../domain/guest-setlist.js').GuestSetlist | null} guest the guest setlist kept on the device
 * @property {string | null} continueId its song to continue with
 */

/** The whole screen. @param {{ online: boolean, now: Date } & BandCard} state */
export function bandView({ online, now, ...card }) {
  return html`
    <div class="list-bar">
      <header class="page-header page-header--inline">
        <div class="page-header__text">
          <h1>Band</h1>
        </div>
      </header>
    </div>
    <section class="band-card" aria-labelledby="live-room-heading">
      <h2 class="band-card__heading" id="live-room-heading">${LIVE_ICON}Live room</h2>
      <div id="${BAND_ROOMS_ID}">${bandRooms({ now, ...card })}</div>
      <div id="${BAND_LINES_ID}" role="status">${bandLines({ online, member: card.member })}</div>
    </section>
    <div id="${BAND_QUESTION_ID}"></div>
    ${bandKeyDialog({ confirm: 'Continue' })}
    ${tabBar('band')}
  `;
}

/**
 * The rooms, the guest setlist and the card's two buttons. The setlist of the room the
 * device is in shows in the room's block, not twice; until it comes, the one of an older
 * room stays with its own Play.
 * @param {{ now: Date } & BandCard} state
 */
export function bandRooms({ now, rooms, member, guest, continueId }) {
  const inRoom = isInRoom(member);
  const shownGuest = member?.status === 'in' && member.setlist === 'kept' ? null : guest;
  const nothing = rooms.length === 0 && !inRoom && shownGuest === null;
  return html`
      ${ledRoomBlocks(rooms)}
      ${inRoom && memberRoomBlock({ member, guest, continueId })}
      ${shownGuest && guestSetlistBlock({ guest: shownGuest, continueId, now })}
      ${nothing && html`<p class="band-card__text">Play one setlist together. When the leader changes the song, everyone follows.</p>`}
      <div class="band-card__buttons">
        <button class="pill-button pill-button--${nothing ? 'accent' : 'plain-outline'}" type="button" data-action="${JOIN_ROOM_ACTION}">Join a room</button>
        <button class="pill-button pill-button--plain-outline" type="button" data-action="${START_ROOM_ACTION}">Start a room</button>
      </div>`;
}

/**
 * How the room of a member (or a request) ended, and that the device is offline.
 * @param {{ online: boolean, member: BandCard['member'] }} state
 */
export function bandLines({ online, member }) {
  const ended = member?.status === 'ended' && member.code !== 'offline' ? roomLine(member.code) : null;
  return html`${warnLine(ended)}${warnLine(online ? null : roomLine('offline'))}`;
}
