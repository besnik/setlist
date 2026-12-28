// The Band screen (product spec live-room.md, Band tab, M300): the page header with the
// More button (Settings and About Setlist, T-297), the Live room card and, below it, the card of the guest setlist (components/guest-setlist.js). The
// Live room card says how a room ended, then shows the rooms this device leads
// (components/led-rooms.js, T-222) or the room it is in as a member
// (components/member-room.js, T-223); in no room, a line of what a live room is with Join a
// room and Start a room, and while the device is offline that they need the internet. Start
// a room asks for the band access key when none is kept (components/band-key-dialog.js,
// T-220). A pure view: state in, HTML out.

import { roomLine } from '../wording/room-messages.js';
import { html } from '../html.js';
import { bandKeyDialog } from '../components/band-key-dialog.js';
import { warnLine } from '../components/form-lines.js';
import { guestSetlistCard } from '../components/guest-setlist.js';
import { BAND_MENU_ITEMS, moreButton, moreMenu } from '../components/menu.js';
import { ledRoomBlocks } from '../components/led-rooms.js';
import { isInRoom, memberRoomBlock } from '../components/member-room.js';
import { tabBar } from '../components/tab-bar.js';
import { LIVE_SIGNAL_PATH } from '../components/live-signal.js';
import { t } from '../texts.js';

/** The places rendered again by themselves: how a room ended, the rooms with the buttons, the
 *  offline line, the guest setlist's card, and a question. */
export const BAND_ENDED_ID = 'band-ended';
export const BAND_ROOMS_ID = 'band-rooms';
export const BAND_OFFLINE_ID = 'band-offline';
export const BAND_GUEST_ID = 'band-guest';
export const BAND_QUESTION_ID = 'band-question';

// The card's icon: a live signal, 22 px (live-room.md, UX and visual design).
const LIVE_ICON = html`<svg class="band-card__icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${LIVE_SIGNAL_PATH}"/></svg>`;

/** The actions of the card's two buttons. */
export const JOIN_ROOM_ACTION = 'join-room';
export const START_ROOM_ACTION = 'start-room';

/**
 * What the two cards show.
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
          <h1>${t('tabs.band')}</h1>
        </div>
        <div class="page-header__actions">${moreButton()}</div>
      </header>
    </div>
    <section class="band-card" aria-labelledby="live-room-heading">
      <h2 class="band-card__heading" id="live-room-heading">${LIVE_ICON}${t('liveRoom.title')}</h2>
      <div class="band-card__ended" id="${BAND_ENDED_ID}" role="status">${endedLine(card.member)}</div>
      <div id="${BAND_ROOMS_ID}">${bandRooms(card)}</div>
      <div id="${BAND_OFFLINE_ID}" role="status">${offlineLine({ online, ...card })}</div>
    </section>
    <div id="${BAND_GUEST_ID}">${bandGuest({ now, ...card })}</div>
    <div id="${BAND_QUESTION_ID}"></div>
    ${bandKeyDialog({ confirm: t('common.continue') })}
    ${moreMenu(BAND_MENU_ITEMS)}
    ${tabBar('band')}
  `;
}

/** Whether a room this device leads lives. @param {BandCard['rooms']} rooms */
const leadsRoom = (rooms) => rooms.some(({ state }) => state.status !== 'ended');

/**
 * The rooms of this device and what it can do now: in a room (or asking to join) only that
 * room, leading one only that one, else both buttons.
 * @param {BandCard} state
 */
export function bandRooms({ rooms, member, guest, continueId }) {
  if (isInRoom(member)) return memberRoomBlock({ member, guest, continueId });
  const leads = leadsRoom(rooms);
  return html`
      ${ledRoomBlocks(rooms)}
      ${!leads && html`<p class="band-card__text">${t('band.intro')}</p>`}
      ${!leads && html`<div class="band-card__buttons">
        <button class="pill-button pill-button--accent" type="button" data-action="${JOIN_ROOM_ACTION}">${t('liveRoom.join')}</button>
        <button class="pill-button pill-button--plain-outline" type="button" data-action="${START_ROOM_ACTION}">${t('liveRoom.start')}</button>
      </div>`}`;
}

/**
 * The card of the guest setlist, or nothing. The setlist of the room the device is in shows
 * in the room's block, not twice; until it comes, the one of an older room stays.
 * @param {{ now: Date } & BandCard} state
 */
export function bandGuest({ now, member, guest, continueId }) {
  const inItsRoom = member?.status === 'in' && member.setlist === 'kept';
  return guest === null || inItsRoom ? html`` : guestSetlistCard({ guest, continueId, now });
}

/** How the room of a member (or a request) ended, or nothing. @param {BandCard['member']} member */
export const endedLine = (member) => warnLine(member?.status === 'ended' && member.code !== 'offline' ? roomLine(member.code) : null);

/**
 * That Join and Start need the internet, or nothing; a room this device is in says its own state.
 * @param {{ online: boolean, member: BandCard['member'], rooms: BandCard['rooms'] }} state
 */
export const offlineLine = ({ online, member, rooms }) => warnLine(online || isInRoom(member) || leadsRoom(rooms) ? null : roomLine('offline'));
